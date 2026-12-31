// The frame clock (ADR-0159). Headless Chromium runs frames at 60 Hz, and a settle waited two of
// them, so pages spent most of their time waiting for frames. With the clock, the page's
// `requestAnimationFrame` queues its callback, and the harness runs the queue when a settle asks
// for a frame: in a task of its own, at once. The settle has computed the page's style by then
// (`settleAnimations` reads the page's animations), and a callback that reads layout lays the
// page out itself, as in a real frame. A frame's callbacks run together, and a callback a callback requests waits for the
// next frame. The browser's next real frame runs the queue too, so a page that requests frames
// between two settles still gets them, at most at the browser's rate: a component that requests
// a frame from every frame never spins the page.
//
// Three things still wait on the browser's own frames, since only a real frame delivers them:
// - a wheel input: Chromium dispatches wheel events on a real frame;
// - a page that holds a `ResizeObserver` or an `IntersectionObserver`: Chromium delivers their
//   entries on a real frame, so every settle waits two real frames while one observes anything;
// - a screenshot: the capture waits two real frames, so the compositor has painted the settled DOM.
//
// `UF_FRAMES=real` keeps the browser's frames everywhere, and the nightly runs that way, so a
// difference the clock hides fails it.

import type { FrameMode } from "../harness.ts";

/** The browser's own `requestAnimationFrame`, once the clock has replaced it. */
let realFrame: ((callback: FrameRequestCallback) => number) | undefined;

/** Runs the clock's queue as one frame, once the clock is installed. */
let runFrame: (() => void) | undefined;

/**
 * One of the clock's frames: the queue runs in a task of its own, as soon as the page is free.
 * Each frame has its own channel, so two settles at once each get theirs.
 */
async function clockFrame(run: () => void): Promise<void> {
	const { port1, port2 } = new MessageChannel();
	await new Promise<void>((resolve) => {
		port1.onmessage = () => {
			port1.close();
			run();
			resolve();
		};
		port2.postMessage(undefined);
	});
}

/** The observers by the targets each observes now. One with a target holds real frames. */
const observing = new Map<object, Set<Element>>();

/**
 * Installs the frame clock where the run's frame mode is `clock`. `real`, and a context that
 * names no mode, keep the browser's own frames: the nightly runs `real` (ADR-0159).
 */
export function installFrames(mode: FrameMode | undefined): void {
	if (mode === "clock") {
		installFrameClock();
	}
}

/**
 * Replaces the page's `requestAnimationFrame` and `cancelAnimationFrame` with the clock, and
 * tracks the page's `ResizeObserver` and `IntersectionObserver` targets. Spec files share a page
 * (ADR-0092), so it installs once, before anything mounts; every later call does nothing.
 */
export function installFrameClock(): void {
	if (realFrame) {
		return;
	}
	const real = window.requestAnimationFrame.bind(window);
	realFrame = real;
	let queue = new Map<number, FrameRequestCallback>();
	let lastId = 0;
	let realPending = false;
	runFrame = () => {
		const batch = queue;
		queue = new Map();
		const now = performance.now();
		for (const callback of batch.values()) {
			try {
				callback(now);
			} catch (error) {
				// As a frame reports a callback's error, and runs the others.
				reportError(error);
			}
		}
	};
	window.requestAnimationFrame = (callback) => {
		lastId += 1;
		queue.set(lastId, callback);
		if (!realPending) {
			realPending = true;
			real(() => {
				realPending = false;
				runFrame?.();
			});
		}
		return lastId;
	};
	// Only the clock's own queue: every handle since the install is the clock's, and passing one
	// that already ran on to the browser would cancel the real frame the clock waits for, since the
	// browser numbers its frames the same way.
	window.cancelAnimationFrame = (handle) => {
		queue.delete(handle);
	};
	const NativeResize = window.ResizeObserver;
	window.ResizeObserver = class extends NativeResize {
		override observe(target: Element, options?: ResizeObserverOptions): void {
			super.observe(target, options);
			track(this, target);
		}
		override unobserve(target: Element): void {
			super.unobserve(target);
			untrack(this, target);
		}
		override disconnect(): void {
			super.disconnect();
			observing.delete(this);
		}
	};
	const NativeIntersection = window.IntersectionObserver;
	window.IntersectionObserver = class extends NativeIntersection {
		override observe(target: Element): void {
			super.observe(target);
			track(this, target);
		}
		override unobserve(target: Element): void {
			super.unobserve(target);
			untrack(this, target);
		}
		override disconnect(): void {
			super.disconnect();
			observing.delete(this);
		}
	};
}

function track(observer: object, target: Element): void {
	const targets = observing.get(observer) ?? new Set();
	targets.add(target);
	observing.set(observer, targets);
}

function untrack(observer: object, target: Element): void {
	const targets = observing.get(observer);
	targets?.delete(target);
	if (targets?.size === 0) {
		observing.delete(observer);
	}
}

/** Whether the clock runs the page's frames. */
export function frameClockInstalled(): boolean {
	return realFrame !== undefined;
}

/** Whether the page holds a `ResizeObserver` or an `IntersectionObserver` that observes anything. */
export function holdsObserver(): boolean {
	return observing.size > 0;
}

/**
 * Two of the page's frames: the clock's, run at once, or the browser's own while the page holds
 * an observer, or where the clock is not installed.
 */
export async function nextFrames(): Promise<void> {
	if (!realFrame || !runFrame) {
		await twoFrames(requestAnimationFrame);
		return;
	}
	if (holdsObserver()) {
		await twoFrames(realFrame);
		return;
	}
	await clockFrame(runFrame);
	await clockFrame(runFrame);
}

/**
 * Two of the browser's own frames, where the clock runs the page's frames: after a wheel input,
 * and before a screenshot. Without the clock the settle before waited two already, so it
 * returns at once.
 */
export async function realFrames(): Promise<void> {
	if (realFrame) {
		await twoFrames(realFrame);
	}
}

/** One of the browser's own frames, whether or not the clock runs the page's. */
export async function browserFrame(): Promise<void> {
	await new Promise<void>((resolve) => {
		(realFrame ?? requestAnimationFrame)(() => resolve());
	});
}

async function twoFrames(frame: (callback: FrameRequestCallback) => number): Promise<void> {
	await new Promise<void>((resolve) => {
		frame(() => frame(() => resolve()));
	});
}

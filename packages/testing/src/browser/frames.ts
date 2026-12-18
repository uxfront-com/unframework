// The frame clock (ADR-0155). Headless Chromium runs frames at 60 Hz, and a settle waited two of
// them, so pages spent most of their time waiting for frames. With the clock, the page's
// `requestAnimationFrame` queues its callback, and the harness runs every queued callback in a
// task of its own as soon as the page is free, after laying the page out as a frame's rendering
// step would. A frame's callbacks still run together, after the task that requested them, and a
// callback a callback requests waits for the next batch, as it waits for the next frame.
//
// Three things still wait on the browser's own frames, since only a real frame delivers them:
// - a wheel input: Chromium dispatches wheel events on a real frame;
// - a page that holds a `ResizeObserver` or an `IntersectionObserver`: Chromium delivers their
//   entries on a real frame, so every settle waits two real frames while one observes anything;
// - a screenshot: the capture waits two real frames, so the compositor has painted the settled DOM.
//
// `UF_FRAMES=real` keeps the browser's frames everywhere, and the nightly runs that way, so a
// difference the clock hides fails it.

/** The browser's own `requestAnimationFrame`, once the clock has replaced it. */
let realFrame: ((callback: FrameRequestCallback) => number) | undefined;

/** The observers by the targets each observes now. One with a target holds real frames. */
const observing = new Map<object, Set<Element>>();

/**
 * Replaces the page's `requestAnimationFrame` and `cancelAnimationFrame` with the clock, and
 * tracks the page's `ResizeObserver` and `IntersectionObserver` targets. Spec files share a page
 * (ADR-0092), so it installs once, before anything mounts; every later call does nothing.
 */
export function installFrameClock(): void {
	if (realFrame) {
		return;
	}
	realFrame = window.requestAnimationFrame.bind(window);
	const realCancel = window.cancelAnimationFrame.bind(window);
	let queue = new Map<number, FrameRequestCallback>();
	let lastId = 0;
	let scheduled = false;
	const channel = new MessageChannel();
	channel.port1.onmessage = () => {
		scheduled = false;
		const batch = queue;
		queue = new Map();
		// A frame's rendering step lays the page out before its callbacks run.
		void document.documentElement.offsetHeight;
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
		if (!scheduled) {
			scheduled = true;
			channel.port2.postMessage(undefined);
		}
		return lastId;
	};
	// A handle the clock never gave is the browser's, from before the clock.
	window.cancelAnimationFrame = (handle) => {
		if (!queue.delete(handle)) {
			realCancel(handle);
		}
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
 * Two of the page's frames: the clock's, or the browser's own while the page holds an observer,
 * or where the clock is not installed.
 */
export async function nextFrames(): Promise<void> {
	if (realFrame && holdsObserver()) {
		await twoFrames(realFrame);
		return;
	}
	await twoFrames(requestAnimationFrame);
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

async function twoFrames(frame: (callback: FrameRequestCallback) => number): Promise<void> {
	await new Promise<void>((resolve) => {
		frame(() => frame(() => resolve()));
	});
}

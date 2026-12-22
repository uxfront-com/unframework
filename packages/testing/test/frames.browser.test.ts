// The frame clock (ADR-0159): a settle runs the page's frames as soon as the page is free, and
// still waits the browser's own frames while the page holds a ResizeObserver or an
// IntersectionObserver, which only a real frame delivers.
import { afterEach, beforeAll, expect, it } from "vitest";
import { page } from "vitest/browser";

import { settleFrame } from "../src/browser/determinism.ts";
import {
	frameClockInstalled,
	holdsObserver,
	installFrameClock,
	installFrames,
	realFrames,
} from "../src/browser/frames.ts";
import { captureVisual } from "../src/browser/visual.ts";
import type { CaptureRequest, CaptureResult } from "../src/visual-types.ts";

beforeAll(() => {
	installFrames("clock");
});

afterEach(() => {
	for (const element of document.querySelectorAll("[data-frames]")) {
		element.remove();
	}
});

/** An element in `body`, `width` pixels wide. */
function box(width: number): HTMLElement {
	const element = document.createElement("div");
	element.dataset.frames = "";
	element.style.width = `${width}px`;
	element.style.height = "10px";
	document.body.append(element);
	return element;
}

/** The time of the browser's current frame: it moves only when a real frame runs. */
function frameTime(): number {
	return Number(document.timeline.currentTime);
}

it("installs the clock where the run's frame mode is the clock, once however often it is called", () => {
	expect(frameClockInstalled()).toBe(true);
	const installed = requestAnimationFrame;
	installFrameClock();
	installFrames("clock");
	expect(requestAnimationFrame).toBe(installed);
});

it("settles in less time than the browser's frames would take", async () => {
	await settleFrame();
	const settles = 30;
	const started = performance.now();
	for (let index = 0; index < settles; index += 1) {
		await settleFrame();
	}
	// Two real frames a settle are 30 × 2 × 16.7 ms, a whole second, at 60 Hz.
	expect(performance.now() - started).toBeLessThan(settles * 16);
});

it("runs a frame's callbacks together, and a callback's own request in the next batch", async () => {
	const order: Array<string> = [];
	const stamps: Array<number> = [];
	requestAnimationFrame((time) => {
		order.push("a");
		stamps.push(time);
		requestAnimationFrame(() => order.push("c"));
	});
	requestAnimationFrame((time) => {
		order.push("b");
		stamps.push(time);
	});
	expect(order).toEqual([]);
	await settleFrame();
	expect(order).toEqual(["a", "b", "c"]);
	expect(stamps[0]).toBe(stamps[1]);
});

it("cancels a queued callback", async () => {
	let ran = false;
	cancelAnimationFrame(requestAnimationFrame(() => (ran = true)));
	await settleFrame();
	expect(ran).toBe(false);
});

it("runs a frame loop at most at the browser's rate between two settles", async () => {
	let frames = 0;
	let running = true;
	const loop = () => {
		frames += 1;
		if (running) {
			requestAnimationFrame(loop);
		}
	};
	requestAnimationFrame(loop);
	const started = performance.now();
	await new Promise<void>((resolve) => {
		setTimeout(resolve, 200);
	});
	const elapsed = performance.now() - started;
	running = false;
	// Real frames still run it between settles, but never faster than the browser's 60 Hz.
	expect(frames).toBeGreaterThan(0);
	expect(frames).toBeLessThanOrEqual(Math.ceil(elapsed / 16) + 2);
	await settleFrame();
});

it("keeps running frames between settles after a handle that already ran is cancelled", async () => {
	// Angular's scheduler cancels its frame once its timeout has won the race.
	const handle = requestAnimationFrame(() => undefined);
	await settleFrame();
	// The clock's next real frame is pending, under a handle of the browser's.
	requestAnimationFrame(() => undefined);
	// Every handle that already ran, and any the browser numbered the same way.
	for (let ran = 1; ran <= handle + 10_000; ran += 1) {
		if (ran !== handle + 1) {
			cancelAnimationFrame(ran);
		}
	}
	await expect(
		new Promise<void>((resolve) => {
			requestAnimationFrame(() => resolve());
		}),
	).resolves.toBeUndefined();
});

it("computes the page's style before a frame's callbacks run, as a frame's rendering step does", async () => {
	// A transition starts only from a computed style: written and undone within one task, the
	// opacity never changes, as a component's two-frame enter (ADR-0100) depends on.
	const element = box(40);
	element.style.setProperty("transition", "opacity 50ms linear", "important");
	// The transition starts from this computed opacity.
	expect(getComputedStyle(element).opacity).toBe("1");
	let started = 0;
	element.addEventListener("transitionrun", () => (started += 1));
	element.style.opacity = "0";
	requestAnimationFrame(() => {
		element.style.opacity = "1";
	});
	await settleFrame();
	expect(started).toBeGreaterThan(0);
});

it("reports a callback's error and runs the frame's other callbacks", async () => {
	const reported: Array<unknown> = [];
	const listen = (event: ErrorEvent) => {
		reported.push(event.error);
		event.preventDefault();
	};
	window.addEventListener("error", listen);
	const thrown = new Error("thrown in a frame");
	let ran = false;
	try {
		requestAnimationFrame(() => {
			throw thrown;
		});
		requestAnimationFrame(() => (ran = true));
		await settleFrame();
	} finally {
		window.removeEventListener("error", listen);
	}
	expect(reported).toEqual([thrown]);
	expect(ran).toBe(true);
});

it("waits the browser's frames while a ResizeObserver observes, and delivers its entries", async () => {
	const element = box(40);
	const widths: Array<number> = [];
	const observer = new ResizeObserver((entries) => {
		for (const entry of entries) {
			widths.push(entry.contentRect.width);
		}
	});
	expect(observer).toBeInstanceOf(ResizeObserver);
	observer.observe(element);
	expect(holdsObserver()).toBe(true);
	await settleFrame();
	expect(widths).toEqual([40]);
	element.style.width = "60px";
	await settleFrame();
	expect(widths).toEqual([40, 60]);
	observer.unobserve(element);
	expect(holdsObserver()).toBe(false);
	observer.observe(element);
	observer.disconnect();
	expect(holdsObserver()).toBe(false);
});

it("waits the browser's frames while an IntersectionObserver observes, and delivers its entries", async () => {
	const element = box(40);
	const seen: Array<boolean> = [];
	const observer = new IntersectionObserver((entries) => {
		for (const entry of entries) {
			seen.push(entry.isIntersecting);
		}
	});
	expect(observer).toBeInstanceOf(IntersectionObserver);
	observer.observe(element);
	expect(holdsObserver()).toBe(true);
	await settleFrame();
	expect(seen).toEqual([true]);
	observer.disconnect();
	expect(holdsObserver()).toBe(false);
});

it("waits two of the browser's own frames for a wheel input or a screenshot", async () => {
	const before = frameTime();
	await realFrames();
	expect(frameTime()).toBeGreaterThan(before);
});

it("waits two of the browser's own frames before a screenshot", async ({ task }) => {
	const container = box(40);
	container.textContent = "Captured";
	await settleFrame();
	const before = frameTime();
	let sentAt: number | undefined;
	const send = async (_request: CaptureRequest): Promise<CaptureResult> => {
		sentAt = frameTime();
		return {
			pass: true,
			mode: "check+live",
			role: "reference",
			outcome: "published-reference",
			message: "",
			attachments: [],
		};
	};
	await captureVisual(
		task,
		{ case: "frames/capture", name: "default", container, locator: page.elementLocator(container) },
		send,
	);
	expect(sentAt).toBeGreaterThan(before);
});

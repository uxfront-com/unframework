import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	COLOR_SCHEME_WAIT_MS,
	checkEnvironment,
	prepareSpecFile,
	settleAnimations,
} from "../src/browser/determinism.ts";

/**
 * A page whose media queries match the deterministic context, but for the overrides, and whose
 * dark colour scheme applies `darkAfter` milliseconds after the check starts (never, when
 * `Infinity`). It counts each query's reads.
 */
function stubPage(darkAfter: number, overrides: Record<string, boolean> = {}) {
	const start = Date.now();
	const reads = new Map<string, number>();
	vi.stubGlobal("window", { devicePixelRatio: 1 });
	vi.stubGlobal("matchMedia", (query: string) => {
		reads.set(query, (reads.get(query) ?? 0) + 1);
		const scheme = Date.now() - start >= darkAfter ? "dark" : "light";
		const matches =
			overrides[query] ??
			(query === "(prefers-reduced-motion: reduce)" ||
				query === "(forced-colors: none)" ||
				query === `(prefers-color-scheme: ${scheme})`);
		return { matches };
	});
	return reads;
}

const MESSAGE =
	"Visual determinism: the browser context does not satisfy prefers-color-scheme: dark. The project must set the provider's contextOptions (see the screenshot ADR), and the setup file emulate the case's colour scheme (ADR-0061).";

describe("checkEnvironment", () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it("passes at once when the scheme already applies", async () => {
		const reads = stubPage(0);
		await expect(checkEnvironment("dark")).resolves.toBeUndefined();
		expect(reads.get("(prefers-color-scheme: dark)")).toBe(1);
	});

	// Firefox: the emulation reaches the tester frame after the command that set it returns.
	it("waits for a colour scheme that applies late", async () => {
		stubPage(1200);
		const check = checkEnvironment("dark");
		let settled = false;
		void check.then(() => (settled = true));
		await vi.advanceTimersByTimeAsync(1100);
		expect(settled).toBe(false);
		await vi.advanceTimersByTimeAsync(200);
		await expect(check).resolves.toBeUndefined();
	});

	it("throws today's message once the scheme has not applied for the whole wait", async () => {
		stubPage(Infinity);
		const check = checkEnvironment("dark");
		const failure = expect(check).rejects.toThrow(MESSAGE);
		let settled = false;
		check.catch(() => {}).finally(() => (settled = true));
		await vi.advanceTimersByTimeAsync(COLOR_SCHEME_WAIT_MS - 100);
		expect(settled).toBe(false);
		await vi.advanceTimersByTimeAsync(200);
		await failure;
	});

	it("waits at most five seconds", () => {
		expect(COLOR_SCHEME_WAIT_MS).toBe(5000);
	});

	it("reads every other entry once, and names each one that fails", async () => {
		const reads = stubPage(Infinity, { "(prefers-reduced-motion: reduce)": false });
		await expect(checkEnvironment("light")).rejects.toThrow(
			"does not satisfy prefers-reduced-motion: reduce. ",
		);
		expect(reads.get("(prefers-reduced-motion: reduce)")).toBe(1);
		expect(reads.get("(forced-colors: none)")).toBe(1);
	});

	it("does not wait for a colour scheme the case does not ask for", async () => {
		// The page turns dark later, but a light case reads light at once.
		const reads = stubPage(1000);
		await expect(checkEnvironment("light")).resolves.toBeUndefined();
		expect(reads.get("(prefers-color-scheme: light)")).toBe(1);
	});
});

/** A document that records the sheets put in its head, and fonts that load at once. */
function stubDocument(): Array<unknown> {
	const appended: Array<unknown> = [];
	vi.stubGlobal("document", {
		createElement: () => ({ setAttribute() {}, textContent: "" }),
		head: { append: (node: unknown) => appended.push(node) },
		fonts: { add() {}, ready: Promise.resolve() },
	});
	vi.stubGlobal(
		"FontFace",
		class {
			status = "loaded";
			load(): Promise<this> {
				return Promise.resolve(this);
			}
		},
	);
	return appended;
}

// Spec files share a page (ADR-0092): each file's own colour scheme is checked.
describe("prepareSpecFile", () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it("checks every spec file's colour scheme, and installs the fonts and the reset once", async () => {
		stubPage(Infinity);
		const appended = stubDocument();
		await prepareSpecFile("light");
		await prepareSpecFile("light");
		expect(appended).toHaveLength(1);
		// A later file that asks for dark on a page that stayed light fails its own check.
		const check = prepareSpecFile("dark");
		const failure = expect(check).rejects.toThrow(MESSAGE);
		await vi.advanceTimersByTimeAsync(COLOR_SCHEME_WAIT_MS + 100);
		await failure;
		expect(appended).toHaveLength(1);
	});
});

// Firefox and WebKit: an animation with no duration is finished, and pending until a frame runs.
describe("settleAnimations", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("gives the page a frame when an animation is finished but still pending", async () => {
		const animation = { playState: "finished", pending: true, finished: Promise.resolve() };
		vi.stubGlobal("document", { getAnimations: () => [animation] });
		vi.stubGlobal("requestAnimationFrame", (callback: () => void) =>
			setTimeout(() => {
				animation.pending = false;
				callback();
			}, 16),
		);
		await expect(settleAnimations()).resolves.toBeUndefined();
	});
});

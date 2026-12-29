// The time one capture, or one accessibility snapshot, may take (src/browser/time-budget.ts).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RunnerTestCase } from "vitest";

import { noteTestStart, timeBudget, timeBudgetOf } from "../src/browser/time-budget.ts";

const test = (timeout: number) => ({ timeout }) as RunnerTestCase;

describe("timeBudgetOf", () => {
	it("is half of the time the test has left, and 30 seconds at most", () => {
		expect(timeBudgetOf(60_000, 0)).toBe(30_000);
		expect(timeBudgetOf(60_000, 30_000)).toBe(15_000);
		expect(timeBudgetOf(60_000, 45_000)).toBe(7500);
		expect(timeBudgetOf(600_000, 0)).toBe(30_000);
		expect(timeBudgetOf(5000, 0)).toBe(2500);
	});

	it("is 1 ms with no time left, never 0, which Playwright reads as no limit", () => {
		expect(timeBudgetOf(60_000, 59_999)).toBe(1);
		expect(timeBudgetOf(60_000, 60_000)).toBe(1);
		expect(timeBudgetOf(60_000, 90_000)).toBe(1);
	});

	it("is 30 seconds in a test with no limit", () => {
		expect(timeBudgetOf(0, 90_000)).toBe(30_000);
		expect(timeBudgetOf(Number.POSITIVE_INFINITY, 90_000)).toBe(30_000);
	});

	it("leaves every stuck capture of a test time to fail before the test's own limit", () => {
		let elapsed = 0;
		for (let capture = 0; capture < 8; capture += 1) {
			elapsed += timeBudgetOf(60_000, elapsed);
		}
		expect(elapsed).toBeLessThan(60_000);
	});
});

describe("timeBudget", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it("reads the real clock, whatever the spec fakes", () => {
		const running = test(60_000);
		noteTestStart(running);
		vi.advanceTimersByTime(50_000);
		expect(timeBudget(running)).toBeGreaterThan(29_000);
	});

	it("is 30 seconds outside a test, and in one whose start nobody noted", () => {
		expect(timeBudget(undefined)).toBe(30_000);
		expect(timeBudget(test(10_000))).toBe(30_000);
	});

	it("starts again when a test does, as a retry's or a repeat's beforeEach says", () => {
		const running = test(10_000);
		noteTestStart(running);
		noteTestStart(running);
		expect(timeBudget(running)).toBeGreaterThan(4000);
		expect(timeBudget(running)).toBeLessThanOrEqual(5000);
	});
});

// How long one capture (L10), or one accessibility snapshot (L7), may take. A page on a busy
// machine answers late, so a fixed few seconds failed a capture that was only slow. A failed layer
// lets its test go on (ADR-0043), so stuck captures add up: each takes at most half of the time its
// test has left, and fails with its own message before the test's limit ends the test.
import type { RunnerTestCase } from "vitest";

import { TIME_BUDGET_MS } from "../visual-types.ts";

/** The page's real clock, kept from when this module loads: a spec may fake the page's. */
const now: () => number = performance.now.bind(performance);

/** When each test started, on {@link now}'s clock. */
const starts = new WeakMap<RunnerTestCase, number>();

/** Notes that a test starts now: the setup file's `beforeEach`, so each retry starts again. */
export function noteTestStart(test: RunnerTestCase): void {
	starts.set(test, now());
}

/**
 * The time budget, in milliseconds, of a capture or a snapshot that starts now in `test`. Outside a
 * test, and in one whose start the setup file did not note, it is the most one may take.
 */
export function timeBudget(test: RunnerTestCase | undefined): number {
	const start = test && starts.get(test);
	return test === undefined || start === undefined
		? TIME_BUDGET_MS
		: timeBudgetOf(test.timeout, now() - start);
}

/**
 * Half of what a test with this limit has left, {@link TIME_BUDGET_MS} at most. A limit of 0 or
 * `Infinity` is none, as Vitest reads it. Never 0, which Playwright reads as no limit.
 */
export function timeBudgetOf(limit: number, elapsed: number): number {
	if (limit <= 0) {
		return TIME_BUDGET_MS;
	}
	return Math.max(1, Math.min(TIME_BUDGET_MS, Math.floor((limit - elapsed) / 2)));
}

// `expect.element` reads once unless the call names a wait (expect-element.ts), and wraps Vitest's
// matcher once per page, though the setup file that installs it runs again for every spec file
// that shares the page (ADR-0092).
import { afterEach, describe, expect, it, onTestFailed, vi } from "vitest";

vi.mock("vitest/browser", () => ({
	server: { config: { expect: { poll: { timeout: 5000 } } } },
}));

const { installExpectElement } = await import("../src/browser/expect-element.ts");

const original = expect.element;

describe("installExpectElement", () => {
	/** The installed `expect.element`, which the first test installs: once a page. */
	let readOnce = original;

	afterEach(() => {
		expect.element = original;
	});

	it("wraps expect.element once, however often the setup file runs", async () => {
		const element = vi.fn<typeof expect.element>();
		expect.element = element;
		installExpectElement();
		const installed = expect.element;
		expect(installed).not.toBe(element);
		readOnce = installed;
		installExpectElement();
		expect(expect.element).toBe(installed);
		// A check that names no wait reads once, without Vitest's poll.
		await installed(null).toBeNull();
		await expect(installed(null, { message: "the element" }).not.toBeNull()).rejects.toThrow(
			/^the element: /,
		);
		expect(element).not.toHaveBeenCalled();
		// A named wait is Vitest's poll, bounded by the project's poll timeout unless it names its own.
		void installed(null, { timeout: 100 });
		void installed(null, { interval: 10 });
		expect(element.mock.calls).toEqual([
			[null, { timeout: 100 }],
			[null, { timeout: 5000, interval: 10 }],
		]);
	});

	const errors: Array<string | undefined> = [];

	it.fails("fails a test that does not await its check, though the check passes", () => {
		onTestFailed(({ task }) => {
			errors.push(...(task.result?.errors ?? []).map((error) => error.message));
		});
		void readOnce(null).toBeNull();
	});

	it("named the check that was not awaited", () => {
		expect(errors).toEqual([
			"expect.element(locator).toBeNull() was not awaited. This assertion is asynchronous and must be awaited:\n\nawait expect.element(locator).toBeNull()\n",
		]);
	});
});

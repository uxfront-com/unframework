// A check reads the settled page once (ADR-0189). A view settles until the page is quiet after its
// mount and after every step (ADR-0050), so `expect.element` runs on a page that has stopped
// changing: Vitest's poll would retry a failing check on it for the whole poll timeout, 5 seconds
// a failing test, and a browser canary fails nearly every test. A spec that waits on work no
// adapter can settle, like a real timer, names its wait, and that call keeps Vitest's poll.
import { chai, expect, onTestFinished } from "vitest";
import { server } from "vitest/browser";

type Subject = Parameters<typeof expect.element>[0];

let installed = false;

/**
 * Makes `expect.element(subject)` read its element and run its matcher once. A call that names a
 * `timeout` or an `interval` is a wait: it keeps Vitest's poll, with the project's poll timeout
 * unless it names its own, since Vitest 5 would give it the test's remaining time
 * (`resolveActionTimeout` in @vitest/browser 5.1.2). A project without a poll timeout cannot
 * bound such a wait, so that throws.
 */
export function installExpectElement(): void {
	// Once per page: the setup file runs again for every spec file that shares it (ADR-0092), and
	// each run would wrap the wrapper again.
	if (installed) {
		return;
	}
	const timeout = server.config.expect?.poll?.timeout;
	if (timeout === undefined) {
		throw new Error(
			"[uf] The browser project sets no `expect.poll.timeout`: an `expect.element` that names an interval would wait for the whole test timeout.",
		);
	}
	installed = true;
	const poll = expect.element;
	expect.element = ((subject, options) =>
		options?.timeout === undefined && options?.interval === undefined
			? once(subject, options?.message)
			: poll(subject, { timeout, ...options })) as typeof expect.element;
}

/**
 * The assertion `expect.element` returns, on the element read when a matcher is called, as Vitest's
 * poll hands it over: every matcher, `.not` and the message work as they do there, and the call
 * counts as one assertion.
 */
function once(subject: Subject, message: string | undefined): unknown {
	const assertion = expect(null, message);
	const proxy: unknown = new Proxy(assertion, {
		get(target, key) {
			const member: unknown = target[key as keyof typeof target];
			if (typeof member !== "function") {
				// `.not` answers with a copy of the assertion that shares its flags: the proxy stands in.
				return member instanceof chai.Assertion ? proxy : member;
			}
			return (...args: Array<unknown>) => {
				// Taken here, while the stack still holds the spec's line: an async matcher fails from
				// a later task, and a browser without async stacks would name no spec.
				const called = new Error(CALLED);
				const negated = chai.util.flag(target, "negate") === true;
				const check = async (): Promise<unknown> => {
					try {
						chai.util.flag(target, "object", read(subject, negated, key));
						return (await member.apply(target, args)) as unknown;
					} catch (error) {
						throw error instanceof Error ? at(called, error) : error;
					}
				};
				return mustBeAwaited(
					check(),
					called,
					`expect.element(locator).${negated ? "not." : ""}${String(key)}()`,
				);
			};
		},
	});
	return proxy;
}

/** The message of the error whose stack a failed check takes, as Vitest's poll reports its own. */
const CALLED = "STACK_TRACE_ERROR";

/** The error, with the stack of the call that led to it, as Vitest's poll reports a failure. */
function at(called: Error, error: Error): Error {
	if (called.stack !== undefined) {
		error.stack = called.stack.replace(CALLED, error.message);
	}
	return error;
}

/**
 * The check's result, which fails the test when nothing awaited it, as Vitest's poll does: the test
 * would otherwise end before an async matcher judged anything, and pass whatever it found.
 */
function mustBeAwaited(
	result: Promise<unknown>,
	called: Error,
	assertion: string,
): Promise<unknown> {
	let awaited = false;
	// A failure nobody awaited is reported below, on its test, not as the run's unhandled rejection.
	result.catch(() => {});
	onTestFinished(() => {
		if (!awaited) {
			throw at(
				called,
				new Error(
					`${assertion} was not awaited. This assertion is asynchronous and must be awaited:\n\nawait ${assertion}\n`,
				),
			);
		}
	});
	return new Proxy(result, {
		get(target, key) {
			// `await`, `then`, `catch` and `finally` all read a method of the promise.
			const member: unknown = target[key as keyof typeof target];
			if (typeof member !== "function") {
				return member;
			}
			awaited = true;
			return member.bind(target) as unknown;
		},
	});
}

/** The element a matcher reads, resolved as Vitest's poll resolves it, but without its retries. */
function read(subject: Subject, negated: boolean, matcher: string | symbol): unknown {
	if (subject === null || subject === undefined || subject instanceof Element) {
		return subject;
	}
	if (typeof subject !== "object" || !("elements" in subject)) {
		throw new TypeError(
			`Invalid element or locator: ${String(subject)}. Expected an instance of HTMLElement, SVGElement or Locator, received ${typeof subject}`,
		);
	}
	if (negated && matcher === "toBeInTheDocument") {
		return subject.query();
	}
	return matcher === "toHaveLength" ? subject.elements() : subject.element();
}

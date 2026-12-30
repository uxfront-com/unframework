// A check reads the settled page once (ADR-0189). A view settles until the page is quiet after its
// mount and after every step (ADR-0050), so `expect.element` runs on a page that has stopped
// changing: Vitest's poll would retry a failing check on it for the whole poll timeout, 5 seconds
// a failing test, and a browser canary fails nearly every test. A spec that waits on work no
// adapter can settle, like a real timer, names its wait, and that call keeps Vitest's poll.
import { chai, expect } from "vitest";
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
 * counts as one assertion. A matcher runs when it is called, not when it is awaited, so a check a
 * test forgot to await still ran, and one that failed is an unhandled rejection: there is no
 * "was not awaited" failure, which Vitest's poll has since it runs nothing until then.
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
			return async (...args: Array<unknown>) => {
				// Taken before anything is awaited, while the stack still holds the spec's line: an
				// async matcher fails from a later task, and a browser without async stacks would
				// name no spec.
				const called = new Error(CALLED);
				try {
					const negated = chai.util.flag(target, "negate") === true;
					chai.util.flag(target, "object", read(subject, negated, key));
					return (await member.apply(target, args)) as unknown;
				} catch (error) {
					if (error instanceof Error && called.stack !== undefined) {
						error.stack = called.stack.replace(CALLED, error.message);
					}
					throw error;
				}
			};
		},
	});
	return proxy;
}

/** The message of the error whose stack a failed check takes, as Vitest's poll reports its own. */
const CALLED = "STACK_TRACE_ERROR";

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

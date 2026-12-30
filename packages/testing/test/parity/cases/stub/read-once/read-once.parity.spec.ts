// A check reads the settled page once (ADR-0189): `expect.element` with no named wait resolves its
// element and runs its matcher once, and a `view.user` action reads that its target is there, and
// a pointer move that it is visible, before Playwright waits for either. Each test changes the page
// from a timer, as work no adapter can settle does: a check that read again would see the change
// and pass, so none of these waits to prove that nothing waited.
import { expect } from "vitest";

import "../../../../../src/setup.ts";
import { describeTargets, it, mount } from "../../../../../src/index.ts";
import type { View } from "../../../../../src/index.ts";
import "../../../dom-target.ts";

/** The wait a test names for its timer: generous, since the wait ends when the change lands. */
const NAMED_WAIT = { timeout: 5000 };

/** Changes the page from a task of its own, as a real timer would: after whatever reads once. */
function later(change: () => void): void {
	setTimeout(change, 0);
}

/** Adds a button to the view, later. */
function addButtonLater(view: View): void {
	later(() =>
		view.container.insertAdjacentHTML("beforeend", '<button type="button">Late</button>'),
	);
}

describeTargets("stub/read-once", () => {
	it("reads a locator once: an element added later is not found", async () => {
		const view = await mount({ html: "<p>Hello</p>" });
		addButtonLater(view);
		await expect(expect.element(view.getByRole("button")).toBeVisible()).rejects.toThrow(
			/^Cannot find element with locator: getByTestId\('uf-root-\d+'\)\.getByRole\('button'\)/,
		);
		await expect.element(view.getByRole("button"), NAMED_WAIT).toBeVisible();
	});

	it("runs a matcher once: text that changes later does not match", async () => {
		const view = await mount({ html: '<p role="status">Idle</p>' });
		const status = view.getByRole("status");
		later(() => {
			status.element().textContent = "Late";
		});
		await expect(expect.element(status).toHaveTextContent("Late")).rejects.toThrow(
			/Expected element to have text content/,
		);
		await expect(expect.element(status).not.toHaveTextContent("Idle")).rejects.toThrow(
			/Expected element not to have text content/,
		);
		await expect.element(status, NAMED_WAIT).toHaveTextContent("Late");
	});

	it("reads each kind of subject as Vitest's poll does", async () => {
		const view = await mount({ html: "<ul><li>One</li><li>Two</li></ul>" });
		await expect.element(view.getByRole("listitem")).toHaveLength(2);
		await expect.element(view.getByRole("button")).not.toBeInTheDocument();
		await expect.element(view.container.querySelector("ul")).toBeVisible();
		await expect.element(view.container.querySelector("ol")).toBeNull();
		await expect(expect.element(view.getByRole("listitem")).toBeVisible()).rejects.toThrow(
			/strict mode violation/,
		);
		await expect(expect.element("li" as never).toBeVisible()).rejects.toThrow(
			"Invalid element or locator: li. Expected an instance of HTMLElement, SVGElement or Locator, received string",
		);
	});

	it("names the spec's line and its message in a failure", async () => {
		const view = await mount({ html: "<p>Hello</p>" });
		const failure: unknown = await expect
			.element(view.getByText("Hello"), { message: "the greeting" })
			.toHaveTextContent("Goodbye")
			.catch((error: unknown) => error);
		expect(failure).toBeInstanceOf(Error);
		expect((failure as Error).message).toMatch(/^the greeting: /);
		expect((failure as Error).stack).toContain("read-once.parity.spec.ts");
		// An async matcher fails from a later task, whose own stack has lost the spec.
		const tree: unknown = await expect
			.element(view.locator)
			.toHaveAriaTree("- paragraph: Goodbye")
			.catch((error: unknown) => error);
		expect((tree as Error).stack).toContain("read-once.parity.spec.ts");
	});

	it("still waits when a check names its wait", async () => {
		const view = await mount({ html: '<p role="status">Idle</p>' });
		addButtonLater(view);
		await expect.element(view.getByRole("button"), NAMED_WAIT).toBeVisible();
		later(() => {
			view.getByRole("status").element().textContent = "Late";
		});
		await expect.element(view.getByRole("status"), { interval: 10 }).toHaveTextContent("Late");
	});

	it(
		"refuses an action on an element that is not there, without waiting for it",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount({ html: "<p>Hello</p>" });
			addButtonLater(view);
			await expect(view.user.click(view.getByRole("button"))).rejects.toThrow(
				/^Cannot find element with locator: getByTestId\('uf-root-\d+'\)\.getByRole\('button'\)/,
			);
			await expect(view.user.focus(view.getByRole("button"))).rejects.toThrow(
				/^Cannot find element with locator: /,
			);
			await expect.element(view.getByRole("button"), NAMED_WAIT).toBeVisible();
		},
	);

	it(
		"refuses a pointer move onto an element that is not visible, without waiting for it",
		{ requires: ["interactivity"] },
		async () => {
			const view = await mount({
				html: '<button type="button" style="visibility: hidden">Hidden</button>',
			});
			const hidden = view.getByText("Hidden");
			for (const move of [view.user.click, view.user.hover, view.user.wheel] as const) {
				await expect(move(hidden, { direction: "down" })).rejects.toThrow(
					/^getByTestId\('uf-root-\d+'\)\.getByText\('Hidden'\).* is not visible: the pointer cannot reach it\./,
				);
			}
			// A focus is no pointer: a script can focus what is not visible, and this one is not
			// focusable, so nothing changes.
			await expect.element(hidden).not.toBeVisible();
		},
	);
});

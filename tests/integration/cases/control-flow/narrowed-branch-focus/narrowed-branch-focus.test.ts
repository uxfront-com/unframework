// control-flow/narrowed-branch-focus: a branch that reads the value its test narrowed keeps its
// elements when that value becomes a new object, as a parent passes after it works its list out
// again. A condition inside the branch tests the value's page and reads nothing of it in its
// operands, so no read needs the value narrowed further: Solid then reads it through the branch's
// accessor, where a keyed branch would be built again and drop the focus (ADR-0046).
import { describeTargets, it, mount, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import PageTrail from "./PageTrail.uf.tsx";
import type { PageTrailProps, Stop } from "./PageTrail.uf.tsx";

/** The props a parent passes for a current page: new objects each time, equal to the last. */
function propsFor(current: number): PageTrailProps {
	const page = (key: string, value: number): Stop => ({ kind: "page", key, page: value });
	return {
		lead: page("lead", 9),
		stops: [page("p1", 1), { kind: "gap", key: "gap" }, page("p2", 2)],
		current,
	};
}

/** The accessible name of each control a page's branches hold. */
const controlsOf = (page: number, here: boolean): Array<string> => [
	`Page ${page}`,
	`Go to ${page}`,
	`${here ? "here" : "there"} at ${page}`,
];

describeTargets("control-flow/narrowed-branch-focus", () => {
	it("renders each page's controls, and the gap between them", async () => {
		const view = await mountScenario(PageTrail, "initial");
		await view.expectParity("initial");
		for (const name of [...controlsOf(9, false), ...controlsOf(1, false), ...controlsOf(2, true)]) {
			await expect.element(view.getByRole("button", { name, exact: true })).toBeVisible();
		}
		await expect
			.element(view.getByRole("button", { name: "Page 2", exact: true }))
			.toHaveAttribute("data-active", "true");
		await expect.element(view.getByRole("button", { name: "Go to 2" })).toHaveClass("on");
	});

	// Browser-only: a rerender has no server twin.
	it(
		"keeps each control, and the focus on the one pressed, when its value is a new object",
		{ requires: ["keyed-identity"] },
		async () => {
			const view = await mount(PageTrail, { props: propsFor(2) });
			const pressed = view.getByRole("button", { name: "Page 2", exact: true });
			await view.user.click(pressed);
			const before = view.getByRole("button").elements();
			await view.rerender(propsFor(2));
			await view.expectParity("replaced");
			await expect.element(pressed).toHaveFocus();
			expectSameElements(view.getByRole("button").elements(), before);
		},
	);

	it(
		"keeps each control when the current page moves too",
		{ requires: ["keyed-identity"] },
		async () => {
			const view = await mount(PageTrail, { props: propsFor(2) });
			const pressed = view.getByRole("button", { name: "Page 1", exact: true });
			await view.user.click(pressed);
			const before = view.getByRole("button").elements();
			await view.rerender(propsFor(1));
			await view.expectParity("moved");
			await expect.element(pressed).toHaveFocus();
			await expect.element(pressed).toHaveAttribute("data-active", "true");
			await expect.element(view.getByRole("button", { name: "here at 1" })).toBeVisible();
			await expect.element(view.getByRole("button", { name: "Go to 2" })).toHaveClass("off");
			expectSameElements(view.getByRole("button").elements(), before);
		},
	);

	// The branch's reads go through its accessor, which has no value once the test fails: the
	// branch has to go before any of them runs again (L13 fails a read that throws or warns).
	it("renders a gap in a page's place, and the page again, as its stop changes kind", async () => {
		const view = await mount(PageTrail, { props: propsFor(2) });
		const { stops } = propsFor(2);
		await view.rerender({
			lead: { kind: "gap", key: "lead" },
			stops: [...stops.slice(0, 2), { kind: "gap", key: "p2" }],
			current: 2,
		});
		await view.expectParity("gapped");
		await expect.element(view.getByRole("button", { name: "Page 1", exact: true })).toBeVisible();
		expect(view.getByRole("button").elements()).toHaveLength(3);
		await view.rerender(propsFor(1));
		await view.expectParity("paged");
		await expect.element(view.getByRole("button", { name: "Page 9", exact: true })).toBeVisible();
		expect(view.getByRole("button").elements()).toHaveLength(9);
	});
});

/** Each control is the element it was, by identity: nine, three for each page. */
function expectSameElements(after: Array<Element>, before: Array<Element>): void {
	expect(after).toHaveLength(9);
	for (const [index, element] of after.entries()) {
		expect(element, `control ${index + 1}: ${before[index]?.textContent}`).toBe(before[index]);
	}
}

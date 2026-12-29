// fallthrough/generic-dynamic-root: a component whose root is a generic component, whose own root
// is a `<component is>` over tags, takes a consumer's attributes and ref on whichever tag renders,
// directly and through a chain of root components (ADR-0068, ADR-0122). Each output's types take
// what both tags take: Qwik's `PropsOf` infers no generic component's props, so its target writes
// the tags out.
import { describeTargets, it, mount } from "@unframework.dev/testing";
import type { View } from "@unframework.dev/testing";
import { expect } from "vitest";

import Page from "./Page.uf.tsx";

/** What a consumer passes each list reaches the element that renders, of the given tag. */
async function expectAttributes(view: View, tag: "ol" | "ul") {
	const fruits = view.getByRole("list", { name: "Fruits" });
	await expect.element(fruits).toHaveAttribute("id", "fruits");
	await expect.element(fruits).toHaveAttribute("data-testid", "fruits");
	await expect.element(fruits).toHaveClass("rows-base", "rows");
	expect(fruits.element().localName).toBe(tag);
	const people = view.getByRole("list", { name: "People" });
	await expect.element(people).toHaveAttribute("id", "people");
	await expect.element(people).toHaveAttribute("data-testid", "people");
	await expect.element(people).toHaveClass("rows-base", "rows", "names");
	expect(people.element().localName).toBe(tag);
}

describeTargets("fallthrough/generic-dynamic-root", () => {
	it("puts the attributes on the first tag", async () => {
		const view = await mount(Page);
		await view.expectParity("initial");
		await expectAttributes(view, "ol");
	});

	it(
		"holds the element that renders in the consumer's ref, as the tag changes",
		{ requires: ["interactivity", "expose"] },
		async () => {
			const view = await mount(Page);
			const read = view.getByRole("button", { name: "Read refs" });
			const refs = view.getByRole("status", { name: "Refs" });
			await view.user.click(read);
			await view.expectParity("read-ordered");
			await expect.element(refs).toHaveTextContent("ol#fruits, ol#people");
			await view.user.click(view.getByRole("button", { name: "Toggle" }));
			await view.expectParity("toggled");
			await expectAttributes(view, "ul");
			await view.user.click(read);
			await view.expectParity("read-unordered");
			await expect.element(refs).toHaveTextContent("ul#fruits, ul#people");
		},
	);
});

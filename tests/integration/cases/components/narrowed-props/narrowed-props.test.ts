// components/narrowed-props: a branch's test narrows an optional `href`, and the
// component the branch renders, or its `<component is>`, passes it to a function that takes a
// string. Solid writes the branch outside its test, as a `<Show>`'s child or its `fallback`, so
// the prop has to read what the test narrowed.
import { describeTargets, it, mountScenario } from "@unframework.dev/testing";
import { expect } from "vitest";

import Pager from "./Pager.uf.tsx";

/** The pages each group of branches renders: a to d are components, e to h `<component is>`. */
const PAGES = ["a", "b", "c", "d", "e", "f", "g", "h"];

describeTargets("components/narrowed-props", () => {
	it("renders the other branch of each test while the href is absent", async () => {
		const view = await mountScenario(Pager, "buttons");
		await view.expectParity("buttons");
		for (const page of PAGES) {
			await expect.element(view.getByRole("button", { name: page, exact: true })).toBeVisible();
			await expect.element(view.getByRole("button", { name: `1${page}` })).toBeVisible();
		}
		expect(view.getByRole("link").elements()).toHaveLength(0);
	});

	it("passes the narrowed href to each component, in each row too", async () => {
		const view = await mountScenario(Pager, "links");
		await view.expectParity("links");
		for (const page of PAGES) {
			await expect
				.element(view.getByRole("link", { name: page, exact: true }))
				.toHaveAttribute("href", `/page/${page}`);
			for (const row of ["1", "2"]) {
				await expect
					.element(view.getByRole("link", { name: `${row}${page}` }))
					.toHaveAttribute("href", `/page/${row}${page}`);
			}
		}
		expect(view.getByRole("button").elements()).toHaveLength(2);
	});

	it("passes it to what fills a slot, and to a tag candidate's children", async () => {
		const view = await mountScenario(Pager, "hash-links");
		await view.expectParity("hash-links");
		await expect.element(view.getByRole("button", { name: "first#1" })).toBeVisible();
		await expect.element(view.getByRole("link", { name: "last#9" })).not.toHaveClass("quiet");
		await expect.element(view.getByRole("strong")).toHaveTextContent("#tag");
	});

	it("passes it to a component's listener", { requires: ["interactivity"] }, async () => {
		const view = await mountScenario(Pager, "links");
		await view.user.click(view.getByRole("button", { name: "copy" }));
		await view.expectParity("copied");
		await expect.element(view.getByRole("status")).toHaveTextContent("/page/{page}");
	});

	it("passes it to the candidate a `<component is>` chooses", async () => {
		const view = await mountScenario(Pager, "quiet-links");
		await view.expectParity("quiet-links");
		for (const page of ["e", "f", "g", "h"]) {
			const link = view.getByRole("link", { name: page, exact: true });
			await expect.element(link).toHaveClass("quiet");
			await expect.element(link).toHaveAttribute("href", `/page/${page}`);
			await expect
				.element(view.getByRole("link", { name: `1${page}` }))
				.toHaveAttribute("href", `/page/1${page}`);
		}
		await expect
			.element(view.getByRole("link", { name: "a", exact: true }))
			.not.toHaveClass("quiet");
	});
});

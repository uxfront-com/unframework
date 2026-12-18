// A hand-written consumer's plain `id` and `title` in the server's markup (ADR-0156), where a
// `popovertarget` works before any script runs, so the host must not hold the `id` there either.
import { expect, it } from "vitest";

import { renderToString } from "../src/toolchain/server.ts";

it("writes a plain id and title on the root alone where the component declares them", async () => {
	const { default: PlainAttributes } = await import("virtual:uf-angular/consumer/PlainAttributes");
	const html = await renderToString(PlainAttributes, {});
	const host = (tag: string) => new RegExp(`<${tag}( [^>]*)?>`).exec(html)![1];
	expect(html.match(/ id="filters"/g)).toHaveLength(1);
	expect(host("uf-plain-panel")).toBe(' style="display: contents;"');
	expect(host("uf-plain-heading")).toBe(' style="display: contents;"');
	expect(host("uf-plain-field")).toBe(' style="display: contents;"');
	expect(host("uf-plain-button")).toContain(' id="save" title="Save it"');
});

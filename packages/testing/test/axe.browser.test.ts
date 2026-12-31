// The guard for Firefox 159 (ADR-0191), whose page crashes when axe reads an ARIA reference as a
// property. The test takes that Firefox's name in Chromium, where the read is only counted.
import { afterEach, expect, it, vi } from "vitest";

import { compareAxe } from "../src/browser/axe.ts";

const PROPERTY = "ariaLabelledByElements";
const native = Object.getOwnPropertyDescriptor(Element.prototype, PROPERTY)!;

afterEach(() => {
	vi.restoreAllMocks();
	Object.defineProperty(Element.prototype, PROPERTY, native);
	document.body.replaceChildren();
});

/** How often axe reads the property on a dialog in a Firefox of this version, and its verdict. */
async function check(version: number, label: string) {
	let reads = 0;
	const counted = {
		...native,
		get(this: Element) {
			reads += 1;
			return native.get!.call(this) as unknown;
		},
	};
	Object.defineProperty(Element.prototype, PROPERTY, counted);
	vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
		`Mozilla/5.0 (X11; Linux x86_64; rv:${version}.0) Gecko/20100101 Firefox/${version}.0`,
	);
	const root = document.createElement("div");
	root.innerHTML = `<div role="dialog" aria-labelledby="${label}"><h2 id="title">Delete?</h2></div>`;
	document.body.append(root);
	const result = await compareAxe(root, []);
	const restored = Object.getOwnPropertyDescriptor(Element.prototype, PROPERTY)?.get;
	return { reads, unexpected: result.unexpected, restored: restored === counted.get };
}

it("reads no reflected reference in Firefox 159, and still finds the dialog's name", async () => {
	expect(await check(159, "title")).toEqual({ reads: 0, unexpected: [], restored: true });
});

it("still fails a dialog without a name in Firefox 159", async () => {
	const { reads, unexpected } = await check(159, "missing");
	expect(reads).toBe(0);
	expect(unexpected.join("\n")).toContain("aria-dialog-name");
});

it("leaves the page as it is in any other Firefox", async () => {
	expect((await check(162, "title")).reads).toBeGreaterThan(0);
});

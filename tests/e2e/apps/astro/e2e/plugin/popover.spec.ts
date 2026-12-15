import { expect, test } from "../../../../harness/fixtures.ts";

// The server's markup holds `popover` and `popovertarget` (ADR-0147), so the browser opens the
// popover itself, with no script to wait for.
test.use({ javaScriptEnabled: false });

test("a button opens its popover with JavaScript turned off", async ({ page }) => {
	await page.goto("/");
	const help = page.locator("#help");
	await expect(help).toBeHidden();
	await page.getByRole("button", { name: "Help" }).click();
	await expect(help).toBeVisible();
});

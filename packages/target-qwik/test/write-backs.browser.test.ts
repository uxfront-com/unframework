// What shows a `v-model` again after other code wrote it back (src/helpers.ts's `showModel` and
// `passModel`), in Chromium: the suite that Angular and Qwik share.
import type { MountedComponent } from "@unframework.dev/codegen";
import { afterEach } from "vitest";

import { writeBackShapes } from "../../codegen/test/write-back-shapes.ts";
import { mount } from "../src/toolchain/client.ts";

let container: HTMLElement;
let mounted: MountedComponent | undefined;

const frame = () =>
	new Promise((resolve) => {
		requestAnimationFrame(resolve);
	});

/** The adapter's settle and two frames, until the page is quiet, as the testing API settles. */
async function settle(): Promise<void> {
	for (let previous = ""; ;) {
		await mounted!.settle();
		await frame();
		await frame();
		if (container.innerHTML === previous) {
			return;
		}
		previous = container.innerHTML;
	}
}

afterEach(async () => {
	await mounted?.unmount();
	mounted = undefined;
	container.remove();
});

writeBackShapes(async (name) => {
	const module = (await import(`../../codegen/test/write-back-shapes/${name}.uf.tsx`)) as {
		default: unknown;
	};
	container = document.createElement("div");
	document.body.append(container);
	mounted = await mount(module.default, container, {});
	await settle();
	return {
		container,
		async act(action) {
			await mounted!.interact!(action);
			await settle();
		},
	};
});

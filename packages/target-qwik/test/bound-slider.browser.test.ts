// What a native Qwik app passes a slider component (ADR-0118): its own `value` wins over the
// model, as any attribute does, and one that holds nothing leaves the model. A `.uf.tsx` consumer
// can't pass `value` (UF1002), so the corpus can't hold this.
import type { MountedComponent } from "@unframework.dev/codegen";
import { afterEach, expect, it } from "vitest";

import { mount } from "../src/toolchain/client.ts";

/** The source, as this target emits it (a computed path: not this tsconfig's). */
const load = async (name: string): Promise<unknown> =>
	((await import(`./behaviour/${name}.uf.tsx`)) as { default: unknown }).default;

let mounted: MountedComponent | undefined;
let container: HTMLElement | undefined;

afterEach(async () => {
	await mounted?.unmount();
	container?.remove();
	mounted = container = undefined;
});

it.each([
	[{}, "40"],
	[{ value: 30 }, "30"],
	[{ value: 150, max: 200 }, "150"],
	[{ value: undefined }, "40"],
	[{ value: null }, "40"],
])("starts a slider its consumer passes %o at its value", async (props, shown) => {
	container = document.createElement("div");
	document.body.append(container);
	mounted = await mount(await load("BoundSlider"), container, { props });
	await mounted.settle();
	expect(container.querySelector("input")!.value).toBe(shown);
});

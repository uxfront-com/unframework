// A consumer's `preventDefault()` on a component whose root listens to the event itself, on a page
// Qwik rendered on its server and resumed (ADR-0169). The serialized page holds a `sync$` as the
// index of its function, so what picks the consumer's `sync$` listeners out has to know them there
// too. The corpus never resumes a Qwik page (its `hydration` cell). `trigger` dispatches as Qwik's
// loader does.
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { jsx } from "@qwik.dev/core";
import { ssrRenderToDom, trigger } from "@qwik.dev/core/testing";
import { formatOutput } from "@unframework.dev/codegen";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";

import target from "../../src/index.ts";
import { asComponent } from "../../src/toolchain/component.ts";
import { lower } from "../lower.ts";

/** Under the plugin's `srcDir` (the fixtures), so the optimizer compiles what is written here. */
const scratch = fileURLToPath(new URL(`../fixtures/.uf-tmp/${randomUUID()}`, import.meta.url));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

// Scenario C of `fallthrough/listener-order` for `change`, which a form may listen to (UF3030), and
// whose own listener says whether the event is prevented by then.
const SOURCE = `import { defineEmits } from "@uxfront/unframework";

export default function Order() {
  return (
    <form onChange={() => console.info("form")}>
      <Box
        onPress={(prevented) => console.info(\`own \${prevented}\`)}
        onChange={(event) => event.preventDefault()}
      />
    </form>
  );
}

function Box() {
  const emit = defineEmits<{ press: [prevented: boolean] }>();
  return <input type="checkbox" onChange={(event) => emit("press", event.defaultPrevented)} />;
}`;

const logged: Array<unknown> = [];
beforeEach(() => {
	logged.length = 0;
	vi.spyOn(console, "info").mockImplementation((line) => void logged.push(line));
});
afterEach(() => void vi.restoreAllMocks());

it("runs a consumer's control once, before the component's own listener, once resumed", async () => {
	const module = lower(SOURCE);
	for (const component of module.components) {
		const files = target.emit(component, {
			module,
			options: undefined,
			report: (diagnostic) => {
				throw new Error(diagnostic.message);
			},
		});
		for (const file of files) {
			const { contents, path } = (await formatOutput(file)).file;
			mkdirSync(dirname(join(scratch, path)), { recursive: true });
			writeFileSync(join(scratch, path), contents);
		}
	}
	const { default: Order }: { default: unknown } = await import(join(scratch, "Order.tsx"));
	const { document } = await ssrRenderToDom(jsx(asComponent(Order), {}));
	const box = document.querySelector("input")!;
	for (let change = 0; change < 2; change++) {
		logged.length = 0;
		await trigger(document.body, box, "change", {
			preventDefault(this: Event) {
				logged.push("control");
				Event.prototype.preventDefault.call(this);
			},
		});
		expect(logged).toEqual(["control", "own true", "form"]);
	}
});

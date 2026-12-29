// Composition's shapes in Qwik (ADR-0053 to ADR-0055, ./src/composition.ts): what each construct
// emits. The corpus runs them through every layer; these pin the forms.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { createOptimizer } from "@qwik.dev/optimizer";
import { formatOutput } from "@unframework.dev/codegen";
import type { EmitContext } from "@unframework.dev/codegen";
import { afterAll, describe, expect, it } from "vitest";

import { STRIPPED_CONTEXT_NAMES } from "../src/composition.ts";
import target from "../src/index.ts";
import { toolchain } from "../src/toolchain/index.ts";
import { emitSource, lower } from "./lower.ts";

const repo = fileURLToPath(new URL("../../..", import.meta.url));
const context = {
	toolchainDir: `${repo}tests/toolchains/qwik`,
	root: `${repo}tests/integration`,
};
/**
 * The timeout of a test that runs a checker (tsgo, oxlint or the optimizer): CI's `Unit tests`
 * is slower than the 5 s default, as for the other targets' L4 tests (./typecheck.test.ts).
 */
const CHECKED = 60_000;

// Scratch components live inside this package, so `@qwik.dev/core` resolves from them.
const scratchRoot = fileURLToPath(new URL("../.uf-tmp", import.meta.url));
mkdirSync(scratchRoot, { recursive: true });
const scratch = mkdtempSync(join(scratchRoot, "composition-test-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe("qwik target: components and fallthrough", () => {
	it("merges a consumer's class and style after the root's own", async () => {
		const contents = await emitSource(
			`export default function Tag({ label }: { label: string }) {
  return <span class="tag" style={{ color: "red" }}>{label}</span>;
}`,
			{ fallthrough: true },
		);
		expect(contents).toContain(
			'{ label: string } & Omit<PropsOf<"span">, "label" | "class" | "style"> & {',
		);
		expect(contents).toContain("({ label, class: className, style, ...attributes })");
		// The rest, spread last, holds the scope attributes too (ADR-0118).
		expect(contents).toContain(
			'<span class={["tag", className]} style={{ color: "red", ...style }} {...attributes}>',
		);
		expect(contents).not.toContain("scopeAttributes");
	});

	it("writes a child's event as its QRL prop, and a function it names as a QRL", async () => {
		const contents = await emitSource(
			`import { defineEmits, ref } from "@uxfront/unframework";

export default function Form() {
  const cleared = ref("");
  function clear(label: string) {
    cleared.value = label;
  }
  return <section><Field onClear={clear} /><output>{cleared.value}</output></section>;
}

function Field() {
  const emit = defineEmits<{ clear: [label: string] }>();
  return <button type="button" onClick={() => emit("clear", "x")}>Clear</button>;
}`,
		);
		expect(contents).toContain('import { Field } from "./Field";');
		expect(contents).toContain("const clear = $((label: string) => {");
		expect(contents).toContain("<Field onClear$={clear} />");
	});
});

// What falls through (ADR-0118, ./src/fallthrough.ts): attributes and listeners as the props'
// rest, a ref on a child that exposes nothing as its root element.
describe("qwik target: attributes, listeners and refs that fall through", () => {
	const chip = `import { defineEmits } from "@uxfront/unframework";

export default function Chip({ label, tone }: { label: string; tone?: string }) {
  const emit = defineEmits<{ pick: [label: string]; click: [] }>();
  return <button type="button" class="chip" onClick={() => emit("pick", label)}>{label}</button>;
}`;

	it("spreads the rest last on the root, without a prop the component declares", async () => {
		const contents = await emitSource(chip, { fallthrough: true });
		// The element's attributes, but for the declared names, `click` among them (an emit).
		expect(contents).toContain(
			'Omit<PropsOf<"button">, "label" | "tone" | "onPick$" | "onClick$" | "class" | "style">',
		);
		// Every declared prop is named, so none falls through: an unread one as `_name`.
		expect(lines(contents)).toContain(
			lines(`label,
        onPick$,
        class: className,
        style,
        tone: _tone,
        onClick$: _onClick$,
        ...attributes`),
		);
		expect(lines(contents)).toContain(
			lines(`class={["chip", className]}
        onClick$={() => onPick$?.(label)}
        style={style}
        {...attributes}`),
		);
	});

	it("runs a consumer's listener of an event the root listens to after the root's own", async () => {
		const contents = await emitSource(
			`import { ref } from "@uxfront/unframework";

export default function Chip({ label }: { label: string }) {
  const count = ref(0);
  function note() { count.value++; }
  return <button type="button" onClick={note} onFocus={() => note()}>{label}{count.value}</button>;
}`,
			{ fallthrough: true },
		);
		expect(contents).toContain(
			"({ label, class: className, style, onClick$, onFocus$, ...attributes })",
		);
		// One `$` handler, the array's last entry: Qwik's loader runs an ancestor's listener before
		// any handler that follows one that returns a promise (ADR-0171).
		expect(lines(contents)).toContain(
			lines(`onClick$={[
          ...syncListeners(onClick$),
          $((event, element) => {
            count.value++;
            runListeners(onClick$, event, element);
          }),
        ]}
        onFocus$={[
          ...syncListeners(onFocus$),
          $((event, element) => {
            count.value++;
            runListeners(onFocus$, event, element);
          }),
        ]}`),
		);
	});

	it("writes a root's own listener without a block, beside names of its own", async () => {
		const contents = await emitSource(
			`export default function Chip({ label }: { label: string }) {
  return <button type="button" onClick={() => { const { event, element, runListeners } = { event: "a", element: "b", runListeners: "c" }; console.info(event, element, runListeners); }}>{label}</button>;
}`,
			{ fallthrough: true },
		);
		expect(lines(contents)).toMatch(
			/\$\(\((event_\d), (element_\d)\) => \{\nconst \{ event, element, runListeners \} = [^]*\n(runListeners_\d)\(onClick\$, \1, \2\);\n\}\),/,
		);
	});

	it("runs a consumer's listener of a `v-model` root's event after the write, in one handler", async () => {
		const contents = await emitSource(
			`import { defineModel } from "@uxfront/unframework";

export default function Check() {
  const checked = defineModel<boolean>("checked", { default: false });
  return <input type="checkbox" v-model={checked.value} />;
}`,
			{ fallthrough: true },
		);
		expect(lines(contents)).toContain(
			lines(`onChange$={[
          ...syncListeners(onChange$),
          $((event, element) => {
            setChecked(element.checked);
            runListeners(onChange$, event, element);
          }),
        ]}`),
		);
	});

	it("spreads the rest on the element that spreads the source's, and keeps the scope on the root", async () => {
		const contents = await emitSource(
			`import { defineOptions } from "@uxfront/unframework";

export default function Field({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  return <label class="field">{label} <input {...rest} class="input" name="x" /></label>;
}`,
		);
		expect(contents).toContain('<label class="field" {...scopeAttributes(attributes)} ref={ref}>');
		expect(contents).toContain(
			'<input class={["input", className]} name="x" style={style} {...restAttributes(attributes)} />',
		);
		expect(contents).toContain(
			'function restAttributes(attributes: PropsOf<"input">): PropsOf<"input"> {',
		);
		expect(contents).toContain("ref?: Signal<Element | undefined>");
	});

	it("fills a consumer's ref of the root beside the root's own template ref", async () => {
		const contents = await emitSource(
			`import { useTemplateRef } from "@uxfront/unframework";

export default function Name() {
  const input = useTemplateRef<HTMLInputElement>();
  return <input ref={input} aria-label="Name" />;
}`,
			{ fallthrough: true },
		);
		expect(contents).toContain("({ class: className, style, ref, ...attributes })");
		expect(lines(contents)).toContain(
			lines(`ref={(element) => {
        input.value = element;
        if (ref) ref.value = element;
      }}`),
		);
		// Without a ref of its own, the root takes the consumer's in the rest.
		const plain = await emitSource(
			`export default function Name() {
  return <input aria-label="Name" />;
}`,
			{ fallthrough: true },
		);
		expect(plain).toContain("({ class: className, style, ...attributes })");
		expect(plain).not.toContain("ref");
	});

	it("passes a parent's attributes and listeners as the child's element takes them", async () => {
		const contents = await emitSource(
			`import { defineEmits } from "@uxfront/unframework";

export default function Bar() {
  return (
    <div>
      <Chip label="Ada" tabindex="0" aria-pressed="true" onKeydown={(event) => { event.preventDefault(); console.log(event.key); }} />
    </div>
  );
}

function Chip({ label }: { label: string }) {
  const emit = defineEmits<{ pick: [label: string] }>();
  return <button type="button" onClick={() => emit("pick", label)}>{label}</button>;
}`,
		);
		// A control runs in a `sync$`, not as a marker: the child's element may listen to the event
		// from the window, where its markers would apply to every event of the page.
		expect(lines(contents)).toContain(
			lines(`<Chip
        label="Ada"
        tabIndex={0}
        aria-pressed="true"
        onKeyDown$={[
          sync$((event: KeyboardEvent) => {
            event.preventDefault();
          }),
          $((event: KeyboardEvent) => {
            console.log(event.key);
          }),
        ]}
      />`),
		);
		expect(contents).not.toContain("preventdefault:");
	});

	it("hands a root component one signal for the root's own ref and a consumer's", async () => {
		const contents = await emitSource(
			`import { onMounted, useTemplateRef } from "@uxfront/unframework";

export default function Primary({ text }: { text: string }) {
  const own = useTemplateRef<HTMLButtonElement>();
  onMounted(() => own.value?.focus());
  return <Base ref={own} text={text} />;
}

function Base({ text }: { text: string }) {
  return <button type="button">{text}</button>;
}`,
			{ fallthrough: true },
		);
		// Qwik serialises a component's props, which a function ref is not (Q34).
		expect(contents).not.toContain("(element) =>");
		expect(contents).toContain("ref?: Signal<HTMLButtonElement | undefined>");
		// The consumer's, filled as the server renders, or else the own one; the own one is filled
		// from the consumer's before the component's own visible tasks run.
		expect(lines(contents)).toContain(
			lines(`const own = useSignal<HTMLButtonElement>();
        useVisibleTask$(
          ({ track }) => {
            if (ref) own.value = track(ref);
          },
          { strategy: "document-ready" },
        );
        const rootRef = ref ?? own;
        useVisibleTask$(
          () => {
            own.value?.focus();`),
		);
		expect(contents).toContain("<Base ref={rootRef} text={text}");
	});

	it("types what passes on to a root component as that component's props", async () => {
		const contents = await emitSource(
			`export default function Primary({ text }: { text: string }) {
  return <Base value={1} tone="primary" class={text} />;
}

function Base({ value, tone }: { value: number; tone: "primary" | "secondary" }) {
  return <button type="button" class={tone}>{value}</button>;
}`,
			{ fallthrough: true },
		);
		// Not the tag's `value` (`string | number | readonly string[]`), and without the props the
		// root sets, which a consumer then need not pass.
		expect(contents).toContain(
			'Omit<PropsOf<typeof Base>, "text" | "class" | "style" | "value" | "tone">',
		);
		// Qwik's `PropsOf` infers no generic component's props: it takes the tag's attributes,
		// without what the generic component declares.
		const generic = await emitSource(
			`export default function Wrapper({ label }: { label: string }) {
  return <Items items={["a"]} aria-label={label} />;
}

function Items<T extends string>({ items }: { items: T[] }) {
  return <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}`,
			{ fallthrough: true },
		);
		expect(generic).toContain('Omit<PropsOf<"ul">, "label" | "class" | "style" | "items">');
	});

	it(
		"types what passes on to a generic root component without what it declares (L4)",
		async () => {
			// Qwik's `PropsOf` infers no generic component's props, so the rest takes the tag's
			// attributes, without the root's own `size`, whose type is narrower than an <select>'s.
			const source = `export default function Page() {
  return <div><Choice label="c" id="c" /></div>;
}

function Choice({ label }: { label: string }) {
  return <Pick items={["a", "b"]} title={label} />;
}

function Pick<T extends string>({ items, name, size }: { items: T[]; name?: T; size?: "s" | "m" }) {
  return <select aria-label="pick" name={name} class={size}>{items.map((i) => <option key={i} value={i}>{i}</option>)}</select>;
}`;
			await expectCheckedClean([source]);
		},
		CHECKED,
	);

	it(
		"types what passes on to a generic root component by every tag its root may render (L4)",
		async () => {
			// The root component's root is a `<component is>` over tags (ADR-0122): the rest takes what
			// both tags take, through a chain in the module, and a consumer's ref either element.
			const wrapper = `export default function Wrapper({ label }: { label: string }) {
  return <Middle items={["a"]} aria-label={label} />;
}

function Middle<T extends string>({ items }: { items: T[] }) {
  return <Items items={items} />;
}

function Items<T extends string>({ items, ordered }: { items: T[]; ordered?: boolean }) {
  return <component is={ordered ? "ol" : "ul"}>{items.map((item) => <li key={item}>{item}</li>)}</component>;
}`;
			expect(await emitSource(wrapper, { fallthrough: true })).toMatch(
				/Omit<\s*PropsOf<"ol"> & PropsOf<"ul">,\s*"label" \| "class" \| "style" \| "items"\s*>/,
			);
			await expectCheckedClean([
				`import { onMounted, useTemplateRef } from "@uxfront/unframework";

export default function Page() {
  const list = useTemplateRef<HTMLOListElement | HTMLUListElement>();
  onMounted(() => list.value?.focus());
  return <div><Wrapper label="List" id="list" ref={list} /></div>;
}

${wrapper.replace("export default ", "")}`,
			]);
		},
		CHECKED,
	);

	it("keeps a consumer's listener out of the root's capture and passive listeners", async () => {
		const contents = await emitSource(
			`import { ref } from "@uxfront/unframework";

export default function Box({ label }: { label: string }) {
  const count = ref(0);
  return (
    <div role="toolbar" tabindex="-1" aria-label={label} onKeydownCapture={() => count.value++} onWheelPassive={() => count.value++}>
      <button type="button" onKeydown={() => count.value++}>{count.value}</button>
    </div>
  );
}`,
			{ fallthrough: true },
		);
		// The root's capture listener runs from the window, and the consumer's, in the rest, in the
		// bubble phase on the root; neither listener of the wheel is passive.
		expect(contents).not.toContain("capture:keydown");
		expect(contents).not.toContain("passive:wheel");
		expect(contents).toContain("window:onKeyDown$={(event, element) => {");
		expect(contents).toContain("({ label, class: className, style, onWheel$, ...attributes })");
		expect(lines(contents)).toContain(
			lines(`onWheel$={[
          ...syncListeners(onWheel$),
          $((event, element) => {
            count.value++;
            runListeners(onWheel$, event, element);
          }),
        ]}`),
		);
	});

	it(
		"passes a ref, attributes and listeners through a root component, checked clean (L4, L5)",
		async () => {
			await expectCheckedClean([
				`import { onMounted, ref, useTemplateRef } from "@uxfront/unframework";

export default function Bar() {
  const save = useTemplateRef<HTMLButtonElement>();
  const count = ref(0);
  onMounted(() => save.value?.focus());
  return (
    <div>
      <Primary ref={save} text="Save" id="save" aria-label="Save draft" onClick={() => count.value++} />
      <Box label="Tools" onKeydown={(event) => { event.preventDefault(); count.value++; }} onWheel={() => count.value++} />
    </div>
  );
}

function Primary({ text }: { text: string }) {
  const own = useTemplateRef<HTMLButtonElement>();
  onMounted(() => own.value?.setAttribute("data-mounted", ""));
  return <Base ref={own} value={1} tone="primary" class={text} />;
}

function Base({ value, tone }: { value: number; tone: "primary" | "secondary" }) {
  return <button type="button" class={tone}>{value}</button>;
}

function Box({ label }: { label: string }) {
  const count = ref(0);
  return (
    <div role="toolbar" tabindex="-1" aria-label={label} onKeydownCapture={() => count.value++} onWheelPassive={() => count.value++}>
      <button type="button" onKeydown={() => count.value++}>{count.value}</button>
    </div>
  );
}`,
			]);
		},
		CHECKED,
	);

	it(
		"emits what falls through so it type-checks and lints clean (L4, L5)",
		async () => {
			await expectCheckedClean([
				`import { defineEmits, defineOptions, ref, useTemplateRef } from "@uxfront/unframework";

export default function Bar() {
  const count = ref(0);
  const field = useTemplateRef<HTMLLabelElement>();
  const chip = useTemplateRef<HTMLButtonElement>();
  return (
    <div>
      <Chip ref={chip} label="Ada" id="chip" aria-pressed={count.value > 0} onClick={() => count.value++} onPick={(label) => console.log(label)} />
      <Field ref={field} label="Name" placeholder="Ada" class="wide" onFocus={() => count.value++} />
      <button type="button" onClick={() => { chip.value?.focus(); field.value?.click(); }}>Focus</button>
    </div>
  );
}

function Chip({ label }: { label: string }) {
  const emit = defineEmits<{ pick: [label: string] }>();
  const own = useTemplateRef<HTMLButtonElement>();
  return <button ref={own} type="button" onClick={() => emit("pick", label)}>{label}</button>;
}

function Field({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  return <label>{label} <input {...rest} onFocus={() => console.log("own")} /></label>;
}`,
			]);
		},
		CHECKED,
	);
});

describe("qwik target: slots", () => {
	it("projects the default slot and renders any other as a QRL render prop", async () => {
		const contents = await emitSource(
			`import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Card() {
  const slots = defineSlots<{ default?(): Element; title?(): Element; item?(props: { n: number }): Element }>();
  return (
    <div>
      {slots.title?.() ?? "Untitled"}
      {slots.title ? <hr /> : null}
      {slots.item?.({ n: 1 })}
      {slots.default?.() ?? <p>Empty</p>}
    </div>
  );
}`,
		);
		expect(contents).toContain("export interface CardSlots {");
		expect(contents).toContain("title$?: QRL<() => JSXOutput>;");
		expect(contents).toContain("item$?: QRL<(props: { n: number }) => JSXOutput>;");
		expect(contents).toContain('{title$?.() ?? "Untitled"}');
		expect(contents).toContain("{title$ ? <hr /> : null}");
		expect(contents).toContain("{item$?.({ n: 1 })}");
		expect(contents).toContain("<Slot>\n");
	});

	// Qwik's Vite plugin strips, from an app's build, each `$` segment whose name starts with one
	// of its context names, so a fill passed as `action$` renders nothing and its call throws
	// `Code(Q14)` (ADR-0158).
	describe("a slot named like a context name an app's build strips", () => {
		const shelf = `import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Page() {
  return (
    <Shelf>
      {{
        action: () => <button type="button">Undo</button>,
        route: () => <a href="/">Home</a>,
        client: () => <i>Client</i>,
        title: () => <b>Title</b>,
      }}
    </Shelf>
  );
}

function Shelf() {
  const slots = defineSlots<{ action?(): Element; route?(): Element; client?(): Element; title?(): Element }>();
  return <div>{slots.action?.()}{slots.route?.()}{slots.client?.()}{slots.title?.()}</div>;
}`;

		it("passes it under a name the build keeps", async () => {
			const contents = await emitSource(shelf);
			expect(contents).toContain('actionSlot$={() => <button type="button">Undo</button>}');
			expect(contents).toContain('slotRoute$={() => <a href="/">Home</a>}');
			expect(contents).toContain("slotClient$={() => <i>Client</i>}");
			expect(contents).toContain("title$={() => <b>Title</b>}");
			const child = await emitSource(
				shelf
					.replace(/export default function Page[\s\S]*?\n}\n\n/, "")
					.replace("function Shelf", "export default function Shelf"),
			);
			expect(child).toContain("actionSlot$?: QRL<() => JSXOutput>;");
			expect(child).toContain("slotRoute$?: QRL<() => JSXOutput>;");
			expect(child).toContain("{actionSlot$?.()}");
		});

		it.each(["client", "server"] as const)(
			"keeps every fill in an app's %s build",
			async (build) => {
				const contents = await emitSource(shelf);
				const optimizer = await createOptimizer();
				const { modules } = await optimizer.transformModules({
					input: [{ path: "Page.tsx", code: contents }],
					srcDir: scratch,
					entryStrategy: { type: "segment" },
					minify: "none",
					transpileTs: true,
					transpileJsx: true,
					explicitExtensions: true,
					mode: "prod",
					isServer: build === "server",
					stripCtxName: [...STRIPPED_CONTEXT_NAMES[build]],
				});
				const noops = modules.flatMap(({ code }) => code.match(/_noopQrl\w*\([^)]*\)/g) ?? []);
				expect(noops).toEqual([]);
			},
			CHECKED,
		);

		it("strips the context names Qwik's Vite plugin strips", () => {
			const plugin = readFileSync(
				fileURLToPath(
					new URL("../node_modules/@qwik.dev/core/dist/optimizer.mjs", import.meta.url),
				),
				"utf8",
			).replaceAll(/\s+/g, "");
			for (const names of Object.values(STRIPPED_CONTEXT_NAMES)) {
				expect(plugin).toContain(JSON.stringify(names));
			}
		});

		it("keeps it out of the props a wrapper passes on to its root", async () => {
			const contents = await emitSource(
				`import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Toaster() {
  return <Base>{{ action: () => <button type="button">Undo</button> }}</Base>;
}

function Base() {
  const slots = defineSlots<{ action?(): Element }>();
  return <div>{slots.action?.()}</div>;
}`,
				{ fallthrough: true },
			);
			expect(contents).toContain('Omit<PropsOf<typeof Base>, "class" | "style" | "actionSlot$">');
		});

		it("keeps it out of the rest when the component never renders it", async () => {
			const contents = await emitSource(
				`import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Quiet() {
  const slots = defineSlots<{ action?(): Element }>();
  return <div>Quiet</div>;
}`,
				{ fallthrough: true },
			);
			expect(contents).toContain("actionSlot$: _actionSlot$");
		});

		it("reports two slots the qwik target would pass as one prop", () => {
			const module = lower(`import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Bar() {
  const slots = defineSlots<{ action?(): Element; actionSlot?(): Element }>();
  return <div>{slots.action?.()}{slots.actionSlot?.()}</div>;
}`);
			const reported: Array<Parameters<EmitContext["report"]>[0]> = [];
			const files = target.emit(module.components[0]!, {
				module,
				options: undefined,
				report: (diagnostic) => void reported.push(diagnostic),
			});
			expect(files).toEqual([]);
			expect(reported).toEqual([
				expect.objectContaining({
					code: "UF1002",
					severity: "error",
					message:
						"The slots `action` and `actionSlot` are both the qwik prop `actionSlot$`: an app's Qwik build strips a prop named `action$`, so the qwik target passes the slot `action` as `actionSlot$`, a name the other slot takes.",
				}),
			]);
		});
	});

	// Qwik's scheduler loops when a signal in a `<Slot>`'s fallback changes in the update that
	// removes the `<Slot>`, so a fallback takes the values it reads as parameters (ADR-0131).
	describe("a default slot's fallback that reads a value", () => {
		const fallback = (body: string, setup = "") =>
			emitSource(
				`import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export interface User {
  name: string;
}

export default function Greeting({ user }: { user?: User }) {
  const slots = defineSlots<{ default?(): Element }>();
  ${setup}
  return <p>{${body}}</p>;
}`,
			).then((contents) => contents.replaceAll(/\s+/g, " "));

		it("takes a prop the condition narrows as a parameter of its own name", async () => {
			const contents = await fallback(
				`user ? <b>{slots.default?.() ?? user.name}</b> : <i>{slots.default?.() ?? "Guest"}</i>`,
			);
			expect(contents).toContain("<Slot>{((user) => user.name)(user)}</Slot>");
			expect(contents).toContain("<Slot>Guest</Slot>");
		});

		it("passes each value once to a fallback with elements and attributes", async () => {
			const contents = await fallback(
				`user ? <b>{slots.default?.() ?? <span title={user.name}>{user.name}</span>}</b> : null`,
			);
			expect(contents).toContain(
				"<Slot> {((user) => ( <span title={user.name}>{user.name}</span> ))(user)} </Slot>",
			);
		});

		it("takes a signal's value under a name of its own", async () => {
			const contents = await fallback(
				`current.value ? <b>{slots.default?.() ?? current.value.name}</b> : null`,
				"const current = ref<User | undefined>(user);",
			);
			expect(contents).toContain(
				"<Slot>{((currentValue) => currentValue.name)(current.value)}</Slot>",
			);
		});

		it("keeps a listener's writes on the signal the fallback reads", async () => {
			const contents = await fallback(
				`slots.default?.() ?? <button type="button" onClick={() => count.value++}>{count.value}</button>`,
				"const count = ref(0);",
			);
			expect(contents).toContain("((countValue) => (");
			expect(contents).toContain("onClick$={() => count.value++}>");
			expect(contents).toContain("{countValue} </button>");
			expect(contents).toContain("))(count.value)");
		});

		// What the render declares before it returns, it declares in the arrow, beside the parameters.
		it("declares a `<component is>` choice in the arrow", async () => {
			const contents = await fallback(
				`label.value ? <b>{slots.default?.() ?? <component is={label.value ? "a" : "button"}>{label.value}</component>}</b> : null`,
				'const label = ref("Go");',
			);
			expect(contents).toContain('const label = useSignal("Go"); return (');
			expect(contents).toContain(
				'((labelValue) => { const Tag = labelValue ? "a" : "button"; return <Tag>{labelValue}</Tag>; })(label.value)',
			);
		});

		it("declares a form control's model value in the arrow", async () => {
			const contents = await fallback(
				`user ? <b>{slots.default?.() ?? <input aria-label={user.name} v-model={text.value} />}</b> : null`,
				'const text = ref("");',
			);
			expect(contents).toContain('const text = useSignal(""); return (');
			expect(contents).toContain(
				"((user, textValue) => { const currentText = textValue; return ( <input aria-label={user.name} value={currentText}",
			);
			expect(contents).toContain("(text.value = element.value)");
			expect(contents).toContain("})(user, text.value)");
		});

		it(
			"emits fallbacks with declarations that type-check and lint clean",
			async () => {
				// One `<Slot>` each: two at once would make the slot a render prop (ADR-0128).
				const field = (body: string) => `import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Field({ label }: { label?: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  const text = ref("");
  return <p>{${body}}</p>;
}`;
				await expectCheckedClean([
					field(
						`label ? <b>{slots.default?.() ?? <input aria-label={label} v-model={text.value} />}</b> : <i>{slots.default?.() ?? "None"}</i>`,
					),
					field(
						`text.value ? <b>{slots.default?.() ?? <component is={text.value ? "a" : "button"}>{text.value}</component>}</b> : null`,
					),
				]);
			},
			CHECKED,
		);

		it("keeps a fallback that reads no value as it is", async () => {
			const contents = await fallback(`slots.default?.() ?? <em>Nothing to report.</em>`);
			expect(contents).toContain("<Slot> <em>Nothing to report.</em> </Slot>");
		});
	});
});

describe("qwik target: models", () => {
	it("reads a model through a computed of its prop or local signal, and writes it through a setter", async () => {
		const contents = await emitSource(
			`import { defineModel } from "@uxfront/unframework";

export default function Toggle() {
  const open = defineModel<boolean>("open", { default: false });
  return <button type="button" onClick={() => (open.value = !open.value)}>{open.value ? "On" : "Off"}</button>;
}`,
		);
		expect(contents).toContain("export interface ToggleModels {");
		expect(contents).toContain("onOpenChange$?: QRL<(open: boolean) => void>;");
		expect(contents).toContain("({ open: openProp, onOpenChange$, ref })");
		expect(contents).toContain("const openLocal = useSignal<boolean>(false);");
		expect(contents).toContain(
			"const open = useComputed$(() => (openProp === undefined ? openLocal.value : openProp));",
		);
		expect(contents).toContain("if (openProp === undefined) openLocal.value = next;");
		expect(contents).toContain("await onOpenChange$?.(next);");
		expect(contents).toContain("onClick$={() => setOpen(!open.value)}");
	});

	it("reads a control's model in render, so Qwik sets the property", async () => {
		const contents = await emitSource(
			`import { ref } from "@uxfront/unframework";

export default function Search() {
  const query = ref("");
  const weight = ref(0);
  return <form><input v-model={query.value} /><input v-model_number={weight.value} /></form>;
}`,
		);
		expect(contents).toContain("const currentQuery = query.value;");
		expect(contents).toContain(
			"<input value={currentQuery} onInput$={(_, element) => (query.value = element.value)} />",
		);
		expect(contents).toContain("const weightInput = useSignal<HTMLInputElement>();");
		expect(contents).toContain(
			"value={modelText.shown(weightInput.value, currentWeight, { number: true })}",
		);
		expect(contents).toContain("(weight.value = modelText.read(element, { number: true }))");
	});

	// One `v-model` printed more than once (ADR-0154): a `ref` signal would render forever.
	describe("a text control the page may hold more than once", () => {
		const field = '<input type="number" v-model={size.value} />';
		const owned = '<input type="number" ref={own} v-model={size.value} />';
		const page = (
			render: string,
			rest = "",
		) => `import { Transition, defineSlots, ref, useTemplateRef } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Page() {
  const size = ref(1);
  ${render.includes("ref={own}") ? "const own = useTemplateRef<HTMLInputElement>();" : ""}
  return <section>${render}</section>;
}
${rest}`;
		const child = (slots: string) => `
function Child() {
  const slots = defineSlots<{ default?(): Element; row?(): Element }>();
  return <div>${slots}</div>;
}`;
		const twice = child("<p>{slots.default?.()}</p><p>{slots.default?.()}</p>");
		const once = child("<p>{slots.default?.()}</p>");
		const shown = "value={modelCopies.shown(sizeCopies, currentSize, { number: true })}";
		const ref = "ref={(element) => modelCopies.show(sizeCopies, element, currentSize)}";

		it.each([
			["in a list", page(`{["a"].map((row) => <p key={row}>${field}</p>)}`)],
			[
				"in a list in a list",
				page(
					`{["a"].map((row) => <p key={row}>{["b"].map((cell) => <i key={cell}>${field}</i>)}</p>)}`,
				),
			],
			[
				"in a slot rendered once, in a list",
				page(`{["a"].map((row) => <Child key={row}>${field}</Child>)}`, once),
			],
			["in a repeated slot", page(`<Child>${field}</Child>`, twice)],
			[
				"in a repeated named slot",
				page(
					`<Child>{{ row: () => ${field} }}</Child>`,
					child("{[1, 2].map((n) => <p key={n}>{slots.row?.()}</p>)}"),
				),
			],
			[
				"in a slot that only one of a `<component is>`'s candidates repeats",
				page(
					`<component is={size.value > 1 ? Child : Once}>${field}</component>`,
					`${twice}${once.replace("Child", "Once")}`,
				),
			],
			[
				"in a `<component is>` over tags, in a list",
				page(
					`{["a"].map((row) => <i key={row}><component is={size.value > 1 ? "b" : "u"}>${field}</component></i>)}`,
				),
			],
		])("keeps its copies where no render follows them, %s", async (_, source) => {
			const contents = await emitSource(source);
			expect(contents).toContain(
				"const sizeCopies = useConstant((): Set<HTMLInputElement> => new Set());",
			);
			expect(contents).toContain(ref);
			expect(contents).toContain(shown);
			expect(contents).not.toContain("sizeInput");
		});

		it("declares the copies in the component's body for a list in a slot's fallback", async () => {
			const contents = await emitSource(
				`import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Page() {
  const slots = defineSlots<{ default?(): Element }>();
  const size = ref(1);
  return <section>{slots.default?.() ?? <p>{["a"].map((row) => <i key={row}>${field}</i>)}</p>}</section>;
}`,
			);
			expect(contents).toContain("<Slot>");
			expect(contents).toContain("const sizeCopies = useConstant(");
			expect(contents.indexOf("const sizeCopies = useConstant(")).toBeLessThan(
				contents.indexOf("return ("),
			);
		});

		it("keeps the signal where the slot renders once", async () => {
			const contents = await emitSource(page(`<Child>${field}</Child>`, once));
			expect(contents).toContain("ref={sizeInput}");
			expect(contents).not.toContain("modelCopies");
		});

		it("leaves a plain text field's template ref alone", async () => {
			const contents = await emitSource(
				page("<Child><input ref={own} v-model={name.value} /></Child>", twice).replace(
					"const size = ref(1);",
					'const name = ref("");',
				),
			);
			expect(contents).toContain("ref={own}");
			expect(contents).not.toContain("modelCopies");
		});

		it("fills the field's own template ref in the same ref", async () => {
			const contents = await emitSource(page(`<Child>${owned}</Child>`, twice));
			expect(contents).toMatch(
				/ref=\{\(element\) => \{\s+own\.value = element;\s+modelCopies\.show\(sizeCopies, element, currentSize\);\s+\}\}/,
			);
			expect(contents).not.toContain("ref={own}");
		});

		it.each([
			["an element", (each: string) => each],
			["a condition's branch", (each: string) => `{size.value !== 3 && ${each}}`],
		])("casts the element a transition's helper hands it, as %s", async (_, wrap) => {
			const inside = (each: string) =>
				page(`<Child><Transition name="fade">${wrap(each)}</Transition></Child>`, twice);
			const bare = await emitSource(inside(field));
			expect(bare).toContain(
				"modelCopies.show(sizeCopies, element as HTMLInputElement, currentSize)",
			);
			const contents = await emitSource(inside(owned));
			expect(contents).toContain("own.value = element as HTMLInputElement;");
			const [input = ""] = contents.match(/<input[^]*?\/>/) ?? [];
			expect(input.match(/\bref=/g)).toHaveLength(1);
		});
	});

	// Qwik leaves a field's text where its `value` becomes `null`: `value={currentText ?? ""}`.
	it.each([
		["ref<string | null>(null)", true],
		["ref<string | undefined>()", true],
		["ref<string>()", true],
		["ref<Draft>(null)", true],
		["ref<Written>(null)", true],
		["ref(null)", true],
		["ref(draft)", true],
		["ref(label.length ? label : null)", true],
		['ref("" as string | null)', true],
		['defineModel<string | null>("text", { default: "" })', true],
		['defineModel<string>("text")', true],
		['ref("")', false],
		["ref(`Dear ${label}`)", false],
		["ref(label)", false],
		['ref<string>("")', false],
		['ref<Tone>("info")', false],
		['ref("info" as Tone)', false],
		['defineModel<string>("text", { default: "" })', false],
		['defineModel<string>("text", { required: true })', false],
	])(
		"guards a text field's value where its model may be `null`: %s (%s)",
		async (model, guarded) => {
			const api = model.startsWith("ref") ? "ref" : "defineModel";
			const contents = await emitSource(
				`import { ${api} } from "@uxfront/unframework";
import type { Written } from "./written.ts";

type Draft = string | null;
export type Tone = "info" | "warn";

export default function Field({ label, draft }: { label: string; draft: Draft }) {
  const text = ${model};
  return <p title={label}><input v-model={text.value} />{draft}</p>;
}`,
			);
			expect(contents).toContain(guarded ? 'value={currentText ?? ""}' : "value={currentText}");
		},
	);

	// A control's type and modifiers shape its signal and its task, so only alike controls share one.
	it("gives unlike controls of one written-back model a signal each, and radios one", async () => {
		const contents = await emitSource(
			`import { ref, watch } from "@uxfront/unframework";

export default function Note() {
  const note = ref("");
  watch(() => note.value, () => { note.value = ""; });
  return (
    <form>
      <input v-model={note.value} />
      <textarea v-model={note.value} />
      <input v-model_trim={note.value} />
      <input type="radio" name="note" value="a" v-model={note.value} />
      <input type="radio" name="note" value="b" v-model={note.value} />
    </form>
  );
}`,
		);
		const signals = [...contents.matchAll(/const (\w+) = useSignal<(HTML\w+)>\(\);/g)]
			.map(([, name, type]) => ({ name, type }))
			.filter(({ name }) => name!.startsWith("noteControl"));
		expect(signals).toEqual([
			{ name: "noteControl", type: "HTMLInputElement" },
			{ name: "noteControl_1", type: "HTMLTextAreaElement" },
			{ name: "noteControl_2", type: "HTMLInputElement" },
		]);
		const tasks = [
			...contents.matchAll(/showModel\((noteControl\w*)\.value, track\(note\)(.*?)\);/g),
		];
		expect(tasks.map(([, name, options]) => [name, options])).toEqual([
			["noteControl", ""],
			["noteControl_1", ""],
			["noteControl_2", ", { trim: true }"],
		]);
	});
});

describe("qwik target: replaced nodes", () => {
	it("puts a conditional a sibling follows in a fragment of its own", async () => {
		const contents = await emitSource(
			`import { ref } from "@uxfront/unframework";

export default function Swap() {
  const on = ref(false);
  return (
    <div>
      {on.value ? <h2>On</h2> : <p>Off</p>}
      <button type="button" onClick={() => (on.value = !on.value)}>Toggle</button>
      {on.value ? <em>Last</em> : null}
    </div>
  );
}`,
		);
		expect(contents).toContain("<>{on.value ? <h2>On</h2> : <p>Off</p>}</>");
		expect(contents).toContain("{on.value ? <em>Last</em> : null}");
		expect(contents).not.toContain("<>{on.value ? <em>Last</em> : null}</>");
	});
});

describe("qwik target: expose and context", () => {
	it("fills the consumer's ref with the exposed QRLs once in the document", async () => {
		const contents = await emitSource(
			`import { defineExpose, ref } from "@uxfront/unframework";

export default function Counter() {
  const count = ref(0);
  function reset() {
    count.value = 0;
  }
  defineExpose({ reset });
  return <output>{count.value}</output>;
}`,
		);
		expect(contents).toContain("ref?: Signal<object | undefined>");
		expect(contents).toContain("const reset = $(() => {");
		// Filled as it renders, so a consumer's `onMounted` finds it; emptied as it goes.
		expect(contents).toContain("useTask$(() => {\n    exposeRef(ref, { reset });");
		expect(contents).toContain("cleanup(() => exposeRef(ref, undefined));");
		expect(contents).toContain("function exposeRef(");
	});

	it("declares a key as a context id, and provides it", async () => {
		const contents = await emitSource(
			`import { provide, ref } from "@uxfront/unframework";
import type { InjectionKey, Ref } from "@uxfront/unframework";

export const CountKey: InjectionKey<Ref<number>> = Symbol("uf.count");

export default function Counter() {
  const count = ref(1);
  provide(CountKey, count);
  return <output>{count.value}</output>;
}`,
		);
		expect(contents).toContain(
			'export const CountKey = createContextId<Signal<number>>("uf.count");',
		);
		expect(contents).toContain("useContextProvider(CountKey, count);");
	});

	it("injects a key from its module's main component, undefined without a fallback", async () => {
		const contents = await emitSource(
			`import { inject, provide } from "@uxfront/unframework";
import type { InjectionKey } from "@uxfront/unframework";

export const LabelKey: InjectionKey<string> = Symbol("uf.label");

function Label() {
  const label = inject(LabelKey);
  return <span>{label ?? "none"}</span>;
}

export default function Labelled() {
  provide(LabelKey, "Name");
  return <Label />;
}`,
		);
		expect(contents).toContain('import { LabelKey } from "./Labelled";');
		// Qwik throws for an `undefined` default, and calls a function one with what is provided.
		expect(contents).toContain("const label = useContext(LabelKey, (provided?) => provided);");
	});
});

describe("qwik target: render callbacks", () => {
	it("declares a `<component is>` that reads a list's item in the list's callback", async () => {
		const contents = await emitSource(
			`export default function Blocks({ items }: { items: { id: string; tag: "h2" | "p"; text: string }[] }) {
  return (
    <div>
      {items.map((item) => (
        <section key={item.id}>
          <component is={item.tag} class="block">{item.text}</component>
        </section>
      ))}
    </div>
  );
}`,
		);
		expect(contents).toContain("({ items, ref }) => {\n  return (");
		expect(contents).toContain("{items.map((item) => {\n        const Tag = item.tag;");
	});

	it("declares a setup function a fill calls in the fill, so the fill renders at once", async () => {
		const contents = await emitSource(
			`import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Names() {
  const prefix = ref("Dr ");
  function format(name: string) {
    return prefix.value + name;
  }
  function ok(name: string) {
    return name.length > prefix.value.length;
  }
  return (
    <List>
      {{
        item: ({ item }) => (
          <b class={{ on: ok(item) }} style={{ color: format(item) }}>
            {format(item).toUpperCase()}
            {ok(item) ? <i>long</i> : null}
          </b>
        ),
        group: ({ items }) => (
          <ul>
            {items.map((each) => (
              <li key={each}>{format(each).toUpperCase()}</li>
            ))}
          </ul>
        ),
      }}
    </List>
  );
}

function List() {
  const slots = defineSlots<{
    item?(props: { item: string }): Element;
    group?(props: { items: string[] }): Element;
  }>();
  return (
    <div>
      {slots.item?.({ item: "Ada" })}
      {slots.group?.({ items: ["Ada"] })}
    </div>
  );
}`,
		);
		// A `$` scope captures no plain function (optimizer C02), and a QRL's call is a promise until
		// it loads: each fill declares what it calls, written in place, and nothing is awaited.
		expect(contents).not.toContain("$((name: string)");
		expect(contents).not.toContain("await");
		expect(contents).not.toContain("async");
		expect(contents).toContain(
			"item$={({ item }) => {\n          function ok(name: string) {\n            return name.length > prefix.value.length;\n          }\n          function format(",
		);
		expect(contents).toContain(
			"function format(name: string) {\n            return prefix.value + name;",
		);
		expect(contents).toContain(
			"<b class={{ on: Boolean(ok(item)) }} style={{ color: format(item) }}>",
		);
		expect(contents).toContain("{format(each).toUpperCase()}");
		expect(contents.match(/function format\(/g)).toHaveLength(2);
	});

	it("declares a `<component is>` in a list inside a fill in the list's callback", async () => {
		// A fill's own props cannot name the candidates: the analyser reports UF3044 for them.
		const contents = await emitSource(
			`import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export interface Cell {
  id: string;
  tag: "h2" | "p";
}

export default function Page({ cells }: { cells: Cell[] }) {
  return (
    <Row>
      {{ cell: () => <div>{cells.map((cell) => <section key={cell.id}><component is={cell.tag}>Cell</component></section>)}</div> }}
    </Row>
  );
}

function Row() {
  const slots = defineSlots<{ cell?(): Element }>();
  return <div>{slots.cell?.()}</div>;
}`,
		);
		expect(contents).toContain("{cells.map((cell) => {\n");
		expect(contents).toContain("const Tag = cell.tag;");
		expect(contents).not.toMatch(/=> \{\n {4}const Tag/);
	});

	it("selects an option without a value by its text", async () => {
		const contents = await emitSource(
			`import { ref } from "@uxfront/unframework";

export default function Pick() {
  const letter = ref("b");
  return <select v-model={letter.value}><option>a</option><option>b</option></select>;
}`,
		);
		expect(contents).toContain('<option selected={currentLetter === "a"}>a</option>');
		expect(contents).toContain('<option selected={currentLetter === "b"}>b</option>');
	});

	it("selects an option by the text its expressions render, as the DOM reads it", async () => {
		const contents = await emitSource(
			`import { ref } from "@uxfront/unframework";

export default function Pick({ sizes, label }: { sizes: number[]; label: string }) {
  const size = ref("2");
  return (
    <select v-model={size.value}>
      {sizes.map((n) => (
        <option key={n}>{n}</option>
      ))}
      <option> {label}! </option>
    </select>
  );
}`,
		);
		const read = String.raw`.replace(/[\t\n\f\r ]+/g, " ").replace(/^ | $/g, "")`;
		expect(contents).toContain(`currentSize === \`\${n ?? ""}\`${read}`);
		expect(contents).toContain(`currentSize === \` \${label ?? ""}! \`${read}`);
	});
});

describe("qwik target: fallthrough to a component root", () => {
	it("passes a consumer's class and style on to the root component", async () => {
		const contents = await emitSource(
			`export default function Primary({ text }: { text: string }) {
  return <Base text={text} class="primary" />;
}

function Base({ text }: { text: string }) {
  return <button type="button" class="base">{text}</button>;
}`,
			{ fallthrough: true },
		);
		// What else falls through passes on in the rest, the scope attributes included (ADR-0118).
		expect(contents).toContain(
			'<Base text={text} class={["primary", className]} style={style} {...attributes} />',
		);
		// Typed as the root component takes it, without what the root sets itself.
		expect(contents).toContain('Omit<PropsOf<typeof Base>, "text" | "class" | "style">');
	});
});

describe("qwik target: fills, listeners and the optimizer", () => {
	const board = `import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Board() {
  const chosen = ref("none");
  function choose(name: string) {
    chosen.value = name;
  }
  function label(name: string) {
    return name === chosen.value ? \`[\${name}]\` : name;
  }
  function tagOf(name: string): "b" | "i" {
    return name === chosen.value ? "b" : "i";
  }
  return (
    <Groups>
      {{
        group: ({ items }) => (
          <ul>
            {items.map((name) => (
              <li key={name}>
                <button type="button" onClick={() => choose(name)}>
                  Pick {label(name)}
                </button>
                <button type="button" onClick={() => label(name)}>
                  {name.split("").map((c) => label(c)).join(",")}
                </button>
              </li>
            ))}
            <li>
              <component is={tagOf("Ada")}>Ada</component>
            </li>
          </ul>
        ),
      }}
    </Groups>
  );
}

function Groups() {
  const slots = defineSlots<{ group?(props: { items: string[] }): Element }>();
  return <div>{slots.group?.({ items: ["Ada"] })}</div>;
}`;

	it("names a fill's copy apart from the QRL a listener in the fill calls", async () => {
		const contents = await emitSource(board);
		expect(contents).toContain("const label = $((name: string) => {");
		expect(contents).toContain("function labelInFill(name: string) {");
		expect(contents).toContain("Pick {labelInFill(name)}");
		expect(contents).toContain(".map((c) => labelInFill(c))");
		expect(contents).toContain("onClick$={$(() => label(name))}");
	});

	it("writes a listener in a list in a fill `$(…)`, and the optimizer accepts the fill", async () => {
		const contents = await emitSource(board);
		expect(contents).toContain("onClick$={$(() => choose(name))}");
		expect(contents).toContain('const Tag = tagOf("Ada");');
		expect(contents).not.toMatch(/=> \{\n {4}const Tag/);
		const file = { path: "/virtual/Board.tsx", contents };
		const result = (await toolchain.frameworkCompile([file], context)).get(file.path);
		expect(result).toEqual({ errors: [], warnings: [] });
	});

	const spelled = `import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Spelled() {
  const mark = ref("*");
  function format(c: string) {
    return mark.value + c;
  }
  return <Rows>{{ item: ({ item }) => <b>{item.split("").map((c) => format(c)).join(",")}</b> }}</Rows>;
}

function Rows() {
  const slots = defineSlots<{ item?(props: { item: string }): Element }>();
  return <ul><li>{slots.item?.({ item: "Ada" })}</li></ul>;
}`;

	it("declares no QRL for a function only a fill's callback calls", async () => {
		const contents = await emitSource(spelled);
		expect(contents).not.toContain("$((c: string)");
		expect(contents).toContain("function format(c: string) {");
		expect(contents).toContain(".map((c) => format(c))");
	});

	it(
		"emits fills that type-check and lint clean (L4, L5)",
		async () => {
			await expectCheckedClean([board, spelled]);
		},
		CHECKED,
	);
});

describe("qwik target: generic components", () => {
	// ADR-0068: a generic arrow in `component$`, which TypeScript makes a generic component, and
	// the interfaces beside it over the type parameters their members read.
	const pick = `import { computed, defineEmits, defineExpose, defineModel, defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export type PickEvents = "taken";

export interface PickProps<T extends { id: string }, U extends string = "x"> {
  items: T[];
  note?: U;
}

export default function Pick<T extends { id: string }, U extends string = "x">({ items, note }: PickProps<T, U>) {
  const emit = defineEmits<{ pick: [item: T] }>();
  const first = computed(() => (items[0] ? label(items[0]) : ""));
  const open = defineModel<boolean>("open");
  const slots = defineSlots<{ item?(props: { item: T }): Element }>();
  const empty: T[] = [];
  function label(item: T): string {
    return item.id;
  }
  function choose(item: T) {
    emit("pick", item);
  }
  defineExpose({ choose });
  return (
    <ul data-note={note} data-open={String(open.value)} data-first={first.value}>
      {(items.length ? items : empty).map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => choose(item)}>{label(item)}</button>
          {slots.item?.({ item })}
        </li>
      ))}
    </ul>
  );
}`;
	const multi = `import { defineModel, ref } from "@uxfront/unframework";

export default function Multi<T extends string>({ options }: { options: readonly T[] }) {
  const picked = ref<T[]>([]);
  const text = defineModel<T>("text", { required: true });
  const trimmed = defineModel<T>("trimmed", { required: true });
  return (
    <div>
      <input v-model_trim={trimmed.value} />
      <output>{picked.value.join(",")}</output>
      <select multiple v-model={picked.value}>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
      <input v-model={text.value} />
    </div>
  );
}`;
	const unread = `export default function Unread<T>(props: { items: T[] }) {
  return <p>none</p>;
}`;
	// Functions whose parameters' types name `T`, in each declared form: they move to module scope
	// with their own `T`, so a getter may call them, and each call infers it.
	const hoisted = `import { computed, ref } from "@uxfront/unframework";

export default function Hoisted<T>({ items }: { items: T[] }) {
  const last = ref("");
  function size(list: T[]): number {
    return list.length;
  }
  const show = (item: T) => String(item);
  const settle = async (item: T) => [item];
  async function keep(item: T): Promise<T[]> {
    return [item];
  }
  const total = computed(() => size(items) + 1);
  async function pick(item: T) {
    last.value = String((await settle(item)).length + (await keep(item)).length);
  }
  return (
    <ul data-total={total.value} data-last={last.value}>
      {items.map((item, index) => (
        <li key={index}>
          <button type="button" onClick={() => pick(item)}>{show(item)}</button>
        </li>
      ))}
    </ul>
  );
}`;
	// A forward chain of constraints (`A extends Box<B>, B extends Box<C>, C`): each interface and
	// hoisted function declares all three.
	const chain = `import { defineEmits } from "@uxfront/unframework";

interface Box<V> {
  value: V;
}

export interface ChainProps<A extends Box<B>, B extends Box<C>, C> {
  items: A[];
  extra?: B;
  last?: C;
}

export default function Chain<A extends Box<B>, B extends Box<C>, C>({ items }: ChainProps<A, B, C>) {
  const emit = defineEmits<{ pick: [item: A] }>();
  function label(item: A): string {
    return String(item.value);
  }
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>
          <button type="button" onClick={() => emit("pick", item)}>{label(item)}</button>
        </li>
      ))}
    </ul>
  );
}`;
	// The same chain in the other order: a single pass in declared order misses a parameter here,
	// as a reversed one does in `chain`.
	const reversedChain = chain
		.replaceAll("A extends Box<B>, B extends Box<C>, C", "C, B extends Box<C>, A extends Box<B>")
		.replaceAll("ChainProps<A, B, C>", "ChainProps<C, B, A>");
	// Functions kept in the generic arrow, which getters call: a `computed`'s, and a watcher's
	// sources, alone and in an array.
	const kept = `import { computed, ref, watch } from "@uxfront/unframework";

export default function Kept<T>({ items }: { items: T[] }) {
  const nothing: T[] = [];
  const last = ref("");
  function count() {
    return nothing.length;
  }
  function blank(): T[] {
    return [];
  }
  function wrap() {
    return blank().length;
  }
  function deep(): T[] {
    return [];
  }
  function shallow() {
    return deep().length;
  }
  function inner(): T[] {
    return [];
  }
  function outer() {
    return inner().length;
  }
  function guard(value: unknown): void {
    if (value === nothing) throw new Error("empty");
  }
  function check(value: unknown): asserts value is T[] {
    if (!Array.isArray(value)) throw new Error("not a list");
  }
  const total = computed(() => count() + blank().length + items.length);
  const deepest = computed(() => shallow());
  const checked = computed(() => {
    const value: unknown = items;
    guard(value);
    check(value);
    return value.length + inner().length;
  });
  watch(
    () => wrap() + items.length,
    (size) => {
      last.value = String(size);
    },
  );
  watch([() => count(), () => items.length], ([counted, length]) => {
    last.value = String(counted + length);
  });
  return (
    <p data-last={last.value} data-blank={blank().length} data-outer={outer()}>
      {total.value} {checked.value} {deepest.value}
    </p>
  );
}`;
	// Kept functions a getter calls and client code too: a listener, a `watchEffect`, an
	// `onMounted` and `defineExpose`. Client code calls their QRLs, so only `empty`, which the
	// template calls as well, keeps a plain declaration in the arrow.
	const shared = `import { computed, defineExpose, onMounted, ref, watchEffect } from "@uxfront/unframework";

export default function Shared<T>({ items }: { items: T[] }) {
  const picked = ref<T[]>([]);
  function blank(): T[] {
    return [];
  }
  function fresh(): T[] {
    return [];
  }
  function empty(): T[] {
    return [];
  }
  function none(): T[] {
    return [];
  }
  const total = computed(
    () => blank().length + fresh().length + empty().length + none().length + items.length,
  );
  function reset() {
    picked.value = blank();
  }
  watchEffect(() => {
    if (items.length === 0) picked.value = fresh();
  });
  onMounted(() => {
    picked.value = empty();
  });
  defineExpose({ none });
  return (
    <button type="button" onClick={reset} data-empty={empty().length}>
      {total.value} {picked.value.length}
    </button>
  );
}`;
	// A function whose `T` only its return type names, which reads nothing of the component.
	const first = `import { defineEmits } from "@uxfront/unframework";

export default function First<T>({ items }: { items: T[] }) {
  const emit = defineEmits<{ pick: [item: T] }>();
  function none(): T | undefined {
    return undefined;
  }
  function pick() {
    const found = none();
    if (found !== undefined) emit("pick", found);
  }
  return <button type="button" data-count={items.length} onClick={pick}>Pick</button>;
}`;
	// Types the module imports and re-exports keep their names: the interfaces take others.
	const named = `import { defineEmits, defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";
import type { ListEvents } from "./types";

export type { ListSlots } from "./types";

export default function List<T>({ items }: { items: T[] }) {
  const emit = defineEmits<{ pick: [item: T] }>();
  const slots = defineSlots<{ item?(props: { item: T }): Element }>();
  const seen: ListEvents = [];
  return (
    <ul data-seen={seen.length}>
      {items.map((item, index) => (
        <li key={index}>
          <button type="button" onClick={() => emit("pick", item)}>{slots.item?.({ item })}</button>
        </li>
      ))}
    </ul>
  );
}`;
	const types = 'export type ListEvents = string[];\nexport type ListSlots = "item";\n';

	it("writes a generic arrow, and its interfaces over the parameters they read", async () => {
		const contents = await emitSource(pick);
		expect(contents).toContain(
			"export interface PickEvents_1<T extends { id: string }> {\n  onPick$?: QRL<(item: T) => void>;\n}",
		);
		expect(contents).toContain("export interface PickModels {");
		expect(contents).toContain("export interface PickSlots<T extends { id: string }> {");
		expect(contents).toMatch(
			/export default component\$\(\n {2}<T extends \{ id: string \}, U extends string = "x">\(\{/,
		);
		// `PickEvents` is the source's own exported type (ADR-0068): the interface takes another name.
		expect(contents).toContain(
			"}: PickProps<T, U> &\n    PickEvents_1<T> &\n    PickModels &\n    PickSlots<T> & { ref?: Signal<object | undefined> }) => {",
		);
		// A constant `T` types stays in the arrow, where `T` is in scope; a function `T` types moves
		// to module scope with its own `T`, so the computed's `$` scope can call it.
		expect(contents).toMatch(/=> \{\n(?:.*\n)*? {4}const empty: T\[\] = \[\];/);
		expect(contents).toMatch(/^function label<T extends \{ id: string \}>\(item: T\): string \{$/m);
	});

	it("writes a control's value as the type of the generic state or model it binds", async () => {
		const contents = await emitSource(multi);
		expect(contents).toContain("picked.value = selectedValues(element) as T[]");
		expect(contents).toContain("setText(element.value as T)");
		// A modifier reads the control through `modelText`, whose value is cast the same way.
		expect(contents).toContain("setTrimmed(modelText.read(element, { trim: true }) as T)");
	});

	it("moves a function typed by `T` to module scope with its own `T`, in each declared form", async () => {
		const contents = await emitSource(hoisted);
		expect(contents).toMatch(/^function size<T>\(list: T\[\]\): number \{$/m);
		// An arrow's lone `<T>` takes a comma, or TSX reads it as a tag.
		expect(contents).toMatch(/^const show = <T,>\(item: T\) => String\(item\);$/m);
		expect(contents).toMatch(/^const settle = async <T,>\(item: T\) => \[item\];$/m);
		expect(contents).toMatch(/^async function keep<T>\(item: T\): Promise<T\[\]> \{$/m);
		expect(contents).toContain("useComputed$(() => size(items) + 1)");
	});

	it("closes a parameter's constraints over the parameters they name, in either order", async () => {
		// The closure runs to a fixed point.
		const reversed = await emitSource(reversedChain);
		expect(reversed).toContain(
			"export interface ChainEvents<C, B extends Box<C>, A extends Box<B>> {",
		);
		const contents = await emitSource(chain);
		expect(contents).toContain(
			"export interface ChainEvents<A extends Box<B>, B extends Box<C>, C> {",
		);
		expect(contents).toMatch(
			/^function label<A extends Box<B>, B extends Box<C>, C>\(item: A\): string \{$/m,
		);
	});

	it("names its interfaces apart from the types the module imports and re-exports", async () => {
		const contents = await emitSource(named);
		expect(contents).toContain("export interface ListEvents_1<T> {");
		expect(contents).toContain("export interface ListSlots_1<T> {");
		expect(contents).toContain('import type { ListEvents } from "./types";');
		expect(contents).toContain('export type { ListSlots } from "./types";');
	});

	it("declares a function kept in the generic arrow inside each getter that calls it", async () => {
		const contents = await emitSource(kept);
		// `blank` names a `T` no call could infer, `count` reads a constant typed by `T`, and `wrap`
		// calls `blank`: each stays in the arrow, and a getter's `$` scope can't capture a function.
		expect(contents).not.toMatch(/^(?:function|const) (?:blank|count|wrap)\b/m);
		expect(lines(contents)).toContain(
			lines(`const total = useComputed$(() => {
        function count() {
          return nothing.length;
        }
        function blank(): T[] {
          return [];
        }
        return count() + blank().length + items.length;
      });`),
		);
		// `wrap` declares the `blank` it calls in itself.
		expect(lines(contents)).toContain(
			lines(`function wrap() {
          function blank(): T[] {
            return [];
          }
          return blank().length;
        }`),
		);
		// A watcher's getter source, alone or among an array's, does the same.
		expect(lines(contents)).toContain(
			lines(`const sizeSource = useComputed$(() => {
        function wrap() {`),
		);
		expect(contents.match(/function count\(\) \{/g)).toHaveLength(2);
		// A statement call and an assertion stay calls, declared in the getter: an assertion's
		// narrowing needs its call by name (TS2776).
		expect(lines(contents)).toContain(
			lines(`guard(value);
        check(value);
        return value.length + inner().length;`),
		);
		expect(contents).toMatch(
			/useComputed\$\(\(\) => \{\n(?:.*\n)*? {6}function check\(value: unknown\): asserts value is T\[\] \{/,
		);
		// `outer`, which the template calls, calls `inner`: the arrow declares both, and the getter
		// that calls `inner` its own.
		expect(contents.match(/function inner\(\): T\[\] \{/g)).toHaveLength(2);
		// `deep`, which only `shallow` calls, which only a getter calls, is declared only there.
		expect(contents.match(/function deep\(\): T\[\] \{/g)).toHaveLength(1);
		// The template calls `blank` too, so the arrow declares it as well.
		expect(contents).toMatch(
			/=> \{\n {4}const nothing: T\[\] = \[\];\n(?:.*\n)*? {4}function blank\(\): T\[\] \{/,
		);
	});

	it("declares no plain function a getter and client code share, only its QRL", async () => {
		const contents = await emitSource(shared);
		// The getter declares all four. The listener and the exposed ref call QRLs; the tasks write
		// their calls in place, as they do for any function (./src/inline.ts).
		expect(contents).toContain("const blankQrl = $(");
		expect(contents).toContain("const noneQrl = $(");
		expect(lines(contents)).toContain(
			lines(`const total = useComputed$(() => {
        function blank(): T[] {`),
		);
		// Only `empty`, which the template calls, keeps a plain declaration in the arrow too.
		expect(contents.match(/^ {4}function (\w+)\(\): T\[\] \{$/gm)).toEqual([
			"    function empty(): T[] {",
		]);
	});

	it("keeps a function no call could infer `T` for in the arrow, where its callers check", async () => {
		// A call with no contextual type would infer `unknown` from a module-scope `none<T>()`.
		const contents = await emitSource(first);
		expect(contents).not.toMatch(/^function none/m);
		expect(contents).toContain("  const none = $((): T | undefined => {");
	});

	it(
		"emits generic components the optimizer, the checker and lint accept (L3, L4, L5)",
		async () => {
			const sources = [
				pick,
				multi,
				unread,
				hoisted,
				chain,
				reversedChain,
				named,
				first,
				kept,
				shared,
			];
			for (const source of sources) {
				const contents = await emitSource(source);
				const file = { path: "/virtual/Generic.tsx", contents };
				const result = (await toolchain.frameworkCompile([file], context)).get(file.path);
				expect(result).toEqual({ errors: [], warnings: [] });
			}
			await expectCheckedClean(sources, { "types.ts": types });
		},
		CHECKED,
	);
});

describe("qwik target: options read as the DOM reads them", () => {
	const pick = `import { ref } from "@uxfront/unframework";

export default function Pick({ hint, sizes }: { hint?: string; sizes: string[] }) {
  const picked = ref("");
  const many = ref<string[]>([]);
  const count = ref(1);
  return (
    <div>
      <select v-model={picked.value}>
        <option>{hint}</option>
        <option>&nbsp;sp&nbsp;</option>
        <option>{hint ? "Yes" : "No"}</option>
        <option>{hint ? hint : undefined}</option>
        <option>{\`\${count.value + 1}\`}</option>
        <option>{hint ?? "none"}</option>
      </select>
      <select multiple v-model={many.value}>
        {sizes.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </div>
  );
}`;

	it("renders a nullish expression as no text, and keeps a non-ASCII space", async () => {
		const contents = await emitSource(pick);
		const read = String.raw`.replace(/[\t\n\f\r ]+/g, " ").replace(/^ | $/g, "")`;
		expect(contents).toContain(`currentPicked === \`\${hint ?? ""}\`${read}`);
		// The DOM strips ASCII whitespace only.
		expect(contents).toContain('currentPicked === "\u00a0sp\u00a0"');
		// TypeScript rejects `?? ""` after what is never nullish (TS2869).
		expect(contents).toContain(`\`\${hint ? "Yes" : "No"}\`${read}`);
		expect(contents).toContain(`\`\${\`\${count.value + 1}\`}\`${read}`);
		// A conditional that may be nullish is in parentheses before `??`.
		expect(contents).toContain(`\`\${(hint ? hint : undefined) ?? ""}\`${read}`);
		expect(contents).toMatch(/currentMany\.includes\(\s*`\$\{n \?\? ""\}`/);
		// TypeScript reads `a ?? b` by `b`, which is never nullish here.
		expect(contents).toContain(`\`\${hint ?? "none"}\`${read}`);
	});

	it("renders an expression that is always nullish as no text, with no `??` (TS2871)", async () => {
		const contents = await emitSource(`import { ref } from "@uxfront/unframework";

export default function Pick({ hint }: { hint?: string }) {
  const picked = ref("");
  return (
    <select v-model={picked.value}>
      <option>A{hint ? null : undefined}</option>
      <option>{hint ?? null}</option>
    </select>
  );
}`);
		expect(contents).toContain("currentPicked === `A`.replace(");
		// TypeScript reads `hint ?? null` as always nullish, though `hint` may not be.
		expect(contents).toMatch(
			/currentPicked ===\s+`\$\{\[hint \?\? null\]\.join\(""\)\}`\.replace\(/,
		);
	});

	it(
		"emits options that type-check and lint clean (L4, L5)",
		async () => {
			await expectCheckedClean([pick]);
		},
		CHECKED,
	);
});

describe("qwik target: a `v-model` beside a listener of its event", () => {
	const fields = `import { ref } from "@uxfront/unframework";

export default function Fields() {
  const text = ref("");
  const on = ref(false);
  const size = ref("s");
  const count = ref(0);
  return (
    <div>
      <input aria-label="Name" onInput={() => count.value++} v-model={text.value} />
      <input type="checkbox" aria-label="On" v-model={on.value} onChange={() => count.value++} />
      <select aria-label="Size" v-model={size.value} onChange={() => count.value++}>
        <option value="s">S</option>
        <option value="m">M</option>
      </select>
      <p>{count.value}</p>
    </div>
  );
}`;

	it("runs the model's handler first, in the element's one prop of the event", async () => {
		const contents = await emitSource(fields);
		expect(contents.match(/onInput\$=/g)).toHaveLength(1);
		expect(contents.match(/onChange\$=/g)).toHaveLength(2);
		expect(lines(contents)).toContain(
			lines(`onInput$={(_, element) => {
          text.value = element.value;
          count.value++;
        }}`),
		);
		expect(lines(contents)).toContain(
			lines(`onChange$={(_, element) => {
          size.value = element.value;
          count.value++;
        }}`),
		);
	});

	it("takes the control under a name the source doesn't use", async () => {
		const contents = await emitSource(`import { ref } from "@uxfront/unframework";

export default function Field() {
  const element = ref("");
  return <input aria-label="Name" v-model={element.value} />;
}`);
		expect(contents).toContain("onInput$={(_, element_1) => (element.value = element_1.value)}");
	});

	it(
		"emits a model beside a listener that type-checks and lints clean (L4, L5)",
		async () => {
			await expectCheckedClean([fields]);
		},
		CHECKED,
	);
});

describe("qwik target: a `<component is>` with listeners", () => {
	const toggle = `import { ref } from "@uxfront/unframework";

export default function Toggle({ link }: { link: boolean }) {
  const count = ref(0);
  function bump() {
    count.value += 1;
  }
  return (
    <component is={link ? "a" : "button"} role="button" tabindex="0" onClick={bump} onKeydown={() => bump()}>
      Count {count.value}
    </component>
  );
}`;

	it("renders one tag per candidate, each with the listeners", async () => {
		const contents = await emitSource(toggle);
		expect(contents).toContain('const Tag = link ? "a" : "button";');
		expect(contents).toMatch(
			/Tag === "a" \? \(\s*<a role="button" tabIndex=\{0\} onClick\$=\{bump\}/,
		);
		expect(contents).toMatch(/\) : \(\s*<button role="button" tabIndex=\{0\} onClick\$=\{bump\}/);
		expect(contents.match(/onKeyDown\$=\{\(\) => bump\(\)\}/g)).toHaveLength(2);
		expect(contents).not.toContain("<Tag");
	});

	it("guards an untyped attribute only some tags take, which Qwik writes as a spread (ADR-0119)", async () => {
		const contents =
			await emitSource(`export default function Field({ x, f }: { x: boolean; f: string }) {
  return <component is={x ? "input" : "a"} form="f1" list={f} />;
}`);
		// Qwik's types declare neither on <input>, so each is an object spread, guarded key by key.
		expect(contents).toContain('{...{ form: Tag === "input" ? "f1" : undefined }}');
		expect(contents).toContain('{...{ list: Tag === "input" ? f : undefined }}');
	});

	it("plans a tag's listeners as an element's: named, called, capture, control and emitting ones", async () => {
		const plain = await emitSource(listening("button", "button"));
		const dynamic = await emitSource(
			listening('component is={link ? "a" : "button"}', "component"),
		);
		// From the body on: a plain root takes a consumer's ref of its element, which a
		// `<component is>` root does not (ADR-0118), so their props differ.
		const setup = (code: string) =>
			lines(code.slice(code.indexOf("=> {"), code.indexOf("return (")));
		expect(setup(dynamic)).toBe(`${setup(plain)}\nconst Tag = link ? "a" : "button";`);
		const button = plain
			.slice(plain.indexOf("<button"), plain.indexOf("</button>") + 9)
			.replace(" ref={ref}", "");
		expect(lines(dynamic)).toContain(lines(button));
		expect(lines(dynamic)).toContain(
			lines(button).replace("<button", "<a").replace("</button>", "</a>"),
		);
	});

	it(
		"emits a `<component is>` with listeners that compiles, type-checks and lints clean",
		async () => {
			const file = { path: "/virtual/Toggle.tsx", contents: await emitSource(toggle) };
			const compiled = (await toolchain.frameworkCompile([file], context)).get(file.path);
			expect(compiled).toEqual({ errors: [], warnings: [] });
			await expectCheckedClean([toggle]);
		},
		CHECKED,
	);
});

/** A source whose tag, an element or a `<component is>`, holds every kind of listener. */
function listening(open: string, close: string): string {
	return `import { defineEmits, ref } from "@uxfront/unframework";

export default function Toggle({ link }: { link: boolean }) {
  const emit = defineEmits<{ pressed: [key: string] }>();
  const count = ref(0);
  // Only a listener names it: its control moves to the listener.
  function save(event: MouseEvent) {
    event.preventDefault();
    count.value += 1;
  }
  // A listener names it and another calls it: it keeps its control.
  function mark(event: MouseEvent) {
    event.preventDefault();
    count.value += 5;
  }
  // Empty once its control is lifted: the call goes, and so does the function.
  function prevent(event: KeyboardEvent) {
    event.preventDefault();
  }
  function step(n: number) {
    count.value += n;
  }
  return (
    <${open} role="button" tabindex="0" onClick={save} onDblclick={mark} onContextmenu={(event) => mark(event)} onClickCapture={() => step(2)} onKeydown={(event) => { prevent(event); emit("pressed", event.key); }}>
      {link ? "on" : "off"} {count.value}
    </${close}>
  );
}`;
}

/** Code's lines without their indentation, and without blank ones. */
function lines(code: string): string {
	return code
		.split("\n")
		.map((line) => line.trim())
		.filter(Boolean)
		.join("\n");
}

/**
 * Emits every component of each source, as the compiler does, and runs L4 and L5 on the
 * output: neither the target nor oxfmt may report anything, and no checker message, for these
 * files or any other path, may remain.
 */
async function expectCheckedClean(
	sources: ReadonlyArray<string>,
	modules: Readonly<Record<string, string>> = {},
): Promise<void> {
	const paths: Array<string> = [];
	for (const source of sources) {
		const dir = mkdtempSync(join(scratch, "checked-"));
		// The `.ts` modules a source imports, beside its outputs as in an output tree (ADR-0070).
		for (const [name, code] of Object.entries(modules)) {
			writeFileSync(join(dir, name), code);
		}
		const module = lower(source);
		const reported: Array<unknown> = [];
		for (const component of module.components) {
			const emit: EmitContext = {
				module,
				options: undefined,
				report: (diagnostic) => void reported.push(diagnostic),
			};
			for (const file of target.emit(component, emit)) {
				const formatted = await formatOutput(file);
				expect(formatted.error).toBeUndefined();
				const path = join(dir, formatted.file.path);
				writeFileSync(path, formatted.file.contents);
				paths.push(path);
			}
		}
		expect(reported).toEqual([]);
	}
	const [types, lint] = await Promise.all([
		toolchain.typecheck(paths, context),
		toolchain.lint(paths, context),
	]);
	for (const results of [types, lint]) {
		for (const [path, messages] of results) {
			expect(messages, path).toEqual([]);
		}
		expect([...results.keys()].toSorted()).toEqual(paths.toSorted());
	}
}

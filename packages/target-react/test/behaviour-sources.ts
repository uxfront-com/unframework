// The components test/behaviour.browser.test.ts mounts, as `.uf.tsx` sources: the browser
// project compiles each through the analyser and this target (test/behaviour-modules.ts), so the
// tests run what the target emits, in Chromium, on the semantics contract (plan §4.5) where React's
// own model differs from Vue's: reads after writes across listeners and called functions, watch
// timing, previous values and cleanups, lifecycle hooks, listener options and DOM semantics,
// deferred reads of props and listeners, `nextTick`, and StrictMode.

/** The delay of `ModelTimer`'s timer, in milliseconds: longer than its test takes to render twice. */
export const MODEL_TIMER_DELAY = 60_000;

/** Component name → source. */
export const BEHAVIOUR_SOURCES: Readonly<Record<string, string>> = {
	// A directive (ADR-0099), whose hooks report each call on the document: \`useDirective\`'s ref
	// callback only records the element, and its layout effects run the hooks.
	Marked: `import { defineDirective, ref } from "@uxfront/unframework";

const vLog = defineDirective<number>({
  mounted(el, value) {
    document.dispatchEvent(new CustomEvent("uf-directive", { detail: "mounted " + String(value) }));
  },
  updated(el, value, oldValue) {
    document.dispatchEvent(new CustomEvent("uf-directive", { detail: "updated " + String(value) + " " + String(oldValue) }));
  },
  unmounted() {
    document.dispatchEvent(new CustomEvent("uf-directive", { detail: "unmounted" }));
  },
});

export default function Marked() {
  const shown = ref(true);
  const level = ref(0);
  const renders = ref(0);
  return (
    <section>
      {shown.value ? <p v-log={level.value}>Level {level.value}</p> : null}
      <p>Rendered {renders.value}</p>
      <button type="button" onClick={() => level.value++}>Raise</button>
      <button type="button" onClick={() => renders.value++}>Render</button>
      <button type="button" onClick={() => (shown.value = !shown.value)}>Toggle</button>
    </section>
  );
}
`,
	// A child that renders its \`row\` slot once per item, and adds and removes items alone.
	Rows: `import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Rows() {
  const slots = defineSlots<{ row?(): Element }>();
  const items = ref([1, 2]);
  return (
    <div>
      <ul>{items.value.map((item) => <li key={item}>{slots.row?.()}</li>)}</ul>
      <button type="button" onClick={() => (items.value = [...items.value, items.value.length + 1])}>Add</button>
      <button type="button" onClick={() => (items.value = items.value.slice(0, -1))}>Remove</button>
    </div>
  );
}
`,
	// One directive use whose element \`Rows\` renders once per row (ADR-0099): each gets its own
	// hooks, reported with its element.
	Repeat: `import { defineDirective, ref } from "@uxfront/unframework";

import Rows from "./Rows.uf.tsx";

const vRow = defineDirective<number>({
  mounted(el, value) {
    document.dispatchEvent(new CustomEvent("uf-rows", { detail: { call: "mounted " + String(value), el } }));
  },
  updated(el, value, oldValue) {
    document.dispatchEvent(new CustomEvent("uf-rows", { detail: { call: "updated " + String(value) + " " + String(oldValue), el } }));
  },
  unmounted(el) {
    document.dispatchEvent(new CustomEvent("uf-rows", { detail: { call: "unmounted", el } }));
  },
});

export default function Repeat() {
  const level = ref(0);
  return (
    <section>
      <Rows>{{ row: () => <span v-row={level.value}>Row</span> }}</Rows>
      <button type="button" onClick={() => level.value++}>Raise</button>
    </section>
  );
}
`,
	// Listeners beside a \`v-model\` (ADR-0054): each runs after the model's write, and reads it.
	ModelReads: `import { defineEmits, ref } from "@uxfront/unframework";

export default function ModelReads() {
  const emit = defineEmits<{ seen: [value: string] }>();
  const size = ref("m");
  const agreed = ref(false);
  const name = ref("");
  const notify = ref(false);
  const plan = ref("a");
  return (
    <form>
      <select aria-label="Size" v-model={size.value} onChange={() => emit("seen", "select:" + size.value)}>
        <option value="s">S</option>
        <option value="m">M</option>
      </select>
      <input type="checkbox" aria-label="Agree" v-model={agreed.value} onChange={() => emit("seen", "box:" + String(agreed.value))} />
      <input aria-label="Name" v-model={name.value} onInput={() => emit("seen", "name:" + name.value)} />
      <input type="checkbox" aria-label="Notify" v-model={notify.value} onInput={() => emit("seen", "boxin:" + String(notify.value))} />
      <input type="radio" name="plan" value="a" aria-label="A" v-model={plan.value} />
      <input type="radio" name="plan" value="b" aria-label="B" v-model={plan.value} onInput={() => emit("seen", "radio:" + plan.value)} />
    </form>
  );
}
`,
	// Checked controls beside listeners that write state: one on \`input\`, where a render keeps what
	// was clicked, and one on \`change\` that sets the model back, which unchecks the box, as on Vue.
	DirtyForm: `import { ref } from "@uxfront/unframework";

export default function DirtyForm() {
  const agreed = ref(false);
  const plan = ref("a");
  const solo = ref(false);
  const dirty = ref(0);
  const touched = ref(0);
  const veto = ref(false);
  return (
    <div>
      <form onInput={() => dirty.value++}>
        <input type="checkbox" aria-label="Agree" v-model={agreed.value} />
        <input type="radio" name="plan" value="a" aria-label="A" v-model={plan.value} />
        <input type="radio" name="plan" value="b" aria-label="B" v-model={plan.value} />
      </form>
      <input type="checkbox" aria-label="Solo" v-model={solo.value} onInput={() => touched.value++} />
      <input type="checkbox" aria-label="Veto" v-model={veto.value} onChange={() => (veto.value = false)} />
      <output>{String(agreed.value) + "|" + plan.value + "|" + String(solo.value) + "|" + dirty.value + "|" + touched.value + "|" + String(veto.value)}</output>
    </div>
  );
}
`,
	// A bound model whose parent holds its value (ADR-0054): every write starts from that value.
	HeldStepper: `import { defineModel } from "@uxfront/unframework";

export default function HeldStepper() {
  const value = defineModel<number>("value", { default: 0 });
  return (
    <button type="button" onClick={() => (value.value -= 1)}>
      Fewer
    </button>
  );
}
`,
	Phases: `import { defineEmits, ref } from "@uxfront/unframework";

export default function Phases() {
  const emit = defineEmits<{ logged: [entries: string[]]; total: [value: number] }>();
  const trail = ref<string[]>([]);
  const count = ref(0);

  function addTen() {
    count.value += 10;
  }

  function logCapture() {
    trail.value = [...trail.value, "capture"];
  }

  function logBubble() {
    trail.value = [...trail.value, "bubble"];
    emit("logged", trail.value);
  }

  function addTwice() {
    count.value++;
    addTen();
    count.value++;
    emit("total", count.value);
  }

  return (
    <div role="presentation" onClickCapture={logCapture}>
      <button type="button" onClick={logBubble}>Log</button>
      <button type="button" onClick={addTwice}>Add</button>
      <output>{count.value}</output>
    </div>
  );
}
`,

	Watcher: `import { defineEmits, ref, watch } from "@uxfront/unframework";

export default function Watcher() {
  const emit = defineEmits<{ ran: [value: number, previous: number]; cleaned: [value: number] }>();
  const count = ref(0);

  watch(count, (value, previous, onCleanup) => {
    emit("ran", value, previous);
    onCleanup(() => {
      emit("cleaned", value);
    });
  });

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          count.value += 1;
          count.value += 1;
        }}
      >
        Twice
      </button>
      <button
        type="button"
        onClick={() => {
          count.value += 1;
          count.value -= 1;
        }}
      >
        Back
      </button>
      <output>{count.value}</output>
    </div>
  );
}
`,

	Ticker: `import { defineEmits, onMounted, onUnmounted, useTemplateRef } from "@uxfront/unframework";

export default function Ticker() {
  const emit = defineEmits<{ mounted: [connected: boolean]; tick: [count: number]; unmounted: [] }>();
  const box = useTemplateRef<HTMLParagraphElement>();
  let timer: ReturnType<typeof setInterval> | undefined;
  let ticks = 0;

  onMounted(() => {
    emit("mounted", box.value?.isConnected ?? false);
    timer = setInterval(() => {
      ticks += 1;
      emit("tick", ticks);
    }, 20);
  });

  onUnmounted(() => {
    clearInterval(timer);
    emit("unmounted");
  });

  return <p ref={box}>Ticking</p>;
}
`,

	Options: `import { ref } from "@uxfront/unframework";

export default function Options() {
  const log = ref<string[]>([]);
  const items = ["a", "b"];

  function record(line: string) {
    log.value = [...log.value, line];
  }

  function claim(item: string, event: MouseEvent) {
    event.stopPropagation();
    record(item);
  }

  return (
    <section aria-label="Options">
      <div role="presentation" onClick={() => record("outer")}>
        {items.map((item) => (
          <button key={item} type="button" onClickOnce={(event) => claim(item, event)}>
            {item}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Wheel" onWheelPassive={(event) => record(event.deltaY > 0 ? "down" : "up")}>
        Wheel
      </div>
      <p>{log.value.join(" ")}</p>
    </section>
  );
}
`,

	Fields: `import { ref } from "@uxfront/unframework";

export default function Fields() {
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  return (
    <form aria-label="Fields">
      <div role="presentation" onFocus={() => record("group focus")}>
        <input
          name="name"
          aria-label="Name"
          onChange={(event) => record("change " + (event.currentTarget as HTMLInputElement).value)}
        />
      </div>
      <input name="other" aria-label="Other" />
      <p>{log.value.join(" | ")}</p>
    </form>
  );
}
`,

	Notes: `import { defineEmits, onMounted, ref, useTemplateRef } from "@uxfront/unframework";

export default function Notes() {
  const emit = defineEmits<{ mounted: [connected: boolean]; picked: [] }>();
  const note = ref("Buy milk");
  const draft = ref("Call Bo");
  const field = useTemplateRef<HTMLTextAreaElement>();

  onMounted(() => emit("mounted", field.value?.isConnected ?? false));

  return (
    <form aria-label="Notes">
      <textarea aria-label="Note" v-model={note.value} onSelect={() => emit("picked")} />
      <textarea aria-label="Draft" ref={field} v-model={draft.value} />
    </form>
  );
}
`,

	Deferred: `import { defineEmits } from "@uxfront/unframework";

export interface DeferredProps {
  label: string;
}

export default function Deferred({ label }: DeferredProps) {
  const emit = defineEmits<{ done: [label: string] }>();
  let release: (() => void) | undefined;

  async function start() {
    await new Promise<void>((resolve) => {
      release = resolve;
    });
    emit("done", label);
  }

  function finish() {
    release?.();
  }

  return (
    <div>
      <button type="button" onClick={start}>Start</button>
      <button type="button" onClick={finish}>Finish</button>
    </div>
  );
}
`,

	ModelListener: `import { defineModel } from "@uxfront/unframework";

export default function ModelListener() {
  const on = defineModel<boolean>("on", { default: false });

  return <input type="checkbox" aria-label="On" onChange={() => { on.value = !on.value; }} />;
}
`,

	// A lazy field with a `change` listener of its own, whose ref callback is declared once.
	LazyModel: `import { defineEmits, defineModel } from "@uxfront/unframework";

export default function LazyModel() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const city = defineModel<string>("city", { default: "" });

  return <input aria-label="City" v-model_lazy={city.value} onChange={() => emit("heard", \`city \${city.value}\`)} />;
}
`,

	// Lazy fields whose own `change` listener writes the model back: the fields show the model.
	LazyWriteBack: `import { ref } from "@uxfront/unframework";

export default function LazyWriteBack() {
  const code = ref("");
  const tag = ref("");
  const tags = ref<string[]>([]);
  const seats = ref(1);

  return (
    <div>
      <input
        aria-label="Code"
        v-model_lazy={code.value}
        onChange={() => { code.value = code.value.toUpperCase(); }}
        onKeydown={(event: KeyboardEvent) => {
          if (event.key === "Escape") (event.currentTarget as HTMLInputElement).blur();
        }}
      />
      <input
        aria-label="Tag"
        v-model_lazy={tag.value}
        onChange={() => {
          tags.value = [...tags.value, tag.value];
          tag.value = "";
        }}
      />
      <input
        type="number"
        aria-label="Seats"
        v-model_lazy={seats.value}
        onChange={() => { seats.value = Math.min(seats.value, 9); }}
      />
      <output>{code.value}|{tag.value}|{tags.value.join("+")}|{seats.value + 1}</output>
    </div>
  );
}
`,

	// A lazy field with only a capture listener, which runs before the write as on Vue, and one whose
	// other listener writes the model while the person types.
	LazyOther: `import { ref } from "@uxfront/unframework";

export default function LazyOther() {
  const city = ref("");
  const code = ref("");
  const log = ref<string[]>([]);

  return (
    <div>
      <input
        aria-label="City"
        v-model_lazy={city.value}
        onChangeCapture={() => { log.value = [...log.value, \`capture [\${city.value}]\`]; }}
      />
      <input
        aria-label="Code"
        v-model_lazy={code.value}
        onChange={() => { log.value = [...log.value, \`code \${code.value}\`]; }}
        onKeydown={(event: KeyboardEvent) => {
          if (event.key === "Escape") code.value = "none";
        }}
      />
      <output>{city.value}|{code.value}|{log.value.join("+")}</output>
    </div>
  );
}
`,

	// Bound fields that are their component's root, which a consumer's listeners fall through to.
	LazyRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function LazyRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const text = ref("");

  return (
    <input
      v-model_lazy={text.value}
      onBlur={() => emit("heard", \`blur \${text.value}\`)}
      onChange={() => emit("heard", \`own \${text.value}\`)}
    />
  );
}
`,

	TextRoot: `import { defineEmits, defineModel } from "@uxfront/unframework";

export default function TextRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const text = defineModel<string>("text", { default: "" });

  return <input v-model={text.value} onInput={() => emit("heard", \`own \${text.value}\`)} />;
}
`,

	NumberRoot: `import { defineEmits, defineModel } from "@uxfront/unframework";

export default function NumberRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const text = defineModel<number>("text", { default: 1 });

  function own(event: InputEvent) {
    emit("heard", \`own \${text.value + 1} \${event.type}\`);
  }

  return <input type="number" v-model={text.value} onInput={own} />;
}
`,

	TrimRoot: `import { defineModel } from "@uxfront/unframework";

export default function TrimRoot() {
  const text = defineModel<string>("text", { default: "" });

  return <input v-model_trim={text.value} />;
}
`,

	// A root that cuts its own model back, under a parent that may apply it late or never.
	CutRoot: `import { defineModel } from "@uxfront/unframework";

export default function CutRoot() {
  const text = defineModel<string>("text", { default: "" });

  return <input v-model_trim={text.value} onInput={() => { text.value = text.value.slice(0, 2); }} />;
}
`,

	// Elements that listen around a field whose model they read, then write back (ADR-0155).
	LazyAround: `import { ref } from "@uxfront/unframework";

export default function LazyAround() {
  const code = ref("");
  const log = ref<string[]>([]);

  return (
    <div onChange={() => { log.value = [...log.value, code.value]; code.value = ""; }}>
      <input aria-label="Code" v-model_lazy={code.value} />
      <output>{log.value.join()}|{code.value}</output>
    </div>
  );
}
`,

	SelectAround: `import { defineEmits, ref } from "@uxfront/unframework";

export default function SelectAround() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const size = ref("a");
  const agreed = ref(false);

  return (
    <form onChange={(event) => emit("heard", \`outer \${size.value} \${event.type}\`)}>
      <div onChange={() => emit("heard", \`inner \${size.value}\`)} onChangeOnce={() => emit("heard", "once")}>
        <select aria-label="Size" v-model={size.value} onChange={() => emit("heard", \`own \${size.value}\`)}>
          <option value="a">A</option>
          <option value="b">B</option>
        </select>
        <input type="checkbox" aria-label="Agree" v-model={agreed.value} />
      </div>
      <select aria-label="Held" onChange={(event) => event.stopPropagation()}>
        <option value="a">A</option>
        <option value="b">B</option>
      </select>
    </form>
  );
}
`,

	// A listener that reads its row, which is written in place, and a select rendered elsewhere.
	SelectRows: `import { defineEmits, Teleport } from "@uxfront/unframework";

export default function SelectRows() {
  const emit = defineEmits<{ heard: [line: string] }>();

  return (
    <section>
      {["x", "y"].map((row) => (
        <p key={row} onChange={() => emit("heard", row)}>
          <select aria-label={"Size " + row}><option value="a">A</option><option value="b">B</option></select>
          <input type="checkbox" aria-label={"Agree " + row} />
        </p>
      ))}
      <div onChange={() => emit("heard", "around the portal")}>
        <Teleport to="body">
          <select aria-label="Away"><option value="a">A</option><option value="b">B</option></select>
        </Teleport>
      </div>
    </section>
  );
}
`,

	SizeField: `import { defineModel } from "@uxfront/unframework";

export default function SizeField() {
  const size = defineModel<string>("size", { default: "a" });

  return <p><select aria-label="Size" v-model={size.value}><option value="a">A</option><option value="b">B</option></select></p>;
}
`,

	CodeField: `import { defineModel } from "@uxfront/unframework";

export default function CodeField() {
  const code = defineModel<string>("code", { default: "" });

  return <p><input aria-label="Code" v-model_lazy={code.value} /></p>;
}
`,

	NoteField: `import { defineModel } from "@uxfront/unframework";

export default function NoteField() {
  const note = defineModel<string>("note", { default: "" });

  return <p><input aria-label="Note" v-model={note.value} /></p>;
}
`,

	ChildrenAround: `import { defineEmits, ref } from "@uxfront/unframework";
import CodeField from "./CodeField.uf.tsx";
import NoteField from "./NoteField.uf.tsx";
import SizeField from "./SizeField.uf.tsx";

export default function ChildrenAround() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const size = ref("a");
  const code = ref("");
  const note = ref("");

  return (
    <section>
      <form onChange={() => { emit("heard", size.value); size.value = "a"; }}><SizeField v-model:size={size.value} /></form>
      <form onChange={() => { emit("heard", code.value); code.value = ""; }}><CodeField v-model:code={code.value} /></form>
      <NoteField v-model:note={note.value} onInput={() => { emit("heard", note.value); note.value = ""; }} />
    </section>
  );
}
`,

	// A root that listens to `change`, whose consumer may pass `onChange` too.
	ChangeRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function ChangeRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const size = ref("a");

  return (
    <form onChange={() => emit("heard", \`own \${size.value}\`)}>
      <select aria-label="Size" v-model={size.value}><option value="a">A</option><option value="b">B</option></select>
      <input type="checkbox" aria-label="Agree" />
    </form>
  );
}
`,

	// A lazy field that a watcher corrects once Enter commits it.
	LazyWatch: `import { ref, watch } from "@uxfront/unframework";

export default function LazyWatch() {
  const code = ref("");
  watch(code, () => { code.value = code.value.slice(0, 2); });
  return <input aria-label="Code" v-model_lazy={code.value} />;
}
`,

	// Modified fields a listener around them corrects: to the model's old value, to another, or not.
	TrimAround: `import { ref } from "@uxfront/unframework";

export default function TrimAround() {
  const tag = ref("");
  const seats = ref<number | string>("");

  return (
    <div onInput={() => { if (tag.value === "none") tag.value = ""; if (Number(seats.value) > 9) seats.value = 9; }}>
      <input aria-label="Tag" v-model_trim={tag.value} />
      <input aria-label="Seats" v-model_number={seats.value} />
      <output>{tag.value}|{seats.value}</output>
    </div>
  );
}
`,

	ModelAwait: `import { defineModel } from "@uxfront/unframework";

export default function ModelAwait() {
  const on = defineModel<boolean>("on", { default: false });
  let release: ((value: boolean) => void) | undefined;

  async function start() {
    on.value = await new Promise<boolean>((resolve) => {
      release = resolve;
    });
  }

  function finish() {
    release?.(true);
  }

  return (
    <div>
      <button type="button" onClick={start}>Start</button>
      <button type="button" onClick={finish}>Finish</button>
    </div>
  );
}
`,

	ModelTimer: `import { defineModel, onMounted } from "@uxfront/unframework";

export default function ModelTimer() {
  const on = defineModel<boolean>("on", { default: false });

  onMounted(() => {
    setTimeout(() => {
      on.value = !on.value;
    }, ${MODEL_TIMER_DELAY});
  });

  return <p>{on.value ? "on" : "off"}</p>;
}
`,

	Ticked: `import { defineEmits, nextTick, ref, useTemplateRef, watch } from "@uxfront/unframework";

export default function Ticked() {
  const emit = defineEmits<{ watched: [value: number]; read: [text: string] }>();
  const count = ref(0);
  const out = useTemplateRef<HTMLOutputElement>();

  watch(count, (value) => {
    emit("watched", value);
  });

  async function bump() {
    count.value += 1;
    await nextTick();
    emit("read", out.value?.textContent ?? "");
  }

  return (
    <div>
      <button type="button" onClick={bump}>Bump</button>
      <output ref={out}>{count.value}</output>
    </div>
  );
}
`,

	Channel: `import { defineEmits, ref, watch } from "@uxfront/unframework";

export default function Channel() {
  const emit = defineEmits<{ join: [name: string]; leave: [name: string] }>();
  const channel = ref("general");

  watch(
    () => channel.value,
    (name, previous, onCleanup) => {
      emit("join", name);
      onCleanup(() => {
        emit("leave", name);
      });
    },
    { immediate: true },
  );

  return (
    <button type="button" onClick={() => (channel.value = "random")}>
      {channel.value}
    </button>
  );
}
`,

	Branches: `import { ref } from "@uxfront/unframework";

export default function Branches() {
  const editing = ref(false);

  function toggle() {
    editing.value = !editing.value;
  }

  return (
    <section aria-label="Branches">
      {editing.value ? (
        <button type="button" onClick={toggle}>Save</button>
      ) : (
        <button type="button" onClick={toggle}>Edit</button>
      )}
    </section>
  );
}
`,
	Ready: `import { defineEmits, nextTick, onMounted, ref, useTemplateRef, watch } from "@uxfront/unframework";

export default function Ready() {
  const emit = defineEmits<{ shown: [text: string]; measured: [text: string] }>();
  const label = ref("Loading");
  const count = ref(0);
  const doubled = ref(0);
  const out = useTemplateRef<HTMLOutputElement>();
  const twice = useTemplateRef<HTMLParagraphElement>();

  watch(count, (value) => {
    doubled.value = value * 2;
  });

  onMounted(async () => {
    label.value = "Ready";
    await nextTick();
    emit("shown", out.value?.textContent ?? "");
  });

  async function bump() {
    count.value += 1;
    await nextTick();
    emit("measured", twice.value?.textContent ?? "");
  }

  return (
    <div>
      <output ref={out}>{label.value}</output>
      <button type="button" onClick={bump}>Bump</button>
      <p ref={twice}>{doubled.value}</p>
    </div>
  );
}
`,
	Pair: `import { defineEmits, ref } from "@uxfront/unframework";

export default function Pair() {
  const emit = defineEmits<{ first: [value: string] }>();
  const name = ref("");
  const rows = ["a"];

  function rename(row: string, event: Event) {
    name.value = row + " " + (event.currentTarget as HTMLInputElement).value;
  }

  function announce(row: string, event: Event) {
    emit("first", row + " " + (event.currentTarget as HTMLInputElement).value);
  }

  return (
    <form aria-label="Pair">
      <input
        name="name"
        aria-label="Name"
        onChange={(event) => (name.value = (event.currentTarget as HTMLInputElement).value)}
        onChangeOnce={(event) => emit("first", (event.currentTarget as HTMLInputElement).value)}
      />
      {rows.map((row) => (
        <input
          key={row}
          aria-label={"Row " + row}
          onChange={(event) => rename(row, event)}
          onChangeOnce={(event) => announce(row, event)}
        />
      ))}
      <p>{name.value}</p>
    </form>
  );
}
`,

	Choices: `import { ref } from "@uxfront/unframework";

export default function Choices() {
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  function hold(event: MouseEvent) {
    event.preventDefault();
  }

  return (
    <div
      role="group"
      aria-label="Fields"
      onFocusin={() => record("group focusin")}
      onFocusout={() => record("group focusout")}
    >
      <input name="name" aria-label="Name" onFocus={() => record("input focus")} onBlur={() => record("input blur")} />
      <input
        type="checkbox"
        aria-label="News"
        onClick={() => record("click")}
        onInput={() => record("input")}
        onChange={() => record("change")}
      />
      <input type="checkbox" aria-label="Held" onClick={hold} onChange={() => record("held change")} />
      <p>{log.value.join(", ")}</p>
    </div>
  );
}
`,
	Modes: `import { ref } from "@uxfront/unframework";

export default function Modes() {
  const mode = ref("a");
  const flag = ref(true);

  function toB() {
    mode.value = "b";
  }

  function toC() {
    flag.value = false;
  }

  function toA() {
    mode.value = "a";
    flag.value = true;
  }

  return (
    <section aria-label="Modes">
      {mode.value === "a" ? (
        <button type="button" onClick={toB}>A</button>
      ) : (
        <>{flag.value ? <button type="button" onClick={toC}>B</button> : <button type="button" onClick={toA}>C</button>}</>
      )}
    </section>
  );
}
`,
	Shortcuts: `import { defineEmits, onMounted, onUnmounted, ref, watch } from "@uxfront/unframework";

export default function Shortcuts() {
  const emit = defineEmits<{ shortcut: [key: string, count: number] }>();
  const enabled = ref(false);
  const count = ref(0);

  function onKey(event: KeyboardEvent) {
    if (enabled.value) {
      count.value += 1;
      emit("shortcut", event.key, count.value);
    }
  }

  function onEscape(event: KeyboardEvent) {
    if (event.key === "Escape") enabled.value = false;
  }

  watch(
    enabled,
    (on) => {
      if (on) document.addEventListener("keydown", onKey);
      else document.removeEventListener("keydown", onKey);
    },
    { flush: "post" },
  );

  onMounted(() => {
    document.addEventListener("keyup", onEscape);
  });

  onUnmounted(() => {
    document.removeEventListener("keyup", onEscape);
    document.removeEventListener("keydown", onKey);
  });

  return (
    <div>
      <button type="button" onClick={() => (enabled.value = !enabled.value)}>Toggle</button>
      <p>Used: {count.value}</p>
    </div>
  );
}
`,
	Measured: `import { defineEmits, ref, useTemplateRef, watch } from "@uxfront/unframework";

export default function Measured() {
  const emit = defineEmits<{ rendered: [count: number] }>();
  const query = ref("");
  const results = ref<string[]>([]);
  const list = useTemplateRef<HTMLUListElement>();

  watch(
    query,
    () => {
      emit("rendered", list.value?.childElementCount ?? -1);
    },
    { flush: "post" },
  );

  watch(query, (value) => {
    results.value = value === "" ? [] : [value, \`\${value} docs\`];
  });

  return (
    <section aria-label="Measured">
      <button type="button" onClick={() => (query.value = "vue")}>Search</button>
      <ul ref={list} aria-label="Results">
        {results.value.map((result) => (
          <li key={result}>{result}</li>
        ))}
      </ul>
    </section>
  );
}
`,
	AsyncPair: `import { defineEmits } from "@uxfront/unframework";

export default function AsyncPair() {
  const emit = defineEmits<{ log: [entry: string] }>();

  function record(entry: string) {
    emit("log", entry);
  }

  return (
    <div>
      <button
        type="button"
        onClick={async () => {
          record("save start");
          await new Promise((resolve) => setTimeout(resolve, 10));
          record("save done");
        }}
        onClickOnce={() => record("first click")}
      >
        Save
      </button>
      <input
        aria-label="Name"
        onChange={async () => {
          record("change start");
          await new Promise((resolve) => setTimeout(resolve, 10));
          record("change done");
        }}
        onChangeOnce={() => record("change second")}
      />
      <a
        href="#moved"
        onClickOnce={async () => {
          record("first");
          await new Promise((resolve) => setTimeout(resolve, 10));
          record("first done");
        }}
        onClick={(event) => {
          event.preventDefault();
          record("held");
        }}
      >
        Move
      </a>
    </div>
  );
}
`,
	Guards: `import { defineEmits, ref } from "@uxfront/unframework";

export default function Guards() {
  const emit = defineEmits<{ log: [entry: string] }>();
  const tags = ref<string[]>([]);
  const label = ref("");

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (tags.value.length === 0) return;
          emit("log", \`saved \${tags.value.length}\`);
        }}
        onClickOnce={() => emit("log", "first save")}
      >
        Save
      </button>
      <button type="button" onClick={() => (tags.value = [...tags.value, "tag"])}>Tag</button>
      <input
        aria-label="Name"
        onChange={(event) => {
          const value = (event.target as HTMLInputElement).value;
          if (value === "" || value === label.value) return;
          label.value = value;
          emit("log", \`named \${value}\`);
        }}
        onChangeOnce={(e) => emit("log", \`first name \${(e.target as HTMLInputElement).value}\`)}
      />
    </div>
  );
}
`,
	Narrowed: `import { defineEmits } from "@uxfront/unframework";

export interface User {
  name: string;
}

export interface NarrowedProps {
  owner?: User;
  value: string | number;
}

export default function Narrowed({ owner, value }: NarrowedProps) {
  const emit = defineEmits<{ picked: [name: string] }>();

  function pick(who: User) {
    emit("picked", who.name);
  }

  function use(text: string) {
    emit("picked", text);
  }

  return (
    <div>
      {owner && <input aria-label="Owner" onChange={() => pick(owner)} />}
      {owner ? <button type="button" onClick={() => pick(owner)}>Pick</button> : <p>No owner</p>}
      {typeof value === "string" && <input aria-label="Value" onChange={() => use(value)} />}
      <button type="button" onClick={() => setTimeout(() => emit("picked", owner?.name ?? "none"), 1)}>
        Later
      </button>
    </div>
  );
}
`,
	NestKeys: `import { ref } from "@uxfront/unframework";

export default function NestKeys() {
  const mode = ref("a");
  const ready = ref(true);
  const more = ref(false);

  return (
    <div>
      {mode.value === "a" ? (
        <>{ready.value && <button type="button" onClick={() => (mode.value = "b")}>A</button>}</>
      ) : (
        <>{ready.value && <button type="button" onClick={() => (mode.value = "a")}>B</button>}</>
      )}
      {mode.value === "a" ? (
        <>
          <span>One</span>
          {ready.value && <button type="button" onClick={() => (more.value = !more.value)}>C</button>}
          {more.value && <button type="button" onClick={() => (mode.value = "b")}>D</button>}
        </>
      ) : (
        <>
          <span>Two</span>
          {ready.value && <button type="button" onClick={() => (mode.value = "a")}>E</button>}
        </>
      )}
    </div>
  );
}
`,
	Switches: `import { ref } from "@uxfront/unframework";

export default function Switches() {
  const byPassword = ref(true);
  const mode = ref("a");
  const ready = ref(true);
  const flipped = ref(false);
  const rows = ref(["x"]);

  return (
    <section aria-label="Switches">
      <button type="button" onClick={() => (byPassword.value = !byPassword.value)}>Switch</button>
      <div>
        {byPassword.value ? (
          <input type="password" aria-label="Password" />
        ) : (
          <>
            <input type="text" aria-label="Email" />
            <small>We send you a link.</small>
          </>
        )}
      </div>
      <div>
        <h2>Modes</h2>
        {mode.value === "a" ? (
          <>
            <button type="button" onClick={() => (mode.value = "b")}>A</button>
            <p>One</p>
          </>
        ) : (
          <>
            {ready.value && <button type="button" onClick={() => (mode.value = "a")}>B</button>}
            <span>Two</span>
          </>
        )}
      </div>
      <div>
        {flipped.value ? <input type="text" aria-label="Left" /> : <input type="password" aria-label="Left secret" />}
        {flipped.value ? <input type="text" aria-label="Right" /> : <input type="password" aria-label="Right secret" />}
        {flipped.value ? (
          rows.value.map((row) => <input key={row} type="text" aria-label="Open row" />)
        ) : (
          rows.value.map((row) => <input key={row} type="password" aria-label="Secret row" />)
        )}
        <button type="button" onClick={() => (flipped.value = !flipped.value)}>Flip</button>
      </div>
    </section>
  );
}
`,
	Checked: `import { defineEmits, nextTick, ref, useTemplateRef, watch, watchEffect } from "@uxfront/unframework";

export default function Checked() {
  const emit = defineEmits<{ saved: [value: string]; summary: [text: string]; focused: [label: string] }>();
  const email = ref("ada@example.com");
  const checking = ref(false);
  const valid = ref(true);
  const field = useTemplateRef<HTMLInputElement>();

  async function validate(value: string): Promise<boolean> {
    return value.includes("@");
  }

  watch(email, async (value) => {
    checking.value = true;
    const ok = await validate(value);
    checking.value = false;
    valid.value = ok;
  });

  watch(
    email,
    (value) => {
      emit("saved", value);
    },
    { flush: "post" },
  );

  watchEffect(() => {
    emit("summary", \`\${email.value} is \${valid.value ? "valid" : "invalid"}\`);
  });

  async function suggest() {
    email.value = "ada@lovelace.dev";
    await nextTick();
    field.value?.focus();
    emit("focused", document.activeElement?.getAttribute("aria-label") ?? "");
  }

  return (
    <div>
      <input ref={field} aria-label="Email" />
      <output>{email.value}</output>
      <p>{checking.value ? "Checking" : valid.value ? "Valid" : "Invalid"}</p>
      <button type="button" onClick={suggest}>
        Suggest
      </button>
    </div>
  );
}
`,
	TickFlag: `import { defineEmits, nextTick, ref, useTemplateRef, watch } from "@uxfront/unframework";

export default function TickFlag() {
  const emit = defineEmits<{ focused: [label: string] }>();
  const email = ref("ada@example.com");
  const checking = ref(false);
  const valid = ref(true);
  const field = useTemplateRef<HTMLInputElement>();

  async function validate(value: string): Promise<boolean> {
    return value.includes("@");
  }

  watch(email, async (value) => {
    checking.value = true;
    const ok = await validate(value);
    checking.value = false;
    valid.value = ok;
  });

  async function suggest() {
    email.value = "ada@lovelace.dev";
    await nextTick();
    field.value?.focus();
    emit("focused", document.activeElement?.getAttribute("aria-label") ?? "");
  }

  return (
    <div>
      <input ref={field} aria-label="Email" />
      <output>{email.value}</output>
      <p>{checking.value ? "Checking" : valid.value ? "Valid" : "Invalid"}</p>
      <button type="button" onClick={suggest}>
        Suggest
      </button>
    </div>
  );
}
`,
	CheckedPlain: `import { defineEmits, ref, watch, watchEffect } from "@uxfront/unframework";

export default function CheckedPlain() {
  const emit = defineEmits<{ saved: [value: string]; summary: [text: string]; }>();
  const email = ref("ada@example.com");
  const checking = ref(false);
  const valid = ref(true);

  async function validate(value: string): Promise<boolean> {
    return value.includes("@");
  }

  watch(email, async (value) => {
    checking.value = true;
    const ok = await validate(value);
    checking.value = false;
    valid.value = ok;
  });

  watch(
    email,
    (value) => {
      emit("saved", value);
    },
    { flush: "post" },
  );

  watchEffect(() => {
    emit("summary", \`\${email.value} is \${valid.value ? "valid" : "invalid"}\`);
  });

  function suggest() {
    email.value = "ada@lovelace.dev";
  }

  return (
    <div>
      <input aria-label="Email" />
      <output>{email.value}</output>
      <p>{checking.value ? "Checking" : valid.value ? "Valid" : "Invalid"}</p>
      <button type="button" onClick={suggest}>
        Suggest
      </button>
    </div>
  );
}
`,
	Pager: `import { defineEmits, ref } from "@uxfront/unframework";

export default function Pager() {
  const emit = defineEmits<{ moved: [page: number] }>();
  const page = ref(1);
  const count = ref(2);

  return (
    <div>
      {page.value > 1 && (
        <button type="button" onClick={() => { page.value -= 1; emit("moved", page.value); }}>Previous</button>
      )}
      <output>{page.value}</output>
      {page.value < 3 && (
        <button type="button" onClick={() => { page.value += 1; emit("moved", page.value); }}>Next</button>
      )}
      {count.value > 0 ? (
        <button type="button" onClick={() => { count.value--; count.value--; emit("moved", count.value); }}>Remove two</button>
      ) : (
        <p>Empty</p>
      )}
    </div>
  );
}
`,
	Escapable: `import { defineEmits, ref } from "@uxfront/unframework";

export default function Escapable() {
  const emit = defineEmits<{ closed: [reason: string] }>();
  const open = ref(false);

  function close(reason: string) {
    open.value = false;
    document.removeEventListener("keydown", onEscape);
    emit("closed", reason);
  }

  const onEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape") close("escape");
  };

  function show() {
    open.value = true;
    document.addEventListener("keydown", onEscape);
  }

  return (
    <div>
      <button type="button" aria-expanded={open.value} onClick={show}>Options</button>
      {open.value && <button type="button" onClick={() => close("button")}>Close</button>}
    </div>
  );
}
`,
	Settle: `import { defineEmits, onUnmounted, ref, useTemplateRef, watch, watchEffect } from "@uxfront/unframework";

export default function Settle() {
  const emit = defineEmits<{ log: [entry: string] }>();
  const query = ref("");
  const results = ref<string[]>([]);
  const list = useTemplateRef<HTMLUListElement>();

  onUnmounted(() => emit("log", "unmounted"));

  watch(
    query,
    (value, previous, onCleanup) => {
      emit("log", \`post \${previous} \${value} \${list.value?.childElementCount ?? -1}\`);
      onCleanup(() => emit("log", \`post cleanup \${value}\`));
    },
    { flush: "post" },
  );

  watchEffect((onCleanup) => {
    const text = \`\${results.value.length} for "\${query.value}"\`;
    emit("log", \`effect \${text} \${document.querySelectorAll("[aria-label='Search'] li").length}\`);
    onCleanup(() => emit("log", \`effect cleanup \${text}\`));
  });

  watch(query, (value) => {
    results.value = value === "" ? [] : [value, \`\${value} docs\`];
  });

  return (
    <section aria-label="Search">
      <button type="button" onClick={() => (query.value = "vue")}>Search</button>
      <button type="button" onClick={() => (results.value = [])}>Clear</button>
      <ul ref={list}>
        {results.value.map((result) => (
          <li key={result}>{result}</li>
        ))}
      </ul>
    </section>
  );
}
`,
	Editor: `import { defineEmits, nextTick, ref, useTemplateRef } from "@uxfront/unframework";

export default function Editor() {
  const emit = defineEmits<{ focused: [label: string]; renamed: [name: string] }>();
  const editing = ref(false);
  const name = ref("Draft");
  const field = useTemplateRef<HTMLInputElement>();
  const edit = useTemplateRef<HTMLButtonElement>();

  async function startEditing() {
    editing.value = true;
    await nextTick();
    field.value?.focus();
    field.value?.select();
    emit("focused", document.activeElement?.getAttribute("aria-label") ?? "none");
  }

  async function commit(event: KeyboardEvent) {
    if (event.key !== "Enter") {
      return;
    }
    name.value = (event.currentTarget as HTMLInputElement).value;
    editing.value = false;
    emit("renamed", name.value);
    await nextTick();
    edit.value?.focus();
    emit("focused", document.activeElement?.textContent ?? "none");
  }

  return (
    <div>
      {editing.value ? <input ref={field} aria-label="Name" onKeydown={commit} /> : <p>{name.value}</p>}
      <button ref={edit} type="button" onClick={startEditing}>Rename</button>
    </div>
  );
}
`,
	TickClose: `import { defineEmits, nextTick, ref } from "@uxfront/unframework";

export default function TickClose() {
  const emit = defineEmits<{ close: []; done: [open: boolean] }>();
  const open = ref(true);

  async function dismiss() {
    open.value = false;
    emit("close");
    await nextTick();
    emit("done", open.value);
  }

  return (
    <div>
      <p>{open.value ? "Open" : "Closed"}</p>
      <button type="button" onClick={dismiss}>Dismiss</button>
    </div>
  );
}
`,
};

// Sources that between them reach every shape the Solid emitter prints: props with and without
// defaults, the object form, control flow, every attribute kind, SVG, a root
// fragment, and the Solid-specific rewrites (`<Show>` for an interpolated name, the `<pre>`
// line feed). test/output.test.ts runs Solid's compiler, its types and its lint over their
// output.

/** File name (without `.uf.tsx`) → source. */
export const SOURCES: Readonly<Record<string, string>> = {
	// Fields whose listener fires another event, whose listener clears the model: one that submits its
	// form, one that blurs, and one whose form an element around it submits. Then selects whose options
	// change their text, or hold numbers (test/behaviour.browser.test.ts mounts it).
	LateWrites: `import { ref, useTemplateRef } from "@uxfront/unframework";

export default function LateWrites() {
  const form = useTemplateRef<HTMLFormElement>();
  const badge = useTemplateRef<HTMLInputElement>();
  const code = ref("");
  const name = ref("");
  const zip = ref("");
  const word = ref("Two");
  const pick = ref("a");
  const sizes = ref<Array<string | number>>([1]);
  const numbers = ref([1, 2, 3]);

  return (
    <section>
      <form ref={form} onSubmit={(event) => { event.preventDefault(); code.value = ""; zip.value = ""; }}>
        <input aria-label="Code" v-model={code.value} onInput={() => { if (code.value.length === 1) form.value?.requestSubmit(); }} />
        <div onInput={() => form.value?.requestSubmit()}>
          <input aria-label="Zip" v-model={zip.value} />
        </div>
      </form>
      <input ref={badge} aria-label="Badge" v-model={name.value} onInput={() => badge.value?.blur()} onBlur={() => { name.value = ""; }} />
      <select aria-label="Pick" v-model={pick.value} onChange={() => { if (pick.value === "never") pick.value = "a"; }}>
        <option>a</option>
        <option>{word.value}</option>
      </select>
      <select multiple aria-label="Sizes" v-model={sizes.value} onChange={() => { sizes.value = [1]; }}>
        {numbers.value.map((each) => <option key={each} value={each}>{each}</option>)}
      </select>
      <button type="button" onClick={() => { pick.value = "Deux"; }}>Choose</button>
      <button type="button" onClick={() => { word.value = "Deux"; }}>Translate</button>
      <button type="button" onClick={() => { word.value = "Zwei"; }}>Rename</button>
      <button type="button" onClick={() => { sizes.value = [2, 3]; }}>Resize</button>
    </section>
  );
}
`,
	Badge: `export interface BadgeProps {
  label: string;
  tone?: "info" | "warn";
  count?: number;
  pill?: boolean;
  gap?: string;
  quiet?: boolean;
  tags?: string[];
}

export default function Badge({
  label,
  tone = "info",
  count,
  pill = false,
  gap,
  quiet,
  tags = [],
}: BadgeProps) {
  return (
    <span
      id="badge"
      class={["badge", { pill, quiet }, \`tone-\${tone}\`]}
      style={{ color: "red", lineHeight: 1.5, marginTop: gap, "--gap": gap, zIndex: -1 }}
      aria-hidden={quiet}
      data-tone={tone}
      title={label}
    >
      {count !== undefined && count > 0 ? <strong>{count}</strong> : tone === "warn" ? <em>!</em> : null}
      {label}{" "}
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <title>Icon</title>
        <circle cx="8" cy="8" r="4" stroke-width={count} />
      </svg>
      <input id="count" type="number" disabled={quiet} tabindex="0" maxlength="10" readonly />
      <label for="count">{tags.join(", ")}</label>
    </span>
  );
}
`,
	LinkCard: `interface LinkAttrs {
  href: string;
  title?: string;
  class?: string;
}

export interface LinkCardProps {
  label: string;
  link: LinkAttrs;
  extra?: { id?: string; role?: "note" | "status" };
  accent?: string | null;
  active: boolean;
}

export function LinkCard(props: LinkCardProps) {
  return (
    <div class={["card", props.accent]} style="padding: 4px; border: 1px solid">
      <a class="card-link" {...props.link}>
        {props.label}
      </a>
      <p {...props.extra} class={{ active: props.active }}>
        More
      </p>
      <p class={props.active ? "on" : "off"}>{props.active ? "On" : "Off"}</p>
      <p>{props.active ? <b>Active</b> : "Inactive"}</p>
      <p title={props.active ? 'say "hi"' : props.label}>{props.active ? "<b>" : props.label}</p>
    </div>
  );
}
`,
	TodoList: `interface Todo {
  id: string;
  title: string;
  done?: boolean;
  tags: string[];
}

export interface TodoListProps {
  todos: Todo[];
  heading?: string;
  busy: boolean;
  empty?: string;
}

export default function TodoList({ todos, heading, busy, empty = "Nothing to do." }: TodoListProps) {
  return (
    <>
      {heading && <h2>{heading}</h2>}
      {busy ? null : <p>Ready</p>}
      {todos.length > 0 ? (
        <ol class="todos">
          {todos.map((todo, index) => (
            <li key={todo.id} class={{ done: todo.done }}>
              {index + 1}. {todo.done ? todo.title : "untitled"}
              {todo.tags.length > 0 && (
                <ul>
                  {todo.tags.map((tag, position) => (
                    <li key={position}>{position > 0 ? tag : "first"}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>{empty}</p>
      )}
    </>
  );
}
`,
	Address: `export interface AddressProps {
  name: string;
  street: string;
  city?: string;
}

export default function Address({ name, street, city }: AddressProps) {
  return (
    <pre>
      {name}
      {"\\n"}
      {street}
      {"\\n"}
      {city ?? "-"}
    </pre>
  );
}
`,
	Swatch: `interface Paint {
  fill?: string;
  id?: string;
}

export interface SwatchProps {
  colour: string;
  turn: string;
  paint: Paint;
  order: number;
}

export default function Swatch({ colour, turn, paint, order }: SwatchProps) {
  return (
    <div>
      <svg viewBox="0 0 8 8" role="img">
        <title>Swatch</title>
        <defs>
          <linearGradient id="swatch-fill" opacity="0.5" transform={turn}>
            <stop offset="0" fill={colour} />
            <stop {...paint} />
          </linearGradient>
        </defs>
        <path id="swatch-path" d="M0 0h8" />
        <mpath href="#swatch-path" />
      </svg>
      <dialog open tabindex={order}>
        Picked
      </dialog>
    </div>
  );
}
`,
	// Without fallthrough, nothing reads its props: `_props`.
	Plain: `import { defineOptions } from "@uxfront/unframework";

export default function Plain(_: { note?: string }) {
  defineOptions({ inheritAttrs: false });
  return <p>Nothing to read.</p>;
}
`,
	// Branches that read what their tests narrow (src/narrowing.ts), each the source's ternary:
	// truthiness, a negation, a chain, an `&&` whose left side is a string, reads inside the
	// branch (a ternary in an attribute, a class toggle, a nested <Show>), `?.`, a list's item,
	// comparisons, `typeof`, string, template-literal and boolean discriminants, a static text
	// branch the server would not escape, an object default (`mergeProps`), an else that reads
	// through `?.` what its test reads only where it holds, a list's callback and an arrow
	// that read a narrowed prop, and branches of one interpolation that read another prop.
	Narrowing: `interface Account {
  name: string;
  nick?: string;
  admin?: boolean;
  colour?: string;
  age?: number;
  tags: string[];
  address?: { city: string };
  link?: { href: string; lang?: string };
}

interface Circle {
  kind: "circle";
  r: number;
}

interface Square {
  kind: "square";
  side: number;
}

interface Ok {
  ok: true;
  value: string;
}

interface Failed {
  ok: false;
  error: string;
}

interface Format {
  separator: "," | ";" | null;
}

interface Attrs {
  title: string;
  id?: string;
}

export interface NarrowingProps {
  user?: Account;
  note?: string | null;
  rows: (Account | null)[];
  ready: boolean;
  places: string[];
  count?: number;
  value: string | number | null;
  shape: Circle | Square;
  result: Ok | Failed;
  label: string;
  format: Format;
  attrs?: Attrs;
}

export default function Narrowing({
  user,
  note,
  rows,
  ready,
  places,
  count,
  value,
  shape,
  result,
  label,
  format,
  attrs = { title: "t" },
}: NarrowingProps) {
  return (
    <div>
      {user && <p>{user.name}</p>}
      {user ? <b title={user.name}>{user.name}</b> : <i>anon</i>}
      {user ? <p>{user.name}</p> : note ? <em>{note.trim()}</em> : <i>none</i>}
      {!ready ? <i>wait</i> : !user ? <i>anon</i> : user.admin ? <b>{user.name}</b> : <p>{user.name}</p>}
      {user && user.admin && <b>{user.name}</b>}
      {label && user && <p>{user.name}</p>}
      {user && (
        <p
          title={user.nick ? user.nick.trim() : "none"}
          class={{ grown: user.age !== undefined && user.age > 17 }}
          style={{ color: user.colour }}
        >
          {user.age !== undefined ? user.age.toFixed() : "-"}
          {ready && <b>{user.name}</b>}
        </p>
      )}
      {user?.address?.city && <p>{user.address.city}</p>}
      {user && (
        <a {...user.link} data-json={JSON.stringify({ user })}>
          {user.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </a>
      )}
      <ul>
        {rows.map((row, index) => (
          <li key={index}>
            {row && row.name}
            {index > 0 && row ? <b>{row.name}</b> : "-"}
            {row && row.age !== undefined && <s>{Math.round(row.age)}</s>}
          </li>
        ))}
      </ul>
      {count !== undefined && <b title={String(count)}>{Math.round(count)}</b>}
      {count === undefined ? <i>none</i> : <u>{count.toFixed(1)}</u>}
      {note != null && <i title={note}>{note}</i>}
      {typeof value === "string" ? <b>{value.toUpperCase()}</b> : value !== null ? <i>{value.toFixed(1)}</i> : null}
      <svg>{shape.kind === \`circle\` ? <circle r={shape.r} /> : <rect width={shape.side} />}</svg>
      {result.ok ? <p>{result.value}</p> : <p>{result.error}</p>}
      {format.separator !== null && <b>{format.separator.repeat(2)}</b>}
      <ul>
        {places.map((place) => (
          <li key={place}>{place === "x" && user && <i>{user.name}</i>}</li>
        ))}
      </ul>
      {user ? <p>{user.name}</p> : "<anonymous>"}
      <p {...attrs}>a</p>
      {user && user.name.length > 2 ? <p>{user.name}</p> : <p>{user?.name ?? "anon"}</p>}
      {user && <ul>{places.map((place) => <li key={place}>{user.name}: {place}</li>)}</ul>}
      {user && <p>{places.map((place) => user.name + place).join(", ")}</p>}
      <p>{user && user.name + label}</p>
      <p>{count !== undefined && count.toFixed(1) + label}</p>
    </div>
  );
}
`,
	// Literal types: unions with a falsy literal (`""`, `0`), which a truthiness test removes and
	// Solid's keyed `NonNullable<T>` keeps, so each `when` that is the test is `test || undefined`;
	// and array defaults of literal-union values, whose literal type `satisfies` would keep.
	Literals: `type Tone = "info" | "warn";

export interface LiteralsProps {
  limit: number | "";
  rows: (0 | { n: number })[];
  box: { limit?: number | "" };
  tones?: Tone[];
  sizes?: (1 | 2 | 3)[];
  tone: Tone;
  size: 1 | 2 | 3;
}

export default function Literals({ limit, rows, box, tones = ["info"], sizes = [1, 2], tone, size }: LiteralsProps) {
  return (
    <div>
      {limit && <p>{limit.toFixed(1)}</p>}
      {!limit ? <i>none</i> : <b>{limit.toFixed(0)}</b>}
      {limit ? <p>{limit.toFixed(2)}</p> : tone === "warn" ? <i>w</i> : <b>b</b>}
      <ul>{rows.map((row, index) => <li key={index}>{row && <b>{row.n}</b>}</li>)}</ul>
      {box.limit && <p>{box.limit.toFixed(1)}</p>}
      <p>{tones.includes(tone) ? "y" : "n"}{sizes.indexOf(size)}</p>
    </div>
  );
}
`,
	// Narrowing forms the analyser accepts (packages/analyzer/test/narrowing.test.ts and its spread
	// cases in bindings.test.ts), which every target's checker narrows, Solid's included: a
	// destructured prop read in a list's callback or an arrow, which TypeScript narrows there as a
	// parameter, and a property of one through `?.`, as TypeScript forgets a property's narrowing
	// in a callback; and elses that read through `?.` what their tests read only where they hold.
	NarrowingForms: `interface Inner {
  title: string;
  other?: string;
}
interface Box {
  inner?: Inner;
  items?: string[];
  name?: string;
}
interface Attrs {
  id: string;
  title?: string;
}
interface SpreadBox {
  inner?: Attrs;
}

export interface NarrowingFormsProps {
  box: Box;
  items: string[];
  maybe?: Inner;
  on: boolean;
  rows: Box[];
  count?: number;
  note?: string | null;
  value?: string | number;
  linkAttrs?: Attrs;
  list: Attrs[];
  sbox: SpreadBox;
  tone?: "info" | "warn";
}

export default function NarrowingForms({ box, items, maybe, on, rows, count, note, value, linkAttrs, list, sbox, tone }: NarrowingFormsProps) {
  return (
    <div>
      {box.inner && <p title={box.inner.title}>x</p>}
      {!box.inner ? <i>n</i> : <p title={box.inner.title}>x</p>}
      {on && box.inner ? <p title={box.inner.title}>x</p> : <i>n</i>}
      {on ? <i>a</i> : box.inner ? <p title={box.inner.title}>x</p> : null}
      {box.inner && <div>{on && <p title={box.inner.title}>x</p>}</div>}
      {on && box.inner && on && <p title={box.inner.title}>x</p>}
      {maybe && <ul>{items.map((i) => <li key={i}>{maybe.title}</li>)}</ul>}
      {maybe && <p>{items.map((i) => maybe.title + i).join()}</p>}
      {box.inner?.title && <p title={box.inner.title}>x</p>}
      <p title={box.inner !== undefined ? box.inner.title : ""}>x</p>
      <p title={box.inner?.title ? box.inner.other : ""}>x</p>
      {box.inner && <p>{items.filter((i) => i === box.inner?.title).length}</p>}
      {box.inner && <p title={box.name ?? box.inner.title}>x</p>}
      {box.inner && on ? <p title={box.inner.title}>x</p> : <i>n</i>}
      {on ? <i>a</i> : box.inner && on ? <p title={box.inner.title}>x</p> : null}
      {box.inner?.title && <p title={box.inner.other}>x</p>}
      {box.inner !== undefined && <p title={box.inner.title}>x</p>}
      {box.inner === undefined ? <i>n</i> : <p title={box.inner.title}>x</p>}
      {count !== undefined && count > 0 && <p>{count.toFixed(1)}</p>}
      {count != null ? <p>{count.toFixed(1)}</p> : <i>n</i>}
      {note != null && <p>{note.trim()}</p>}
      {box.inner?.title === "t" && <p title={box.inner.other}>x</p>}
      {typeof value === "string" ? <p>{value.trim()}</p> : <i>{value}</i>}
      {Array.isArray(box.items) && <p>{box.items.join()}</p>}
      {tone === "warn" && <p>{tone.toUpperCase()}</p>}
      {count !== undefined && <ul>{items.map((i) => <li key={i}>{count.toFixed(1)}</li>)}</ul>}
      {box.items && <ul>{box.items.map((i) => <li key={i}>{i}</li>)}</ul>}
      {linkAttrs && <p {...linkAttrs}>x</p>}
      {(linkAttrs && on) ? <p {...linkAttrs}>x</p> : null}
      {on ? null : !sbox.inner ? <i>y</i> : <p {...sbox.inner}>x</p>}
      {sbox.inner ? <p {...sbox.inner}>x</p> : <i>y</i>}
      {sbox.inner !== undefined && <p {...sbox.inner}>x</p>}
      {linkAttrs?.id && <p {...linkAttrs}>x</p>}
      {linkAttrs && on ? <p {...linkAttrs}>x</p> : <i>y</i>}
      {on ? <i>y</i> : linkAttrs && on ? <p {...linkAttrs}>x</p> : null}
      {linkAttrs && <ul>{list.map((item) => <li key={item.id} {...linkAttrs}>x</li>)}</ul>}
      <ul>{list.map((item) => <li key={item.id}>{sbox.inner && <p {...sbox.inner}>x</p>}</li>)}</ul>
      <ul>{rows.map((row, k) => <li key={k}>{row.inner && <b title={row.inner.title}>x</b>}</li>)}</ul>
      {box.inner && box.inner.title.length > 3 ? <p>{box.inner.title}</p> : <p>{box.inner?.title ?? "anon"}</p>}
      {box.inner?.title === "t" ? <p>{box.inner.other}</p> : <i>{box.inner?.title}</i>}
      {typeof box.inner?.other === "string" && <p>{box.inner.other.trim()}</p>}
      {box.inner?.other != null ? <p>{box.inner.other.trim()}</p> : <i>{box.inner?.other}</i>}
      {box.inner?.other !== undefined && <p>{box.inner.other.trim()}</p>}
      {!box.inner || on ? <i>{box.inner?.title}</i> : <p title={box.inner.title}>x</p>}
      {on ? <i>a</i> : box.inner && box.inner.title ? <p>{box.inner.title}</p> : <i>{box.inner?.other}</i>}
      <ul>{rows.map((row, k) => <li key={k}>{row.inner?.other ? <b>{row.inner.other}</b> : <i>{row.inner?.title}</i>}</li>)}</ul>
      <ul>{rows.map((row, k) => <li key={k}>{row.inner && row.inner.title.length > 3 ? <b>{row.inner.title}</b> : <i>{row.inner?.title}</i>}</li>)}</ul>
      {maybe?.other ? <p>{maybe.other.trim()}</p> : <i>{maybe?.title}</i>}
      {on ? <i>a</i> : maybe?.other ? <p>{maybe.other.trim()}</p> : maybe ? <b>{maybe.title}</b> : null}
      {maybe && maybe.title.length > 3 && on ? <p>{maybe.title}</p> : on ? <i>{maybe?.title}</i> : <b>{maybe?.other}</b>}
      {typeof box.inner?.other !== "undefined" && <p>{box.inner.other.trim()}</p>}
      {typeof box.inner?.other === "undefined" ? <i>none</i> : <p>{box.inner.other.trim()}</p>}
      {box.name && <p>{box.name}{box.inner && <b>{box.inner.title}{box.name}</b>}</p>}
      {maybe?.other && <p>{maybe.other}{maybe.title && <b>{maybe.title}{maybe.other}</b>}</p>}
      {box[\`name\`] && <p>{box[\`name\`].trim()}</p>}
    </div>
  );
}
`,
	// M2 (ADR-0045 to ADR-0049): every watcher the helper takes (one source and an array, lazy
	// and immediate, the array's values annotated as a mutable tuple), `watchEffect` with a cleanup
	// parameter named otherwise, writes the scheduler coalesces, and emits.
	Watchers: `import { defineEmits, ref, watch, watchEffect } from "@uxfront/unframework";

export interface WatchersProps {
  label: string;
}

export default function Watchers({ label }: WatchersProps) {
  const emit = defineEmits<{
    queryRun: [value: string, previous: string];
    pageRun: [value: number, previous: number];
    left: [name: string];
    span: [values: number[], previous: number[]];
    labelled: [value: string, previous?: string];
    effect: [title: string];
    released: [title: string];
  }>();

  const query = ref("");
  const page = ref(1);
  const low = ref(10);
  const high = ref(50);

  watch(query, (value, previous, onCleanup) => {
    emit("queryRun", value, previous);
    onCleanup(() => {
      emit("left", value);
    });
  });

  watch(
    () => page.value * 2,
    (value, previous) => {
      emit("pageRun", value, previous);
    },
  );

  watch([low, high], ([minimum, maximum]: [number, number], [lastMinimum, lastMaximum]) => {
    emit("span", [minimum, maximum], [lastMinimum, lastMaximum]);
  });

  watch(
    () => label,
    (value, previous) => {
      emit("labelled", value, previous);
    },
    { immediate: true },
  );

  watchEffect((cleanup) => {
    const title = \`\${query.value} \${label}\`;
    emit("effect", title);
    cleanup(() => {
      emit("released", title);
    });
  });

  function search(term: string) {
    query.value = term;
    query.value = query.value.toLowerCase();
  }

  function turnTwice() {
    page.value += 1;
    page.value += 1;
  }

  function shift() {
    low.value += 10;
    high.value += 10;
  }

  function wobble() {
    low.value += 1;
    low.value -= 1;
  }

  return (
    <section aria-label="Watchers">
      <p role="status">
        {query.value} {page.value} {low.value}-{high.value}
      </p>
      <button type="button" onClick={() => search("Boots")}>
        Boots
      </button>
      <button type="button" onClick={turnTwice}>
        Turn
      </button>
      <button type="button" onClick={shift}>
        Shift
      </button>
      <button type="button" onClick={wobble}>
        Wobble
      </button>
    </section>
  );
}
`,
	// Listeners: Solid's event props, options as native listeners, the plain listeners of an event
	// the component also listens to once made native, two listeners of one event on one element
	// (the second added from its `ref` callback, with a template ref), a plain and a once listener
	// of one phase in both orders (both added from the `ref` callback), and `focus`/`change`.
	Listeners: `import { defineEmits, ref, useTemplateRef } from "@uxfront/unframework";

export default function Listeners() {
  const emit = defineEmits<{ logged: [entries: string[]] }>();

  const log = ref<string[]>([]);
  const volume = ref(0);
  const field = useTemplateRef<HTMLInputElement>();

  function record(line: string) {
    log.value = [...log.value, line];
  }

  function scroll(event: WheelEvent) {
    volume.value += event.deltaY < 0 ? 1 : -1;
  }

  function report() {
    record("report");
    emit("logged", log.value);
  }

  return (
    <section aria-label="Listeners">
      <div
        role="presentation"
        onClickCapture={() => record("capture")}
        onClick={() => record("bubble")}
      >
        <button type="button" onClick={() => record("inside")}>
          Inside
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            record("stopped");
          }}
        >
          Stop
        </button>
        <button type="button" onClickOnce={() => record("once")}>
          Once
        </button>
      </div>
      <button type="button" onClickCapture={() => record("own capture")} onClick={report}>
        Report
      </button>
      <button type="button" onClick={() => record("plain")} onClickOnce={() => record("first")}>
        Pair
      </button>
      <button type="button" onClickOnce={() => record("first swap")} onClick={() => record("swap")}>
        Swap
      </button>
      <div role="group" aria-label="Volume" onWheelPassive={scroll}>
        <output>{volume.value}</output>
      </div>
      <label>
        Name
        <input
          name="name"
          ref={field}
          onFocus={() => record("focus")}
          onBlur={() => record("blur")}
          onChange={() => record(\`change \${field.value?.value ?? ""}\`)}
          onKeydown={(event) => event.key === "Enter" && record("enter")}
          onKeydownCapture={() => record("key capture")}
        />
      </label>
      <p>{log.value.join(", ")}</p>
    </section>
  );
}
`,
	// Lifecycle, refs and the rest of the setup: hoisted constants and functions, a setup \`let\`,
	// state no code writes, an id, \`onMounted\`/\`onUnmounted\`, a template ref in a branch and
	// one kept in a setup \`let\` typed \`T | null\` for the teardown, an async handler, and
	// \`nextTick\`.
	Lifecycle: `import { defineEmits, nextTick, onMounted, onUnmounted, ref, useId, useTemplateRef } from "@uxfront/unframework";

export interface LifecycleProps {
  title: string;
}

export default function Lifecycle({ title }: LifecycleProps) {
  const emit = defineEmits<{
    ready: [length: number];
    ticked: [count: number];
    toggled: [items: number];
    saved: [attempt: number, status: string];
  }>();

  const units = ["s", "ms"];

  function format(value: number): string {
    return \`\${value}\${units[0]}\`;
  }

  const id = useId();
  const heading = useTemplateRef<HTMLHeadingElement>();
  const details = useTemplateRef<HTMLUListElement>();
  const fixed = ref(format(1));
  const open = ref(false);
  const status = ref("idle");
  const attempts = ref(0);
  let timer: ReturnType<typeof setInterval> | undefined;
  let ticks = 0;
  let headingElement: HTMLHeadingElement | null = null;

  function tick() {
    ticks += 1;
    emit("ticked", ticks);
  }

  async function toggle() {
    open.value = !open.value;
    await nextTick();
    emit("toggled", details.value?.childElementCount ?? 0);
  }

  async function save() {
    status.value = "saving";
    attempts.value += 1;
    await Promise.resolve();
    status.value = "checking";
    attempts.value += 1;
    await nextTick();
    status.value = \`saved \${attempts.value}\`;
    emit("saved", attempts.value, status.value);
  }

  onMounted(() => {
    emit("ready", heading.value?.textContent?.length ?? 0);
    timer = setInterval(tick, 20);
    headingElement = heading.value;
    headingElement?.addEventListener("click", tick);
  });

  onUnmounted(() => {
    clearInterval(timer);
    headingElement?.removeEventListener("click", tick);
  });

  return (
    <section aria-labelledby={id}>
      <h2 id={id} ref={heading}>
        {title}
      </h2>
      <p>
        {fixed.value} {status.value}
      </p>
      <button type="button" onClick={toggle}>
        Details
      </button>
      <button type="button" onClick={save}>
        Save
      </button>
      {open.value && (
        <ul ref={details}>
          <li>One</li>
          <li>Two</li>
        </ul>
      )}
    </section>
  );
}
`,
	// Listeners whose event Solid's props type otherwise than the DOM: \`click\` taken as a
	// \`PointerEvent\`, \`encrypted\` off a media element. Each goes through its element's \`ref\`.
	DomTypes: `import { ref } from "@uxfront/unframework";

export default function DomTypes() {
  const last = ref("none");

  function hit(event: PointerEvent) {
    last.value = String(event.button);
  }

  return (
    <div role="presentation" onClick={() => (last.value = "outer")} onEncrypted={() => (last.value = "keys")}>
      <button type="button" onClick={hit}>
        {last.value}
      </button>
      <video onEncrypted={() => (last.value = "video")} />
    </div>
  );
}
`,
	// Where client code's synchronous runs run, each coalesced by the watchers' scheduler: a
	// timer's callback, a promise continuation (untracked, \`solid/reactivity\`), an async
	// function's continuation and its run that declares between two changes; an async
	// \`watchEffect\`; a pre watcher deriving what a post watcher measures in the DOM; and an arrow
	// a setup function hands to another (untracked, \`solid/reactivity\`).
	Runs: `import { defineEmits, onMounted, ref, useTemplateRef, watch, watchEffect } from "@uxfront/unframework";

export interface RunsProps {
  label: string;
}

export default function Runs({ label }: RunsProps) {
  const emit = defineEmits<{
    moved: [low: number, high: number];
    rendered: [count: number];
    saved: [text: string];
  }>();

  const low = ref(0);
  const high = ref(10);
  const query = ref("");
  const results = ref<string[]>([]);
  const notes = ref<string[]>([]);
  const list = useTemplateRef<HTMLUListElement>();

  watch([low, high], ([a, b]) => {
    emit("moved", a, b);
  });

  watch(query, (value) => {
    results.value = value === "" ? [] : [value, \`\${value}!\`];
  });

  watch(
    query,
    () => {
      emit("rendered", list.value?.childElementCount ?? -1);
    },
    { flush: "post" },
  );

  watchEffect(async () => {
    const text = \`\${label} \${query.value}\`;
    await Promise.resolve();
    emit("saved", text);
  });

  onMounted(() => {
    void start();
  });

  async function start() {
    await Promise.resolve();
    low.value = 1;
    high.value = 11;
  }

  function later() {
    setTimeout(() => {
      low.value += 1;
      high.value += 1;
    }, 0);
  }

  function chained() {
    void Promise.resolve(5).then((step) => {
      low.value += step;
      high.value += step;
      emit("saved", \`\${label} \${low.value}\`);
    });
  }

  function update(change: (entries: string[]) => string[]) {
    notes.value = change(notes.value);
  }

  function note() {
    update((entries) => [...entries, \`\${label} \${query.value}\`]);
  }

  async function save() {
    const before = low.value;
    low.value = before + 1;
    const next = high.value + 1;
    high.value = next;
    await Promise.resolve();
    low.value = next;
    high.value = next + before;
  }

  return (
    <section aria-label="Runs">
      <p role="status">
        {low.value}-{high.value}
      </p>
      <ul ref={list}>
        {results.value.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <button type="button" onClick={() => (query.value = "a")}>
        Search
      </button>
      <button type="button" onClick={later}>
        Later
      </button>
      <button type="button" onClick={chained}>
        Chained
      </button>
      <button type="button" onClick={save}>
        Save
      </button>
      <button type="button" onClick={note}>
        Note {notes.value.length}
      </button>
    </section>
  );
}
`,
	// Runs that cross blocks (an \`await\` assigned, a \`try\` and its \`catch\`, a guard, a local
	// arrow called twice), which the scheduler coalesces as any other; callbacks
	// \`solid/reactivity\` reads as tracked (a continuation reading in \`filter\`'s callback, an
	// arrow kept in a variable); and \`onUnmounted\` hooks that run after every cleanup, in order.
	AsyncRuns: `import { defineEmits, onUnmounted, ref, watch, watchEffect } from "@uxfront/unframework";

export default function AsyncRuns() {
  const emit = defineEmits<{
    pair: [low: number, high: number];
    gone: [what: string];
    stopped: [low: number];
  }>();

  const low = ref(0);
  const high = ref(0);
  const limit = ref(3);
  const items = ref<number[]>([]);
  let stop: (() => void) | undefined = undefined;

  onUnmounted(() => {
    emit("gone", "first");
  });

  watch([low, high], ([a, b]) => {
    emit("pair", a, b);
  });

  watch(
    limit,
    (value, previous, onCleanup) => {
      onCleanup(() => emit("gone", \`watch \${value}\`));
    },
    { immediate: true },
  );

  watchEffect((onCleanup) => {
    const value = limit.value;
    onCleanup(() => emit("gone", \`effect \${value}\`));
  });

  async function fetched() {
    low.value = 1;
    high.value = await Promise.resolve(10);
    low.value = 2;
  }

  async function tried(fail: boolean) {
    low.value = 3;
    try {
      const value = await (fail ? Promise.reject(new Error("no")) : Promise.resolve(30));
      high.value = value;
    } catch {
      high.value = -1;
    }
    low.value = 4;
  }

  async function guarded(skip: boolean) {
    low.value = 5;
    if (skip) {
      high.value = 50;
      return;
    }
    high.value = 51;
    await Promise.resolve();
    low.value = 6;
  }

  async function twice() {
    const bump = () => {
      low.value += 1;
    };
    bump();
    bump();
    await Promise.resolve();
    bump();
    high.value += 1;
  }

  function filtered() {
    void Promise.resolve([1, 2, 3, 4, 5]).then((list) => {
      items.value = list.filter((value) => value < limit.value);
      high.value = items.value.length;
    });
  }

  function arm() {
    stop = () => {
      emit("stopped", low.value);
    };
  }

  function halt() {
    stop?.();
    stop = undefined;
  }

  onUnmounted(() => {
    emit("gone", "last");
  });

  return (
    <section aria-label="Async runs">
      <p role="status">
        {low.value}/{high.value}
      </p>
      <button type="button" onClick={fetched}>
        Fetched
      </button>
      <button type="button" onClick={() => tried(false)}>
        Tried
      </button>
      <button type="button" onClick={() => tried(true)}>
        Failed
      </button>
      <button type="button" onClick={() => guarded(true)}>
        Skipped
      </button>
      <button type="button" onClick={() => guarded(false)}>
        Guarded
      </button>
      <button type="button" onClick={twice}>
        Twice
      </button>
      <button type="button" onClick={filtered}>
        Filtered
      </button>
      <button type="button" onClick={arm}>
        Arm
      </button>
      <button type="button" onClick={halt}>
        Halt
      </button>
    </section>
  );
}
`,
	// The run shapes a lexical \`batch\` could not hold, which the watchers' scheduler coalesces as
	// Vue's does (ADR-0048): two awaited writes in one function, a guard before an awaited call of
	// a function that writes first, an \`await\` that may not run (\`??\`), a throw after a write in
	// a \`try\`, a callback parameter and an object's arrows called after an \`await\`, a \`catch\`
	// that returns, a validate-then-save guard, and a statement with two \`await\`s.
	Coalesced: `import { defineEmits, ref, watch } from "@uxfront/unframework";

export default function Coalesced() {
  const emit = defineEmits<{
    state: [step: string, count: number, busy: boolean];
    saved: [name: string];
  }>();

  const step = ref("idle");
  const count = ref(0);
  const busy = ref(false);
  const name = ref("");
  const input = ref("x");
  const cached = ref<number[] | null>(null);

  watch([step, count, busy], ([nextStep, nextCount, nextBusy]) => {
    emit("state", nextStep, nextCount, nextBusy);
  });

  function parse(text: string): number {
    const value = Number(text);
    if (Number.isNaN(value)) throw new Error("Not a number");
    return value;
  }

  async function persist(value: string) {
    busy.value = true;
    await Promise.resolve(value);
    busy.value = false;
  }

  async function withBusy(task: () => void) {
    busy.value = true;
    await Promise.resolve();
    task();
    busy.value = false;
  }

  async function load() {
    step.value = "user";
    count.value = await Promise.resolve(1);
    step.value = "posts";
    count.value = await Promise.resolve(2);
    step.value = "done";
  }

  async function save() {
    step.value = "";
    if (!name.value) return;
    await persist(name.value);
    emit("saved", name.value);
  }

  async function submit() {
    step.value = "";
    const payload = name.value.trim();
    await persist(payload);
    emit("saved", payload);
  }

  async function cachedLoad() {
    busy.value = true;
    const data = cached.value ?? (await Promise.resolve([1, 2, 3]));
    cached.value = data;
    count.value = data.length;
    busy.value = false;
  }

  async function checked() {
    try {
      step.value = "checking";
      count.value = parse(input.value);
      await Promise.resolve();
      step.value = "checked";
    } catch {
      step.value = "invalid";
    }
  }

  function busyLoad() {
    void withBusy(() => {
      count.value = 7;
    });
  }

  async function notify(loud: boolean) {
    const handlers = {
      loud: (text: string) => {
        step.value = text.toUpperCase();
      },
      quiet: (text: string) => {
        step.value = text;
      },
    };
    await Promise.resolve();
    (loud ? handlers.loud : handlers.quiet)("done");
    count.value += 1;
  }

  async function report(fail: boolean): Promise<boolean> {
    busy.value = true;
    try {
      count.value = await (fail ? Promise.reject(new Error("no")) : Promise.resolve(3));
    } catch (caught) {
      step.value = String(caught);
      busy.value = false;
      return false;
    }
    busy.value = false;
    emit("saved", String(count.value));
    return true;
  }

  async function validate() {
    step.value = "";
    if (!name.value) {
      step.value = "Name is required";
      return;
    }
    const payload = name.value;
    busy.value = true;
    await Promise.resolve(payload);
    busy.value = false;
    emit("saved", payload);
  }

  async function sum() {
    step.value = "summing";
    count.value = (await Promise.resolve(1)) + (await Promise.resolve(2));
    step.value = "summed";
  }

  return (
    <section aria-label="Coalesced">
      <p role="status">
        {step.value} {count.value} {busy.value ? "busy" : "idle"}
      </p>
      <button type="button" onClick={load}>
        Load
      </button>
      <button type="button" onClick={save}>
        Save
      </button>
      <button type="button" onClick={submit}>
        Submit
      </button>
      <button type="button" onClick={() => (name.value = "Ada")}>
        Name
      </button>
      <button type="button" onClick={cachedLoad}>
        Cached
      </button>
      <button type="button" onClick={() => (count.value = 0)}>
        Clear
      </button>
      <button type="button" onClick={checked}>
        Check
      </button>
      <button type="button" onClick={() => (input.value = "5")}>
        Fix
      </button>
      <button type="button" onClick={busyLoad}>
        Busy
      </button>
      <button type="button" onClick={() => notify(true)}>
        Loud
      </button>
      <button type="button" onClick={() => notify(false)}>
        Quiet
      </button>
      <button type="button" onClick={() => report(false)}>
        Report
      </button>
      <button type="button" onClick={() => report(true)}>
        Fail
      </button>
      <button type="button" onClick={validate}>
        Validate
      </button>
      <button type="button" onClick={sum}>
        Sum
      </button>
    </section>
  );
}
`,
	// Reads a condition narrows (\`BindingReference.narrowed\`, src/asserted.ts), which Solid's
	// calls and a prop's property in a closure would lose: a state read whole and through a member
	// path, after a test and a guard clause, in a derived value, a watcher, a template expression
	// and a \`when\` (whose arrow's parameter TypeScript narrows itself), and a destructured prop
	// read in a timer's callback after a guard. L4 checks every assertion it needs.
	// A compound write's target a condition narrows (ADR-0046): its operator reads it, through a
	// call TypeScript never narrows, so the read is asserted; a plain write, \`??=\`, and a target
	// that cannot be absent are not.
	NarrowedWrites: `import { ref } from "@uxfront/unframework";

export default function NarrowedWrites() {
  const count = ref<number | null>(null);
  const label = ref<string | undefined>(undefined);
  const total = ref(0);

  function bump(step: number) {
    if (count.value !== null) count.value += step;
    if (count.value) count.value++;
    if (label.value !== undefined) label.value += "!";
    total.value += step;
  }

  function restart() {
    count.value = 0;
    count.value -= 1;
  }

  function reset() {
    count.value ??= 0;
    count.value = null;
  }

  return (
    <div>
      <p>
        {count.value ?? "none"} {label.value ?? ""} {total.value}
      </p>
      <button type="button" onClick={() => bump(2)}>
        Bump
      </button>
      <button type="button" onClick={restart}>
        Restart
      </button>
      <button type="button" onClick={reset}>
        Reset
      </button>
    </div>
  );
}
`,
	NarrowedReads: `import { computed, defineEmits, ref, watch } from "@uxfront/unframework";

interface Member {
  id: number;
  name: string;
}

interface Draft {
  email?: string;
  tags: string[] | null;
}

export interface NarrowedReadsProps {
  owner?: Member;
  members: Member[];
}

export default function NarrowedReads({ owner, members }: NarrowedReadsProps) {
  const emit = defineEmits<{
    select: [member: Member];
    removed: [name: string];
    submitted: [email: string];
    tagged: [count: number];
    owned: [name: string];
  }>();
  const selected = ref<Member | null>(null);
  const draft = ref<Draft>({ tags: null });
  const greeting = computed(() => (owner ? \`Hello \${owner.name}\` : "Hello"));
  const chosen = computed(() => (selected.value ? selected.value.name : "none"));

  function pick(member: Member) {
    selected.value = { ...member };
  }

  function invite() {
    if (selected.value) emit("select", selected.value);
  }

  function remove() {
    if (!selected.value) return;
    const member = selected.value;
    selected.value = null;
    emit("removed", member.name);
  }

  function submit() {
    if (!draft.value.email) return;
    emit("submitted", draft.value.email);
  }

  function tag() {
    if (draft.value.tags) {
      draft.value = { ...draft.value, tags: [...draft.value.tags, "team"] };
    } else {
      draft.value = { ...draft.value, tags: ["team"] };
    }
    if (draft.value.tags) emit("tagged", draft.value.tags.length);
  }

  function later() {
    if (!owner) return;
    setTimeout(() => {
      emit("owned", owner.name);
    }, 0);
  }

  watch(selected, () => {
    if (selected.value !== null) emit("select", selected.value);
  });

  return (
    <div>
      <p>
        {greeting.value} {chosen.value}
      </p>
      {selected.value !== null ? <p title={selected.value.name}>{selected.value.name}</p> : null}
      <p>{draft.value.email ? draft.value.email.trim() : "no email"}</p>
      {members.map((member) => (
        <button
          key={member.id}
          type="button"
          aria-pressed={selected.value !== null && selected.value.id === member.id}
          onClick={() => pick(member)}
        >
          {member.name}
        </button>
      ))}
      {owner && (
        <button type="button" onClick={() => emit("owned", owner.name)}>
          {owner.name}
        </button>
      )}
      <button type="button" onClick={invite}>
        Invite
      </button>
      <button type="button" onClick={remove}>
        Remove
      </button>
      <button type="button" onClick={() => (draft.value = { ...draft.value, email: " ada@example.com " })}>
        Email
      </button>
      <button type="button" onClick={submit}>
        Send
      </button>
      <button type="button" onClick={tag}>
        Tag
      </button>
      <button type="button" onClick={later}>
        Later
      </button>
    </div>
  );
}
`,
	// Branches whose tests narrow nothing, read as everywhere else (a comparison, a value whose
	// type has no union), beside one a literal union narrows: L4 checks the plain reads.
	PlainBranches: `import { computed, ref } from "@uxfront/unframework";

type Tone = "info" | "warning";

interface Member {
  name: string;
}

export interface PlainBranchesProps {
  count: number;
  tags: string[];
  tone: Tone;
  member: Member;
}

export default function PlainBranches({ count, tags, tone, member }: PlainBranchesProps) {
  const results = ref<string[]>([]);
  const total = computed(() => results.value.length + count);
  return (
    <div>
      {count > 2 ? <p>{count.toFixed(1)} items</p> : null}
      {tags.length === 0 ? (
        <p>No tags</p>
      ) : (
        <ul>
          {tags.map((tag) => (
            <li key={tag}>{tag.toUpperCase()}</li>
          ))}
        </ul>
      )}
      {member.name === "Ada" ? <p>{member.name.trim()}</p> : null}
      {tone === "info" ? <p>{tone.toUpperCase()}</p> : null}
      {results.value.length > 0 ? <p>{results.value.join(", ")}</p> : <p>None</p>}
      {total.value > 2 ? <p>{total.value.toFixed(0)}</p> : null}
    </div>
  );
}
`,
	// Branches narrowed on state, whose \`when\` reads each signal once, and a handler inside a
	// narrowed branch, which reads the branch's accessor.
	NarrowedState: `import { defineEmits, ref } from "@uxfront/unframework";

interface User {
  name: string;
}

export interface NarrowedStateProps {
  member?: User;
}

export default function NarrowedState({ member }: NarrowedStateProps) {
  const emit = defineEmits<{ picked: [name: string] }>();
  const user = ref<User | null>(null);
  const draft = ref<string | null>(null);

  function pick(name: string) {
    user.value = { name };
    emit("picked", name);
  }

  return (
    <div>
      {user.value !== null ? <p>{user.value.name}</p> : <p>Nobody</p>}
      {draft.value !== null && <p>{draft.value.toUpperCase()}</p>}
      {member && (
        <button type="button" onClick={() => pick(member.name)}>
          {member.name}
        </button>
      )}
      <button type="button" onClick={() => (draft.value = "x")}>
        Draft
      </button>
    </div>
  );
}
`,
	// A keyed branch (its expressions narrow its value further) gives plain names, which an
	// interpolated conditional prints as \`<Show>\` (\`solid/prefer-show\`).
	KeyedNames: `export default function KeyedNames({ nick, user }: { nick?: string; user?: { name?: string } }) {
  return (
    <div>
      {nick && <p>{nick.length > 2 ? nick : "-"}</p>}
      {user && <p title={user.name ? user.name.trim() : "anon"}>{user.name ?? "anon"}</p>}
    </div>
  );
}
`,
	// Keyed for a read that only one of a test's operands makes: its else, its right side, and a
	// second value the branch carries, narrowed in, inside or beside a test that reads past the
	// first.
	KeyedOperands: `interface User {
  name: string;
  nick?: string;
}

export default function KeyedOperands({ user, owner, value, rows }: { user?: User; owner?: User; value?: string | number; rows: (string | number | null)[] }) {
  return (
    <div>
      {user && <p title={user.nick === undefined ? "none" : user.nick.trim()}>{user.name}</p>}
      {user && <p title={user.nick && user.nick.trim()}>{user.name}</p>}
      {user && value !== undefined && <i>{user.name === value ? value.trim() : "x"}</i>}
      {user && value && <i>{user.nick && typeof value === "string" ? value.trim() : "x"}</i>}
      {user && value && <i title={user.nick && typeof value === "string" ? value.trim() : "x"}>{user.name}</i>}
      {user && value && <i>{user.nick && typeof value === "string" && <b>{value.trim()}</b>}</i>}
      {user && value && <i title={user.nick === "x" ? "a" : "b"}>{typeof value === "number" ? <u>z</u> : value.trim() && owner ? <b>{owner.name}</b> : <em>r</em>}</i>}
      {user && value && <i>{user.nick ? (typeof value === "string" ? value.trim() : "x") : "y"}</i>}
      {user && value && <i title={user.nick === "x" ? "a" : "b"}>{typeof value === "string" ? value.trim() : "x"}</i>}
      <ul>
        {rows.map((row, index) => (
          <li key={index}>{row && user && <b>{user.nick && typeof row === "string" ? row.trim() : "x"}</b>}</li>
        ))}
      </ul>
    </div>
  );
}
`,
	// Composition's forms the corpus does not reach (src/composition.ts, src/models.ts): slots
	// tested in a condition and in an attribute, a required model, text models that may be
	// nullish, a `<textarea>` with a modifier, a root spread's `class`, and a `<select>`'s options
	// in a conditional and without a `value`.
	TestedSlots: `import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function TestedSlots() {
  const slots = defineSlots<{ title?(): Element; default?(): Element }>();
  return (
    <section data-filled={slots.default ? "yes" : "no"}>
      {slots.title ? <h2>{slots.title?.()}</h2> : null}
      {slots.default?.()}
    </section>
  );
}
`,
	RequiredModel: `import { defineModel } from "@uxfront/unframework";

export default function RequiredModel() {
  const text = defineModel<string>("text", { required: true });
  return (
    <button type="button" onClick={() => (text.value = text.value + "!")}>
      {text.value.length}
    </button>
  );
}
`,
	NullableFields: `import { ref } from "@uxfront/unframework";

export default function NullableFields() {
  const name = ref<string | null>(null);
  const note = ref<string>();
  const memo = ref("Buy milk");
  return (
    <form>
      <input aria-label="Name" v-model={name.value} />
      <input aria-label="Note" v-model_trim={note.value} />
      <textarea aria-label="Memo" v-model_trim={memo.value} />
    </form>
  );
}
`,
	SpreadRoot: `export default function SpreadRoot({ attrs }: { attrs: { class: string; title: string } }) {
  return <div {...attrs}>x</div>;
}
`,
	ConditionalOptions: `import { ref } from "@uxfront/unframework";

export default function ConditionalOptions({ extra }: { extra: boolean }) {
  const size = ref("l");
  const fruit = ref("pear");
  return (
    <form>
      <select aria-label="Size" v-model={size.value}>
        <option value="s">S</option>
        {extra && <option value="l">L</option>}
      </select>
      <select aria-label="Fruit" v-model={fruit.value}>
        <option>apple</option>
        <option>pear</option>
      </select>
    </form>
  );
}
`,
	// Slots a list's row tests, a tested slot the component forwards, options matched by an
	// interpolated text, options a child component renders, and a modified textarea whose model
	// may be nullish (test/composition.browser.test.ts mounts the first four).
	RowSlots: `import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function RowSlots({ items }: { items: string[] }) {
  const slots = defineSlots<{ badge?(): Element }>();
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>
          {item}
          {slots.badge ? <b>{slots.badge?.()}</b> : null}
        </li>
      ))}
    </ul>
  );
}
`,
	KeyedRows: `export interface Row {
  id: number;
  label: string;
}

export default function KeyedRows({ rows }: { rows: Row[] }) {
  return (
    <ul>
      {rows.map((row, index) => (
        <li key={row.id} data-index={index}>
          {row.label}
        </li>
      ))}
    </ul>
  );
}
`,
	// A scoped slot's props: a getter for each value that reads something, typed as the slot declares
	// it where TypeScript would not infer the type in a getter's body (src/scoped-slots.ts).
	ScopedOutlets: `import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export interface RowProps {
  size: \`\${number}px\`;
  tone: "calm" | "loud";
}

type Shape =
  | { kind: "dot"; open: boolean; size: \`\${number}px\`; radius: number }
  | { kind: "box"; open: boolean; size: \`\${number}em\`; sides?: [number, number] };

const TONE = "calm";
const BOX = "box";

export default function ScopedOutlets({ items, note }: { items: string[]; note?: string }) {
  const slots = defineSlots<{
    header?(): Element;
    row?(props: RowProps): Element;
    shape?(props: Shape): Element;
    cell?(props: {
      item: string;
      path: \`/items/\${string}\`;
      pair: [string, number];
      level: "low" | "high";
      tone: "calm" | "loud";
      hint?: \`\${string}!\`;
      wide: boolean;
      total: number;
      fixed: string;
      "data-id": string;
      sizes: number[];
      entry: { item: string };
    }): Element;
  }>();
  const width = ref(10);
  function count() {
    return items.length;
  }
  return (
    <div>
      {slots.row?.({ size: \`\${width.value}px\`, tone: TONE })}
      {slots.shape?.({ kind: "box", open: true, size: \`\${width.value}em\`, sides: [width.value, items.length] })}
      {slots.shape?.({ kind: BOX, open: true, size: width.value > 10 ? \`\${width.value}em\` : "0em" })}
      <ul>
        {items.map((item) => (
          <li key={item}>
            {slots.cell?.({
              item,
              path: \`/items/\${item}\`,
              pair: [item, width.value],
              level: width.value > 10 ? "high" : "low",
              tone: TONE,
              hint: note ? \`\${note}!\` : undefined,
              wide: slots.header ? true : false,
              total: count(),
              // Read once: it reads nothing.
              fixed: "x",
              "data-id": item,
              sizes: [1, 2],
              entry: { item },
            })}
          </li>
        ))}
      </ul>
      {!slots.header ? null : <h2>{slots.header?.()}</h2>}
      <button type="button" onClick={() => (width.value = 20)}>
        Widen
      </button>
    </div>
  );
}
`,
	// Fills of scoped slots: a pattern's names read through one parameter, by the keys they are bound
	// from, and as parameters again where a function inside an expression relies on what the
	// expression narrows.
	ScopedFills: `import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export function Shelf({ books }: { books: string[] }) {
  const slots = defineSlots<{
    book?(props: { book: string; tip?: { text: string }; tags: string[]; "data-id": string }): Element;
    empty?(props: { count: number }): Element;
  }>();
  return (
    <div>
      {books.map((book) => (
        <p key={book}>
          {slots.book?.({ book, tip: { text: book }, tags: books, "data-id": book })}
        </p>
      ))}
      {slots.empty?.({ count: books.length })}
    </div>
  );
}

export default function ScopedFills({ books }: { books: string[] }) {
  const last = ref("");
  function pick(book: string) {
    last.value = book;
  }
  return (
    <section>
      <Shelf books={books}>
        {{
          book: ({ book, tip, tags, "data-id": id }) => (
            <button type="button" id={id} title={tip ? tags.map((tag) => tag + tip.text).join() : "none"} onClick={() => pick(book)}>
              {book} {tip ? <em>{tip.text}</em> : null}
              {tip && tags.some((tag) => tag === tip.text) ? <b>{tip.text}</b> : null}
              {tip === undefined ? <i>None</i> : tags.some((tag) => tag === tip.text) ? <u>{tip.text}</u> : <s>{tip.text}</s>}
              {tags.map((tag) => tag + book).join()}
              <Shelf books={tags}>
                {{ book: ({ book: inner }) => <i>{inner + book}</i> }}
              </Shelf>
            </button>
          ),
          empty: ({ count }) => <b>None</b>,
        }}
      </Shelf>
      <Shelf books={books}>
        {{ book: (entry) => <i>{entry.book}</i>, empty: ({ count }) => <b>{count}</b> }}
      </Shelf>
      <output>{last.value}</output>
    </section>
  );
}
`,
	// `ScopedFills`' child, whose output its own imports.
	Shelf: `import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export function Shelf({ books }: { books: string[] }) {
  const slots = defineSlots<{
    book?(props: { book: string; tip?: { text: string }; tags: string[]; "data-id": string }): Element;
    empty?(props: { count: number }): Element;
  }>();
  return (
    <div>
      {books.map((book) => (
        <p key={book}>
          {slots.book?.({ book, tip: { text: book }, tags: books, "data-id": book })}
        </p>
      ))}
      {slots.empty?.({ count: books.length })}
    </div>
  );
}
`,
	// A component a native app gives a fill it writes by hand (test/composition.browser.test.ts).
	ScopedRows: `import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function ScopedRows() {
  const slots = defineSlots<{ row?(props: { row: { id: string; name: string } }): Element }>();
  const rows = ref([
    { id: "x", name: "Xray" },
    { id: "y", name: "Yankee" },
  ]);
  return (
    <div>
      <ul>
        {rows.value.map((row) => (
          <li key={row.id}>{slots.row?.({ row })}</li>
        ))}
      </ul>
      <button type="button" onClick={() => (rows.value = rows.value.map((row) => (row.id === "x" ? { id: "x", name: "Xenon" } : row)))}>
        Rename
      </button>
    </div>
  );
}
`,
	ForwardedSlot: `import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function ForwardedSlot({ depth }: { depth: number }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <div data-filled={slots.default ? "yes" : "no"}>
      {depth > 0 ? (
        <ForwardedSlot depth={depth - 1}>{{ default: slots.default }}</ForwardedSlot>
      ) : null}
    </div>
  );
}
`,
	OptionText: `import { ref } from "@uxfront/unframework";

export default function OptionText({ unit }: { unit: string }) {
  const amount = ref("2 kg");
  return (
    <select aria-label="Amount" v-model={amount.value}>
      <option>  1 {unit}</option>
      <option>  2 {unit} </option>
    </select>
  );
}
`,
	SelectRows: `import { ref } from "@uxfront/unframework";

export default function SelectRows({ values }: { values: string[] }) {
  const size = ref("y");
  return (
    <select aria-label="Size" v-model={size.value}>
      {values.map((value) => (
        <SelectRow key={value} value={value} />
      ))}
    </select>
  );
}

function SelectRow({ value }: { value: string }) {
  return <option value={value}>{value}</option>;
}
`,
	// A parent that writes its child's prop, then awaits `nextTick()`: the child's watcher of the
	// prop has run by then, as on Vue, though the child's scheduler only learns of the write when
	// Solid flushes it (test/behaviour.browser.test.ts mounts it).
	TickParent: `import { defineEmits, nextTick, ref, watch } from "@uxfront/unframework";

export default function TickParent() {
  const emit = defineEmits<{ checked: [seen: number] }>();
  const count = ref(0);
  const seen = ref(0);

  async function bump() {
    count.value++;
    await nextTick();
    emit("checked", seen.value);
  }

  return (
    <div>
      <TickChild count={count.value} onSeen={(value: number) => (seen.value = value)} />
      <button type="button" onClick={bump}>
        Bump
      </button>
    </div>
  );
}

function TickChild({ count }: { count: number }) {
  const emit = defineEmits<{ seen: [value: number] }>();
  watch(
    () => count,
    (value) => emit("seen", value),
  );
  return <output>{count}</output>;
}
`,
	// TickParent's child, as its own output file imports it.
	TickChild: `import { defineEmits, watch } from "@uxfront/unframework";

export function TickChild({ count }: { count: number }) {
  const emit = defineEmits<{ seen: [value: number] }>();
  watch(
    () => count,
    (value) => emit("seen", value),
  );
  return <output>{count}</output>;
}
`,
	// SelectRows's child, as its own output file imports it.
	SelectRow: `export function SelectRow({ value }: { value: string }) {
  return <option value={value}>{value}</option>;
}
`,
	NullableArea: `import { ref } from "@uxfront/unframework";

export default function NullableArea() {
  const note = ref<string>();
  return <textarea aria-label="Note" v-model_trim={note.value} />;
}
`,
	// A number field that recasts its text once it changes, and a `<select>` whose state matches
	// none of its options, as Vue's `vModelText` and `vModelSelect` do
	// (test/composition.browser.test.ts mounts both).
	NumberText: `import { ref } from "@uxfront/unframework";

export default function NumberText() {
  const weight = ref(1);
  return <input aria-label="Weight" v-model_number={weight.value} />;
}
`,
	UnmatchedSelect: `import { ref } from "@uxfront/unframework";

export default function UnmatchedSelect() {
  const size = ref("xl");
  return (
    <form>
      <select aria-label="Size" v-model={size.value}>
        <option value="s">S</option>
        <option value="m">M</option>
      </select>
      <button type="button" onClick={() => (size.value = "m")}>
        M
      </button>
      <button type="button" onClick={() => (size.value = "xs")}>
        XS
      </button>
    </form>
  );
}
`,
	// A `<select>` whose selected option leaves its list while the state stays
	// (test/composition.browser.test.ts mounts it).
	ListedSelect: `import { ref } from "@uxfront/unframework";

export default function ListedSelect() {
  const size = ref("m");
  const sizes = ref(["s", "m", "l"]);
  return (
    <form>
      <select aria-label="Size" v-model={size.value}>
        {sizes.value.map((each) => (
          <option key={each} value={each}>
            {each}
          </option>
        ))}
      </select>
      <button type="button" onClick={() => (sizes.value = ["s", "l"])}>
        Drop M
      </button>
    </form>
  );
}
`,
	// A template ref beside a `v-model` that needs the element's `ref` too: one `ref` callback.
	TemplateRefModel: `import { ref, useTemplateRef } from "@uxfront/unframework";

export default function TemplateRefModel() {
  const box = useTemplateRef<HTMLInputElement>();
  const name = ref("");
  return (
    <form>
      <input aria-label="Name" ref={box} v-model_trim={name.value} />
      <button type="button" onClick={() => box.value?.focus()}>
        Edit
      </button>
    </form>
  );
}
`,
	RefSelect: `import { ref, useTemplateRef } from "@uxfront/unframework";

export default function RefSelect({ values }: { values: string[] }) {
  const field = useTemplateRef<HTMLSelectElement>();
  const size = ref("y");
  return (
    <form>
      <select aria-label="Size" ref={field} v-model={size.value}>
        {values.map((value) => (
          <SelectRow key={value} value={value} />
        ))}
      </select>
      <button type="button" onClick={() => field.value?.focus()}>
        Pick
      </button>
    </form>
  );
}

function SelectRow({ value }: { value: string }) {
  return <option value={value}>{value}</option>;
}
`,
	RefMarkedSelect: `import { ref, useTemplateRef } from "@uxfront/unframework";

export default function RefMarkedSelect() {
  const field = useTemplateRef<HTMLSelectElement>();
  const size = ref("xl");
  return (
    <form>
      <select aria-label="Size" ref={field} v-model={size.value}>
        <option value="s">S</option>
        <option value="m">M</option>
      </select>
      <button type="button" onClick={() => field.value?.focus()}>
        Pick
      </button>
    </form>
  );
}
`,
	// What falls through (ADR-0118): a root with a declared prop named like an attribute, a
	// declared event named like a DOM one, its own listeners, a template ref and a model's listener;
	// a rest spread on an inner element with a listener and a class of its own; and a root
	// without fallthrough whose own `ref` callback hands the consumer's the element too.
	FallthroughChip: `import { defineEmits, ref, useTemplateRef } from "@uxfront/unframework";

export default function FallthroughChip({ title, label }: { title: string; label: string }) {
  const emit = defineEmits<{ click: [label: string]; pick: [] }>();
  const chip = useTemplateRef<HTMLButtonElement>();
  const pressed = ref(false);
  function press() {
    pressed.value = !pressed.value;
    chip.value?.focus();
  }
  return (
    <button
      ref={chip}
      type="button"
      class="chip"
      aria-pressed={pressed.value}
      onClick={() => emit("click", label)}
      onKeydown={(event) => {
        if (event.key !== "Enter") return;
        press();
      }}
      onFocus={press}
    >
      {title}
    </button>
  );
}
`,
	FallthroughField: `import { defineOptions, ref } from "@uxfront/unframework";

export default function FallthroughField({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  const text = ref("");
  const focused = ref(0);
  return (
    <label class="field">
      {label}
      <input
        {...rest}
        class="control"
        v-model={text.value}
        onFocus={() => focused.value++}
      />
    </label>
  );
}
`,
	// A consumer of a child that exposes nothing: its ref holds the child's root, and the
	// attributes and listeners the child does not declare type-check against that root's.
	FallthroughForm: `import { ref, useTemplateRef } from "@uxfront/unframework";

export default function FallthroughForm() {
  const name = useTemplateRef<HTMLInputElement>();
  const keys = ref(0);
  return (
    <form>
      <FallthroughInput
        ref={name}
        label="Name"
        id="name"
        aria-describedby="hint"
        title="Your name"
        onKeydown={() => keys.value++}
        onClick={() => name.value?.select()}
      />
      <p id="hint">Keys: {keys.value}</p>
    </form>
  );
}

function FallthroughInput({ label }: { label: string }) {
  return <input aria-label={label} onKeydown={(event) => event.stopPropagation()} />;
}
`,
	// FallthroughForm's child, as its own output file imports it.
	FallthroughInput: `export function FallthroughInput({ label }: { label: string }) {
  return <input aria-label={label} onKeydown={(event) => event.stopPropagation()} />;
}
`,
	FallthroughRoot: `import { defineOptions, onMounted, useTemplateRef } from "@uxfront/unframework";

export default function FallthroughRoot({ label }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  const field = useTemplateRef<HTMLInputElement>();
  onMounted(() => field.value?.select());
  return <input ref={field} aria-label={label} />;
}
`,
	// A `v-model` beside listeners of its element's own of the same event (ADR-0146): the write
	// comes first in each (test/behaviour.browser.test.ts mounts them).
	BoundListeners: `import { defineEmits, ref, useTemplateRef } from "@uxfront/unframework";

const YEARLY = "yearly";

export default function BoundListeners() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const field = useTemplateRef<HTMLInputElement>();
  const city = ref("");
  const street = ref("");
  const amount = ref(1);
  const drinks = ref<string[]>([]);
  const sizes = ref<string[]>([]);
  const agreed = ref(false);
  const plan = ref("monthly");
  return (
    <form>
      <input
        aria-label="City"
        v-model_lazy={city.value}
        onChange={() => emit("heard", \`city \${city.value}\`)}
      />
      <input
        ref={field}
        aria-label="Street"
        v-model_lazy={street.value}
        onChange={() => emit("heard", \`street \${street.value} \${field.value?.value}\`)}
      />
      <input
        aria-label="Amount"
        v-model_number={amount.value}
        onChange={(event) => {
          const input = event.currentTarget as HTMLInputElement;
          emit("heard", \`amount \${amount.value} \${input.value}\`);
        }}
      />
      <input
        type="checkbox"
        aria-label="Tea"
        value="tea"
        v-model={drinks.value}
        onChange={() => {
          const event = "drinks";
          const toggle = drinks.value.join("+");
          emit("heard", \`\${event} \${toggle}\`);
        }}
      />
      <select
        multiple
        aria-label="Sizes"
        v-model={sizes.value}
        onChange={() => emit("heard", \`sizes \${sizes.value.join("+")}\`)}
      >
        <option value="s">Small</option>
        <option value="l">Large</option>
      </select>
      <input
        type="checkbox"
        aria-label="Agree"
        v-model={agreed.value}
        onChange={() => emit("heard", \`agreed \${agreed.value}\`)}
        onChangeCapture={() => emit("heard", \`capture \${agreed.value}\`)}
      />
      <input
        type="radio"
        aria-label="Yearly"
        value={YEARLY}
        v-model={plan.value}
        onChange={() => {
          const YEARLY = "shadowed";
          emit("heard", \`plan \${plan.value} \${YEARLY}\`);
        }}
      />
    </form>
  );
}
`,
	// Fields whose text is not their model's while the user types, as another attribute changes at
	// each key, and two whose own listener writes the model back.
	TypedDrafts: `import { ref } from "@uxfront/unframework";

export default function TypedDrafts() {
  const keys = ref(0);
  const due = ref("");
  const site = ref("");
  const start = ref("");
  const month = ref("");
  const week = ref("");
  const slot = ref("");
  const email = ref("");
  const balance = ref<number | string>("");
  const tag = ref("");
  const note = ref<string | null>(null);
  function count() {
    keys.value += 1;
  }
  return (
    <form>
      <input aria-label="Due" type="date" v-model={due.value} data-keys={keys.value} onKeyup={count} />
      <input aria-label="Site" type="url" v-model={site.value} data-keys={keys.value} onKeyup={count} />
      <input aria-label="Start" type="time" v-model={start.value} data-keys={keys.value} onKeyup={count} />
      <input aria-label="Month" type="month" v-model={month.value} data-keys={keys.value} onKeyup={count} />
      <input aria-label="Week" type="week" v-model={week.value} data-keys={keys.value} onKeyup={count} />
      <input aria-label="Slot" type="datetime-local" v-model={slot.value} data-keys={keys.value} onKeyup={count} />
      <input aria-label="Email" type="email" v-model={email.value} data-keys={keys.value} onKeyup={count} />
      <input aria-label="Balance" type="number" v-model={balance.value} data-keys={keys.value} onKeyup={count} />
      <input
        aria-label="Tag"
        v-model={tag.value}
        onInput={() => {
          tag.value = "";
        }}
      />
      <textarea
        aria-label="Note"
        v-model={note.value}
        onInput={() => {
          note.value = null;
        }}
      />
    </form>
  );
}
`,
	// A branch's root, which spreads the scope attributes its styled parents pass.
	TypedBranch: `import { ref } from "@uxfront/unframework";

export default function TypedBranch({ locked }: { locked?: boolean }) {
  const keys = ref(0);
  const code = ref("uf");
  return (
    <>
      {locked ? (
        <p>{code.value}</p>
      ) : (
        <input
          aria-label="Code"
          v-model_lazy={code.value}
          data-keys={keys.value}
          onKeyup={() => (keys.value += 1)}
        />
      )}
    </>
  );
}
`,
	// The same on the component's root, where the consumer's attributes are spread.
	TypedRoot: `import { defineModel } from "@uxfront/unframework";

export default function TypedRoot() {
  const value = defineModel<string>("value", { default: "2024-02-05" });
  return <input aria-label="Field" type="date" v-model={value.value} />;
}
`,
	// The same on the component's root, where the consumer's listener comes last.
	BoundLazyRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function BoundLazyRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const text = ref("");
  return (
    <input
      aria-label="Field"
      v-model_lazy={text.value}
      onChange={() => emit("heard", \`own \${text.value}\`)}
    />
  );
}
`,
	// With no listener of its own, the write still comes first (the `title` shows it), alone and
	// beside a template ref.
	BoundQuietRoot: `import { ref } from "@uxfront/unframework";

export default function BoundQuietRoot() {
  const text = ref("");
  return <input aria-label="Field" v-model_lazy={text.value} title={text.value} />;
}
`,
	BoundHeldRoot: `import { onMounted, ref, useTemplateRef } from "@uxfront/unframework";

export default function BoundHeldRoot() {
  const text = ref("");
  const field = useTemplateRef<HTMLInputElement>();
  onMounted(() => field.value?.focus());
  return <input ref={field} aria-label="Field" v-model_lazy={text.value} title={text.value} />;
}
`,
	// Plain text roots `modelText` binds (ADR-0148): one whose own listener writes the model back, and
	// one of a type whose text its `value` may not hold.
	BoundBackRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function BoundBackRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const text = ref("");
  return (
    <input
      aria-label="Field"
      v-model={text.value}
      title={text.value}
      onInput={() => {
        emit("heard", \`own \${text.value}\`);
        text.value = text.value.toUpperCase();
      }}
    />
  );
}
`,
	BoundEmailRoot: `import { ref } from "@uxfront/unframework";

export default function BoundEmailRoot() {
  const text = ref("");
  return <input type="email" aria-label="Field" v-model={text.value} title={text.value} />;
}
`,
	BoundTextRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function BoundTextRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const text = ref("");
  return (
    <input
      aria-label="Field"
      v-model={text.value}
      onInput={() => emit("heard", \`own \${text.value}\`)}
    />
  );
}
`,
	BoundPairRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function BoundPairRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const on = ref(false);
  return (
    <input
      type="checkbox"
      aria-label="Field"
      v-model={on.value}
      onChange={() => emit("heard", \`own \${on.value}\`)}
      onChangeOnce={() => emit("heard", \`once \${on.value}\`)}
    />
  );
}
`,
	BoundEarlyRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function BoundEarlyRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const on = ref(false);
  return (
    <input
      type="checkbox"
      aria-label="Field"
      v-model={on.value}
      onChange={() => {
        emit("heard", \`own \${on.value}\`);
        if (on.value) return;
        emit("heard", "off");
      }}
    />
  );
}
`,
	// The corpus mounts this shape (models/own-listeners): its output leaves the promise unawaited,
	// which the repo's lint reports in a fixture.
	BoundAsyncRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function BoundAsyncRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const on = ref(false);
  return (
    <input
      type="checkbox"
      aria-label="Field"
      v-model={on.value}
      onChange={async () => {
        emit("heard", \`own \${on.value}\`);
        await Promise.resolve();
      }}
    />
  );
}
`,
	// The element that takes the props' rest, inside another root.
	BoundRest: `import { defineEmits, defineOptions, ref } from "@uxfront/unframework";

export default function BoundRest({ label, ...rest }: { label: string }) {
  defineOptions({ inheritAttrs: false });
  const emit = defineEmits<{ heard: [line: string] }>();
  const on = ref(false);
  return (
    <label>
      <input
        type="checkbox"
        v-model={on.value}
        onChange={() => emit("heard", \`own \${on.value}\`)}
        {...rest}
      />
      {label}
    </label>
  );
}
`,
	// A `change` the component declares is its own event: no consumer's listener of the DOM's.
	BoundEmitRoot: `import { defineEmits, ref } from "@uxfront/unframework";

export default function BoundEmitRoot() {
  const emit = defineEmits<{ change: [value: string] }>();
  const text = ref("");
  return (
    <input
      aria-label="Field"
      v-model_lazy={text.value}
      onChange={() => emit("change", text.value)}
    />
  );
}
`,
	// Two listeners of one native event on a root, with no `v-model`.
	PairRoot: `import { defineEmits } from "@uxfront/unframework";

export default function PairRoot() {
  const emit = defineEmits<{ heard: [line: string] }>();
  return (
    <input
      type="checkbox"
      aria-label="Field"
      onChange={() => emit("heard", "own")}
      onChangeOnce={() => emit("heard", "once")}
    />
  );
}
`,
	// Controls whose model code writes back within their own event: their own listener, one around
	// them, a wrapper's event, a native listener on a wrapper, and a consumer's (test/behaviour.browser.test.ts mounts it).
	WrittenBack: `import { defineEmits, defineModel, defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function WrittenBack() {
  const terms = ref(false);
  const dish = ref("soup");
  const seat = ref("aisle");
  const guest = ref("");
  const note = ref("");
  const remark = ref("");
  const size = ref("small");
  const story = ref("");
  const city = ref("");
  const drinks = ref<string[]>([]);
  const topics = ref<string[]>(["news"]);
  const memo = ref("");
  const course = ref("main");

  function refuse() {
    drinks.value = [];
  }

  return (
    <section>
      <input type="checkbox" aria-label="Terms" v-model={terms.value} onChange={() => { terms.value = false; }} />
      <input type="radio" name="dish" value="soup" aria-label="Soup" v-model={dish.value} />
      <input type="radio" name="dish" value="salad" aria-label="Salad" v-model={dish.value} onChange={() => { dish.value = "soup"; }} />
      <select aria-label="Seat" v-model={seat.value} onChange={() => { seat.value = "aisle"; }}>
        <option value="aisle">Aisle</option>
        <option value="window">Window</option>
      </select>
      <WrittenField v-model:value={guest.value} onInput={() => { guest.value = ""; }} />
      <div onInput={() => { note.value = ""; }}>
        <input aria-label="Note" v-model={note.value} />
      </div>
      <WrittenFrame onEdited={() => { remark.value = ""; }}>
        <input aria-label="Remark" v-model={remark.value} />
      </WrittenFrame>
      <div onChange={() => { size.value = "small"; }}>
        <select aria-label="Size" v-model={size.value}>
          <option value="small">Small</option>
          <option value="large">Large</option>
        </select>
      </div>
      <div onInput={() => { story.value = ""; }}>
        <textarea aria-label="Story" v-model={story.value} />
      </div>
      <div onChange={() => { city.value = ""; }}>
        <input aria-label="City" v-model_lazy={city.value} />
      </div>
      <input type="checkbox" value="tea" aria-label="Tea" v-model={drinks.value} onChange={refuse} />
      <select multiple aria-label="Topics" v-model={topics.value} onChange={() => { topics.value = ["news"]; }}>
        <option value="news">News</option>
        <option value="offers">Offers</option>
      </select>
      <WrittenFrame onInput={() => { memo.value = ""; }}>
        <input aria-label="Memo" v-model={memo.value} />
      </WrittenFrame>
      <WrittenFrame onChange={() => { course.value = "main"; }}>
        <select aria-label="Course" v-model={course.value}>
          <option value="main">Main</option>
          <option value="dessert">Dessert</option>
        </select>
      </WrittenFrame>
      <output>
        {[terms.value, dish.value, seat.value, guest.value, note.value, remark.value, size.value, story.value, city.value, drinks.value.join(), topics.value.join(), memo.value, course.value].join("|")}
      </output>
    </section>
  );
}

function WrittenFrame() {
  const emit = defineEmits<{ edited: [] }>();
  const slots = defineSlots<{ default?(): Element }>();
  return <div onInput={() => emit("edited")}>{slots.default?.()}</div>;
}

function WrittenField() {
  const value = defineModel<string>("value", { default: "" });
  return <input aria-label="Guest" v-model={value.value} />;
}
`,
	// WrittenBack's children, as their own output files import them.
	WrittenFrame: `import { defineEmits, defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export function WrittenFrame() {
  const emit = defineEmits<{ edited: [] }>();
  const slots = defineSlots<{ default?(): Element }>();
  return <div onInput={() => emit("edited")}>{slots.default?.()}</div>;
}
`,
	WrittenField: `import { defineModel } from "@uxfront/unframework";

export function WrittenField() {
  const value = defineModel<string>("value", { default: "" });
  return <input aria-label="Guest" v-model={value.value} />;
}
`,
};

// The preview's shell (ADR-0088): one page, served by a plain HTTP server, that lists the examples
// and the components and shows the selection in one labelled iframe per target, each from that
// target's own server. It sends each frame the selection and the props over `postMessage`, and
// takes answers only from those frames, at their origins. The page is static: the catalogue is
// written into it as JSON, and its script is the function below, so no build serves it, and a
// static preview writes it as its `index.html`, with each frame's page at a relative URL (ADR-0111).
// With a reference by URL, the page reads that preview's index each time it loads, and adds its
// entries and frames to those it has (ADR-0183).
import { createServer } from "node:http";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import type { PreviewCatalogue } from "./catalogue.ts";
import { composeKit } from "./compose.ts";
import type { PreviewSource } from "./compose.ts";
import type { ExampleControlGroup } from "./instrument.ts";
import { LOAD_RULES, loadIndex } from "./load-index.ts";
import type { LoadedIndex, LoadRules, RemoteReference } from "./load-index.ts";
import { controlKit, controlStyles, PALETTE } from "./panel.ts";
import type { ControlKit } from "./panel.ts";
import { indexReader } from "./preview-index.ts";
import {
	EMBED_FILE,
	EXAMPLE_PARAM,
	LOAD_PARAM,
	PREVIEW_MESSAGE,
	TARGET_PARAM,
	UNLISTED_VIEW,
	VIEW_PARAM,
} from "./protocol.ts";
import { PREVIEW_HOST } from "./servers.ts";
import { allowsShell } from "./shells.ts";

/**
 * What the shell page is given: each frame page's URL and the catalogue, without file paths. A
 * frame's URL is absolute in development, on its target's server, and relative to the shell in a
 * static preview, where every frame shares the shell's origin.
 */
export interface ShellData {
	frames: Array<{
		target: string;
		src: string;
		/** The caption, when it isn't the target alone: two previews may share one (ADR-0180). */
		label?: string;
		/** The reference by URL it comes from, by name, whose host may be down (ADR-0180). */
		reference?: string;
		/** What the frame does for this page: examples as written, or nothing it can trust (ADR-0183). */
		view?: "limited" | "outdated";
		/** The keys of the entries its preview has, when it lacks some of the page's (ADR-0180). */
		entries?: Array<string>;
	}>;
	/** In the catalogue's order, with the metadata of ADR-0110. */
	examples: Array<{
		key: string;
		id: string;
		category: Array<string>;
		title: string;
		description?: string;
		order?: number;
		/** Its controls, by component (ADR-0113): none for one the preview serves as written. */
		controls: Array<ExampleControlGroup>;
	}>;
	components: Array<{
		key: string;
		id: string;
		name: string;
		controls: PreviewCatalogue["components"][number]["controls"];
		uncontrolled: PreviewCatalogue["components"][number]["uncontrolled"];
	}>;
}

/**
 * What the page is given: its data, or with a reference by URL, the previews it joins itself, in
 * order, whose references it reads as it loads (ADR-0183).
 */
export type ShellPageData = ShellData | { sources: Array<PreviewSource | RemoteReference> };

/** The shell's data, from the catalogue and the frame pages' URLs. */
export function shellData(
	catalogue: PreviewCatalogue,
	frames: ReadonlyArray<{ target: string; src: string }>,
): ShellData {
	return {
		frames: frames.map(({ target, src }) => ({ target, src })),
		examples: catalogue.examples.map(
			({ key, id, category, title, description, order, controls }) => ({
				key,
				id,
				category,
				title,
				...(description === undefined ? {} : { description }),
				...(order === undefined ? {} : { order }),
				controls,
			}),
		),
		components: catalogue.components.map(({ key, id, name, controls, uncontrolled }) => ({
			key,
			id,
			name,
			controls,
			uncontrolled,
		})),
	};
}

/** JSON safe inside a `<script>` element: no `</script>` or `<!--` can close it. */
export function scriptJson(value: unknown): string {
	return JSON.stringify(value)
		.replaceAll("<", String.raw`\u003c`)
		.replaceAll("\u2028", String.raw`\u2028`)
		.replaceAll("\u2029", String.raw`\u2029`);
}

/** Where the shell keeps the reader's theme, when they chose one over their system's. */
const THEME_KEY = "unframework-preview-theme";

/** Where the shell keeps its controls pane collapsed, once the reader collapsed it (ADR-0141). */
const CONTROLS_KEY = "unframework-preview-controls";

/** How long a reference's frame may take to say it is ready before the page says it's silent. */
const READY_TIMEOUT_MS = 30_000;

/** Where the shell's three columns stack, and its controls pane moves below the canvas. */
const NARROW = "(max-width: 56rem)";

/**
 * The shell's styles: a sidebar, the canvas and the controls panel, in dense type with quiet
 * borders and one accent. Light and dark follow `prefers-color-scheme` through `light-dark()`,
 * and `data-theme` on the root pins one when the reader chose it.
 */
const SHELL_STYLES = `
:root {
  color-scheme: light dark;
${PALETTE}  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"] { color-scheme: dark; }
* { box-sizing: border-box; }
body {
  margin: 0; height: 100vh; display: grid; background: var(--bg); color: var(--fg);
  grid-template-columns: 15rem minmax(0, 1fr) 19rem;
}
:root[data-controls="collapsed"] body { grid-template-columns: 15rem minmax(0, 1fr) 36px; }
button, input, select { font: inherit; color: inherit; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.visually-hidden {
  position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;
}
kbd {
  font: 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace; padding: 2px 4px; color: var(--muted);
  border: 1px solid var(--line-strong); border-radius: 3px; background: var(--raised);
}
.quiet {
  border: 1px solid transparent; background: none; border-radius: 4px; padding: 2px 6px; cursor: pointer; color: var(--muted);
}
.quiet:hover { background: var(--hover); color: var(--fg); }
.icon { display: grid; place-items: center; width: 26px; height: 26px; padding: 0; }
.icon svg { width: 16px; height: 16px; }
.icon[aria-pressed="true"] { color: var(--accent); }

/* Sidebar */
nav { display: flex; flex-direction: column; min-height: 0; background: var(--panel); border-inline-end: 1px solid var(--line); }
.brand { display: flex; align-items: center; gap: 4px; padding: 10px 10px 6px 14px; }
.brand p { margin: 0; font-weight: 600; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.brand p span { color: var(--muted); font-weight: 400; }
.filter { position: relative; margin: 4px 10px 8px; }
.filter input {
  width: 100%; padding: 4px 28px 4px 8px; border: 1px solid var(--line-strong); border-radius: 5px; background: var(--raised);
}
.filter input::placeholder { color: var(--muted); }
.filter kbd { position: absolute; inset-inline-end: 6px; top: 50%; translate: 0 -50%; pointer-events: none; }
.trees { flex: 1; overflow: auto; padding: 0 6px 10px; }
.trees h2 { margin: 12px 8px 2px; font-size: 11px; font-weight: 600; color: var(--muted); }
.trees h2[hidden] { display: none; }
[role="tree"], [role="group"] { list-style: none; margin: 0; padding: 0; }
[role="treeitem"] { cursor: pointer; }
[role="treeitem"]:focus-visible { outline-offset: -2px; border-radius: 4px; }
.row {
  display: flex; align-items: center; gap: 4px; min-height: 24px; border-radius: 4px; white-space: nowrap;
  padding-inline: calc(var(--depth, 0) * 12px + 6px) 6px;
}
.row:hover { background: var(--hover); }
.row span:last-child { overflow: hidden; text-overflow: ellipsis; }
[aria-selected="true"] > .row { background: var(--selected); color: var(--fg); font-weight: 500; }
.chevron { flex: none; width: 12px; height: 12px; color: var(--muted); }
.leaf .chevron { visibility: hidden; }
[aria-expanded="false"] > .row .chevron { rotate: -90deg; }
[aria-expanded="false"] > [role="group"] { display: none; }
[role="treeitem"][hidden] { display: none; }
.empty { margin: 8px; color: var(--muted); }
.foot { display: flex; padding: 6px 8px; border-top: 1px solid var(--line); }

/* Canvas */
main { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.head { display: flex; gap: 12px 24px; align-items: end; flex-wrap: wrap; padding: 14px 20px 12px; border-bottom: 1px solid var(--line); }
.title { flex: 1 1 18rem; min-width: 0; }
.trail { margin: 0 0 2px; color: var(--muted); overflow-wrap: anywhere; }
h1 { margin: 0; font-size: 18px; line-height: 1.3; font-weight: 600; overflow-wrap: anywhere; }
.description { margin: 4px 0 0; max-width: 70ch; color: var(--muted); }
.description[hidden] { display: none; }
.view { display: flex; flex-wrap: wrap; gap: 2px; border: 0; margin: 0; padding: 0; min-width: 0; }
.view[hidden] { display: none; }
.view legend { float: left; padding: 0; margin-inline-end: 8px; line-height: 24px; color: var(--muted); }
.view label {
  position: relative; padding: 2px 8px; border: 1px solid var(--line-strong); border-radius: 4px; cursor: pointer; background: var(--raised);
}
.view input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
.view label:has(input:checked) { background: var(--selected); border-color: var(--accent); color: var(--fg); }
.view label:has(input:focus-visible) { outline: 2px solid var(--accent); outline-offset: 1px; }
.references { flex: none; padding: 10px 20px; border-bottom: 1px solid var(--line); background: var(--panel); color: var(--failed); overflow-wrap: anywhere; }
.references p { margin: 0; max-width: 90ch; }
.references p + p { margin-top: 4px; }
.references [data-note] { color: var(--fg); }
.loading { flex: none; margin: 0; padding: 10px 20px; border-bottom: 1px solid var(--line); background: var(--panel); color: var(--muted); overflow-wrap: anywhere; }
.loading[hidden] { display: none; }
.frames {
  flex: 1; overflow: auto; padding: 16px 20px; display: grid; gap: 12px; align-content: start;
  grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
}
.frames[data-view="one"] { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); align-content: stretch; }
figure { margin: 0; display: flex; flex-direction: column; min-height: 0; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; background: var(--raised); }
figure[hidden] { display: none; }
figcaption { display: flex; justify-content: space-between; gap: 8px; padding: 4px 10px; border-bottom: 1px solid var(--line); background: var(--panel); }
figcaption span { font-weight: 500; }
figcaption a { flex: none; margin-inline-end: auto; color: var(--muted); white-space: nowrap; text-underline-offset: 2px; }
figcaption a:hover { color: var(--fg); }
figcaption output { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); min-width: 0; overflow-wrap: anywhere; }
figcaption output::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--line-strong); }
figcaption output[data-state="rendered"]::before { background: var(--ok); }
figcaption output[data-state="failed"] { color: var(--failed); }
figcaption output[data-state="failed"]::before { background: var(--failed); }
/* What the frame last showed is another entry's. */
figure:has(output[data-state="absent"]) iframe { visibility: hidden; }
.instead { margin: 0; padding: 16px 20px; }
iframe { display: block; width: 100%; height: 14rem; border: 0; resize: vertical; background: #ffffff; color-scheme: light; }
.frames[data-view="one"] iframe { flex: 1; height: auto; resize: none; }

/* Controls panel */
${controlStyles(`not ${NARROW}`)}
/* Shortcuts */
dialog {
  border: 1px solid var(--line-strong); border-radius: 8px; padding: 16px 18px; min-width: 20rem;
  background: var(--raised); color: var(--fg); box-shadow: 0 12px 32px rgb(0 0 0 / 0.18);
}
dialog::backdrop { background: rgb(0 0 0 / 0.3); }
dialog h2 { margin: 0 0 10px; font-size: 14px; }
dialog dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; margin: 0 0 14px; }
dialog dt { white-space: nowrap; }
dialog dd { margin: 0; color: var(--muted); }
dialog form { text-align: end; }
dialog button { padding: 3px 10px; border: 1px solid var(--line-strong); border-radius: 5px; background: var(--panel); cursor: pointer; }

@media (prefers-reduced-motion: no-preference) {
  .chevron { transition: rotate 120ms ease-out; }
  body { transition: grid-template-columns 160ms ease-out; }
}
/* A narrow window stacks the three: the sidebar, the canvas, then the controls, as a bottom pane. */
@media ${NARROW} {
  body, :root[data-controls="collapsed"] body { height: auto; min-height: 100vh; grid-template-columns: minmax(0, 1fr); }
  nav { max-height: 45vh; border-inline-end: 0; border-bottom: 1px solid var(--line); }
  .frames { overflow: visible; grid-template-columns: minmax(0, 1fr); }
  .frames[data-view="one"] iframe { height: 24rem; flex: none; }
}
`;

/** The shell page. */
export function shellPage(data: ShellPageData): string {
	// A preview of one target opens on the view that fills the canvas, written into the page so
	// nothing moves once its script runs, and has no switch, since a choice of one is none.
	// A page that still has references to read can't tell yet, so its script decides.
	const single = "frames" in data && data.frames.length === 1;
	const constants = {
		message: PREVIEW_MESSAGE,
		themeKey: THEME_KEY,
		controlsKey: CONTROLS_KEY,
		embed: { file: EMBED_FILE, example: EXAMPLE_PARAM, target: TARGET_PARAM },
		frame: { load: LOAD_PARAM, view: VIEW_PARAM, unlisted: UNLISTED_VIEW },
		readyTimeout: READY_TIMEOUT_MS,
		index: LOAD_RULES,
	};
	const chevron = `<svg class="chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
	return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>unframework preview</title>
    <script>try{const r=document.documentElement,t=localStorage.getItem(${scriptJson(THEME_KEY)});if(t==="light"||t==="dark")r.dataset.theme=t;if(localStorage.getItem(${scriptJson(CONTROLS_KEY)})==="collapsed")r.dataset.controls="collapsed"}catch{}</script>
    <style>${SHELL_STYLES}</style>
  </head>
  <body>
    <nav aria-label="Catalogue">
      <div class="brand">
        <p>unframework <span>preview</span></p>
        <button type="button" class="quiet icon" data-uf-theme aria-pressed="false" title="Dark theme">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
          <span class="visually-hidden">Dark theme</span>
        </button>
      </div>
      <div class="filter" role="search">
        <label class="visually-hidden" for="uf-filter">Filter examples and components</label>
        <input id="uf-filter" type="search" placeholder="Filter" autocomplete="off" spellcheck="false" />
        <kbd aria-hidden="true">/</kbd>
      </div>
      <div class="trees">
        <h2 id="uf-examples-label">Examples</h2>
        <ul role="tree" aria-labelledby="uf-examples-label" data-uf-tree="example"></ul>
        <h2 id="uf-components-label">Components</h2>
        <ul role="tree" aria-labelledby="uf-components-label" data-uf-tree="component"></ul>
        <p class="empty" data-uf-empty hidden>Nothing matches the filter.</p>
      </div>
      <div class="foot">
        <button type="button" class="quiet" data-uf-shortcuts aria-haspopup="dialog">Keyboard shortcuts <kbd aria-hidden="true">?</kbd></button>
      </div>
    </nav>
    <main>
      <div class="head">
        <div class="title">
          <p class="trail" data-uf-trail></p>
          <h1 data-uf-selection>Select an example or a component</h1>
          <p class="description" data-uf-description hidden></p>
        </div>
        <fieldset class="view" data-uf-view${single ? " hidden" : ""}>
          <legend>Targets</legend>
        </fieldset>
      </div>
      <div class="references" data-uf-references role="status" hidden></div>
      <p class="loading" data-uf-loading role="status" hidden></p>
      <div class="frames" data-view="${single ? "one" : "all"}"></div>
    </main>
    <section class="controls" data-side="right" aria-labelledby="uf-controls-label">
      <div class="uf-bar"><h2 id="uf-controls-label" tabindex="-1">Controls</h2></div>
      <div class="uf-body" id="uf-controls-body">
        <p data-uf-no-controls>Select an example or a component to set its props.</p>
        <div data-uf-example-controls hidden></div>
        <form data-uf-controls aria-labelledby="uf-controls-label" hidden></form>
        <div data-uf-component-reference hidden></div>
      </div>
    </section>
    <dialog aria-labelledby="uf-shortcuts-label">
      <h2 id="uf-shortcuts-label">Keyboard shortcuts</h2>
      <dl>
        <dt><kbd>/</kbd></dt><dd>Filter the examples and components</dd>
        <dt><kbd>Esc</kbd></dt><dd>Clear the filter</dd>
        <dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Move through the tree</dd>
        <dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Close or open a group</dd>
        <dt><kbd>Home</kbd> <kbd>End</kbd></dt><dd>First or last item</dd>
        <dt><kbd>Enter</kbd></dt><dd>Show the item</dd>
        <dt><kbd>?</kbd></dt><dd>Show these shortcuts</dd>
      </dl>
      <form method="dialog"><button>Close</button></form>
    </dialog>
    <template id="uf-chevron">${chevron}</template>
    <script type="application/json" id="uf-preview-data">${scriptJson(data)}</script>
    <script>(${shellScript.toString()})(${scriptJson(constants)}, ${controlKit.toString()}, ${allowsShell.toString()}, ${composeKit.toString()}, ${indexReader.toString()}, ${loadIndex.toString()});</script>
  </body>
</html>
`;
}

/**
 * The shell page's script, run in the browser as written. It keeps the selection and the props,
 * sends them to every frame on each change and whenever a frame says it is ready (a frame reloads
 * when Vite optimises a dependency it found), and shows each frame's last answer. The sidebar is
 * two trees with the keyboard model of the ARIA tree view pattern: the examples by category
 * (ADR-0110) and the components. It draws what it knows at once. As each reference's index arrives,
 * it adds that preview's entries and frames around those already there, which stay as the reader
 * left them (ADR-0183).
 */
function shellScript(
	constants: {
		message: string;
		themeKey: string;
		controlsKey: string;
		embed: { file: string; example: string; target: string };
		frame: { load: string; view: string; unlisted: string };
		readyTimeout: number;
		index: LoadRules;
	},
	makeKit: () => ControlKit,
	allows: typeof allowsShell,
	makeComposer: typeof composeKit,
	makeReader: typeof indexReader,
	load: typeof loadIndex,
): void {
	type Control = ShellData["components"][number]["controls"][number];
	type Component = ShellData["components"][number];
	type Example = ShellData["examples"][number];
	const data = JSON.parse(document.getElementById("uf-preview-data")!.textContent) as ShellPageData;
	const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
	const filter = $<HTMLInputElement>("#uf-filter");
	const trees = [...document.querySelectorAll<HTMLElement>("[data-uf-tree]")];
	const empty = $<HTMLElement>("[data-uf-empty]");
	const trail = $<HTMLElement>("[data-uf-trail]");
	const heading = $<HTMLElement>("[data-uf-selection]");
	const description = $<HTMLElement>("[data-uf-description]");
	const view = $<HTMLFieldSetElement>("[data-uf-view]");
	const referenceBox = $<HTMLElement>("[data-uf-references]");
	const loadingLine = $<HTMLElement>("[data-uf-loading]");
	const grid = $<HTMLElement>(".frames");
	const form = $<HTMLFormElement>("[data-uf-controls]");
	const exampleBox = $<HTMLElement>("[data-uf-example-controls]");
	const noControls = $<HTMLElement>("[data-uf-no-controls]");
	const componentReference = $<HTMLElement>("[data-uf-component-reference]");
	const controlsHeading = $<HTMLElement>("#uf-controls-label");
	const controlsBody = $<HTMLElement>("#uf-controls-body");
	const themeButton = $<HTMLButtonElement>("[data-uf-theme]");
	const dialog = $<HTMLDialogElement>("dialog");
	const chevron = $<HTMLTemplateElement>("#uf-chevron");
	// The fields and the props rule, shared with an embed's controls (ADR-0116).
	const kit = makeKit();
	// The panel's line: how many controls changed, and Reset all for the selection's fields.
	const statusLine = kit.statusLine(
		() => (current ? form : currentExample ? exampleBox : undefined),
		controlsHeading,
	);
	controlsHeading.after(statusLine);
	// The pane's toggle (ADR-0141). The page's head read the stored state before the first paint.
	const root = document.documentElement;
	const [paneToggle, paneBadge] = kit.toggle(controlsBody, statusLine, (collapsed) => {
		if (collapsed) {
			root.dataset.controls = "collapsed";
		} else {
			delete root.dataset.controls;
		}
		try {
			if (collapsed) {
				localStorage.setItem(constants.controlsKey, "collapsed");
			} else {
				localStorage.removeItem(constants.controlsKey);
			}
		} catch {
			// Storage may be off: the state then holds until the page reloads.
		}
	});
	statusLine.after(paneToggle, paneBadge);
	kit.collapse(paneToggle, root.dataset.controls === "collapsed");
	let selected: string | undefined;
	// The component whose controls the form shows: one listener reads it on each input.
	let current: Component | undefined;
	// The example whose controls the groups show (ADR-0113).
	let currentExample: Example | undefined;
	let props: Record<string, unknown> = {};
	let seq = 0;
	// What the page has: all of it, or the sources known so far, each at its place in the order.
	const sources = "sources" in data ? data.sources : [];
	const references = sources.filter((each) => "url" in each);
	const known = new Map(
		sources.flatMap((each): Array<[string | undefined, PreviewSource]> =>
			"url" in each ? [] : [[each.name, each]],
		),
	);
	const { compose } = makeComposer();
	const joined = (): ShellData =>
		"sources" in data ? compose(sources.flatMap((each) => known.get(each.name) ?? [])) : data;
	let shown = joined();
	/** The references whose index hasn't arrived or failed yet. */
	const pending = new Set(references.map((each) => each.name));

	/**
	 * Puts elements in order in their parent. One already in order is never moved: moving an iframe
	 * reloads it, and moving an element drops its focus.
	 */
	const place = (parent: Element, children: ReadonlyArray<Element>) => {
		let next: Element | null = null;
		for (const child of children.toReversed()) {
			if (child.parentElement !== parent || child.nextElementSibling !== next) {
				parent.insertBefore(child, next);
			}
			next = child;
		}
	};

	// Theme: the system's, until the reader picks one, which the page keeps.
	const dark = matchMedia("(prefers-color-scheme: dark)");
	const stored = (): string | null => {
		try {
			return localStorage.getItem(constants.themeKey);
		} catch {
			return null;
		}
	};
	const applyTheme = () => {
		const choice = stored();
		if (choice === "light" || choice === "dark") {
			document.documentElement.dataset.theme = choice;
		} else {
			delete document.documentElement.dataset.theme;
		}
		const isDark = choice ? choice === "dark" : dark.matches;
		themeButton.setAttribute("aria-pressed", String(isDark));
	};
	themeButton.addEventListener("click", () => {
		const next = themeButton.getAttribute("aria-pressed") === "true" ? "light" : "dark";
		try {
			localStorage.setItem(constants.themeKey, next);
		} catch {
			// Storage may be off: the choice then holds until the page reloads.
		}
		document.documentElement.dataset.theme = next;
		themeButton.setAttribute("aria-pressed", String(next === "dark"));
	});
	dark.addEventListener("change", applyTheme);
	applyTheme();

	// Frames, and the choice of all targets or one.
	// One token for this load, on each URL on a reference's host: its frame pages keep their names
	// after a redeploy, so a browser could reuse an old one (ADR-0183).
	const token = Date.now().toString(36);
	const makeFrame = ({ target, src, reference, view: mode }: ShellData["frames"][number]) => {
		// The frame's own origin, to which the shell posts and from which it takes answers.
		const url = new URL(src, location.href);
		const origin = url.origin;
		const figure = document.createElement("figure");
		figure.dataset.target = target;
		const caption = document.createElement("figcaption");
		const name = document.createElement("span");
		// The example's own URL on this target (ADR-0112), relative to the shell: `showLinks` sets it.
		const link = document.createElement("a");
		link.textContent = "Open";
		link.target = "_blank";
		link.rel = "noopener";
		link.hidden = true;
		const status = document.createElement("output");
		caption.append(name, link, status);
		figure.append(caption);
		if (reference !== undefined) {
			url.searchParams.set(constants.frame.load, token);
		}
		const page = url.href;
		let iframe: HTMLIFrameElement | undefined;
		if (mode === "outdated") {
			const instead = document.createElement("p");
			instead.className = "instead";
			instead.textContent = "This frame could show an outdated example: build that preview again.";
			figure.append(instead);
		} else {
			iframe = document.createElement("iframe");
			if (mode === "limited") {
				url.searchParams.set(constants.frame.view, constants.frame.unlisted);
			}
			url.searchParams.set("shell", location.origin);
			iframe.src = url.href;
			figure.append(iframe);
		}
		// Its choice in the switch.
		const choice = document.createElement("label");
		const radio = document.createElement("input");
		radio.type = "radio";
		radio.name = "uf-view";
		const choiceName = document.createElement("span");
		choice.append(radio, choiceName);
		return {
			target,
			label: "",
			reference,
			mode,
			keys: undefined as Array<string> | undefined,
			/** Whether its preview has an entry: a reference may lack some of the page's (ADR-0180). */
			has(key: string): boolean {
				return !this.keys || this.keys.includes(key);
			},
			/** Its caption, which names its preview once another shows the same target. */
			setLabel(label: string) {
				this.label = label;
				name.textContent = label;
				choiceName.textContent = label;
				radio.value = label;
				if (iframe) {
					iframe.title = `${label} preview`;
				}
			},
			page,
			origin,
			iframe,
			link,
			status,
			figure,
			choice,
			radio,
			ready: false,
			/** Set once the frame is given up on, until it says it is ready. */
			silent: false,
		};
	};
	type Frame = ReturnType<typeof makeFrame>;
	const made = new Map<string, Frame>();
	let frames: Array<Frame> = [];
	/** The one frame the reader chose, or every one. */
	let chosen: Frame | undefined;
	const all = document.createElement("label");
	const allRadio = document.createElement("input");
	allRadio.type = "radio";
	allRadio.name = "uf-view";
	allRadio.value = "all";
	allRadio.checked = true;
	all.append(allRadio, "All");

	const showView = () => {
		// One target has no choice to make, and fills the canvas once no other can join it.
		const isSingle = frames.length === 1 && !pending.size;
		view.hidden = isSingle || (pending.size > 0 && frames.length < 2);
		grid.dataset.view = chosen || isSingle ? "one" : "all";
		for (const frame of frames) {
			frame.figure.hidden = chosen !== undefined && frame !== chosen;
		}
	};
	/** Shows a frame for each source's target, and gives those that weren't there. */
	const showFrames = (): Array<Frame> => {
		const added: Array<Frame> = [];
		const seen = new Map<string, number>();
		frames = shown.frames.map((each) => {
			// Its label may change as others arrive. An index may name one page twice.
			const page = JSON.stringify([each.reference, each.src]);
			const count = seen.get(page) ?? 0;
			seen.set(page, count + 1);
			const key = `${count} ${page}`;
			let frame = made.get(key);
			if (!frame) {
				frame = makeFrame(each);
				made.set(key, frame);
				added.push(frame);
			}
			frame.keys = each.entries;
			const label = each.label ?? each.target;
			if (frame.label !== label) {
				frame.setLabel(label);
			}
			return frame;
		});
		place(
			grid,
			frames.map((each) => each.figure),
		);
		if (frames.length > 1) {
			place(view, [all, ...frames.map((each) => each.choice)]);
		}
		showView();
		return added;
	};
	view.addEventListener("change", (event) => {
		chosen = frames.find((each) => each.radio === event.target);
		showView();
	});

	const send = (frame: Frame) => {
		if (selected === undefined) {
			return;
		}
		if (!frame.has(selected)) {
			frame.status.dataset.state = "absent";
			frame.status.textContent = "not in this preview";
			return;
		}
		if (!frame.iframe) {
			frame.status.dataset.state = "failed";
			frame.status.textContent = "left out";
			return;
		}
		if (frame.silent) {
			frame.status.dataset.state = "failed";
			frame.status.textContent = "no answer";
			return;
		}
		frame.status.dataset.state = "rendering";
		frame.status.textContent = "rendering…";
		frame.iframe.contentWindow?.postMessage(
			{
				type: constants.message,
				kind: "render",
				seq,
				entry: selected,
				props: frame.mode === "limited" ? {} : props,
			},
			frame.origin,
		);
	};
	const sendAll = () => {
		seq += 1;
		for (const frame of frames) {
			send(frame);
		}
	};

	// What the reader should know of each reference, above the frames (ADR-0180): why it can't be
	// shown, or that its frames stopped answering, and a note on one that shows only in part.
	const problems = new Map<string, string>();
	const notes = new Map<string, string>();
	const showProblems = () => {
		const lines = references.flatMap(({ name }) =>
			[problems, notes].flatMap((each) => {
				const text = each.get(name);
				if (text === undefined) {
					return [];
				}
				const line = document.createElement("p");
				line.textContent = text;
				line.toggleAttribute("data-note", each === notes);
				return [line];
			}),
		);
		referenceBox.replaceChildren(...lines);
		referenceBox.hidden = !lines.length;
	};
	const showLoading = () => {
		loadingLine.hidden = !pending.size;
		loadingLine.textContent = pending.size ? `Loading ${[...pending].join(", ")}…` : "";
		if (selected === undefined) {
			heading.textContent = pending.size ? "Loading the references…" : "Nothing to show";
		}
	};
	const lateFrames = (name: string) =>
		frames.filter((each) => each.reference === name && each.iframe && !each.ready);
	/** Says so when a reference's frames stay silent, which may still answer later. */
	const watch = ({ name, url }: RemoteReference) => {
		setTimeout(() => {
			const late = lateFrames(name);
			if (!late.length) {
				return;
			}
			problems.set(
				name,
				`The reference "${name}" at ${url} isn't answering, so nothing shows for ${late.map((each) => each.label).join(", ")}.`,
			);
			for (const frame of late) {
				frame.silent = true;
				send(frame);
			}
			showProblems();
		}, constants.readyTimeout);
	};
	/** Takes in an index that arrived, unless its frames would answer this page nothing. */
	const take = ({ name, url: named }: RemoteReference, loaded: LoadedIndex) => {
		const { index, url, outdated } = loaded;
		const isListed =
			new URL(url).origin === location.origin || allows(index.shells, location.origin);
		const fix = `add "${location.origin}" to preview.shells in that preview's unframework.config.ts, and build it again.`;
		if (!isListed && index.unlisted === undefined) {
			problems.set(
				name,
				`The reference "${name}" at ${named} doesn't let this page show it: ${fix}`,
			);
			return;
		}
		if (!isListed) {
			notes.set(
				name,
				`The reference "${name}" at ${named} shows its examples as written, with no controls and no components. To get them, ${fix}`,
			);
		} else if (outdated) {
			notes.set(name, outdated.message);
		}
		known.set(name, {
			name,
			frames: index.targets.map(({ target, frame }) => ({
				target,
				src: `${url}${frame}`,
				reference: name,
				...(isListed ? {} : { view: "limited" as const }),
				...(target === outdated?.target ? { view: "outdated" as const } : {}),
			})),
			examples: index.examples,
			components: isListed ? index.components : [],
			...(isListed ? {} : { limited: true as const }),
		});
	};

	window.addEventListener("message", (event) => {
		const frame = frames.find(
			(each) => each.origin === event.origin && each.iframe?.contentWindow === event.source,
		);
		const message = event.data as {
			type?: unknown;
			kind?: unknown;
			seq?: unknown;
			message?: unknown;
		};
		if (!frame || message?.type !== constants.message) {
			return;
		}
		if (message.kind === "ready") {
			frame.ready = true;
			frame.silent = false;
			if (frame.reference !== undefined && !lateFrames(frame.reference).length) {
				problems.delete(frame.reference);
				showProblems();
			}
			send(frame);
		}
		if ((message.kind === "rendered" || message.kind === "failed") && message.seq === seq) {
			frame.status.dataset.state = message.kind;
			frame.status.textContent =
				message.kind === "failed"
					? `failed: ${String(message.message)}`
					: frame.mode === "limited"
						? "as written"
						: "rendered";
		}
	});

	// Controls.
	const propsOf = (controls: ReadonlyArray<Control>): Record<string, unknown> =>
		kit.componentProps(controls, (name) => kit.field(form, name));
	const exampleProps = (example: Example): Record<string, unknown> =>
		kit.exampleProps(
			example.controls.flatMap((group) => group.controls),
			(key) => kit.field(exampleBox, key),
		);

	// Whether the reader set a field since the selection: an index that arrives then leaves them be.
	let isTouched = false;
	form.addEventListener("input", () => {
		if (!current) {
			return;
		}
		isTouched = true;
		props = propsOf(current.controls);
		kit.refresh(form, statusLine);
		sendAll();
	});
	form.addEventListener("submit", (event) => event.preventDefault());
	exampleBox.addEventListener("input", () => {
		if (!currentExample) {
			return;
		}
		isTouched = true;
		props = exampleProps(currentExample);
		kit.refresh(exampleBox, statusLine);
		sendAll();
	});
	exampleBox.addEventListener("submit", (event) => event.preventDefault());

	/** Whether only frames that take no props have an example (ADR-0183). */
	const isAsWritten = (key: string) => {
		const having = frames.filter((each) => each.has(key));
		return having.length > 0 && having.every((each) => each.mode === "limited");
	};
	// An example's controls (ADR-0113): one group per component it renders, headed by the
	// component's name, and its id too where two groups share a name.
	const showExampleControls = (example: Example | undefined) => {
		currentExample = example;
		exampleBox.replaceChildren();
		const groups = example?.controls ?? [];
		exampleBox.hidden = !groups.length;
		if (!example) {
			return;
		}
		noControls.hidden = groups.length > 0;
		noControls.textContent = isAsWritten(example.key)
			? "This example shows as written, with no controls."
			: "This example has no controls.";
		exampleBox.append(...kit.exampleGroups(groups));
		kit.refresh(exampleBox, statusLine);
	};

	const showControls = (component: Component | undefined) => {
		current = component;
		form.replaceChildren();
		componentReference.replaceChildren();
		form.hidden = !component?.controls.length;
		componentReference.hidden = !component?.uncontrolled.length;
		kit.refresh(undefined, statusLine);
		// The message depends on the selection, so it is set on every call: a component
		// with no props must not leave its text behind for the example selected next.
		const bare =
			Boolean(component) && !component?.controls.length && !component?.uncontrolled.length;
		noControls.hidden = Boolean(component) && !bare;
		noControls.textContent = bare
			? "This component has no props."
			: "Select an example or a component to set its props.";
		if (!component) {
			return;
		}
		// The groups its props' `@group` tags name are the pane's sections (ADR-0140).
		form.append(
			...kit.controlFields(
				component.controls,
				(control) => kit.controlField(control, control.name, `uf-prop-${control.name}`),
				"uf-prop-section",
				true,
			),
		);
		const lists = kit.reference("uf-component", [], component.uncontrolled);
		if (lists) {
			componentReference.append(lists);
		}
		kit.refresh(form, statusLine);
	};

	// The trees. Each item is a `treeitem`; a group holds its children in a `group` list.
	interface Item {
		element: HTMLElement;
		label: HTMLElement;
		parent: Item | undefined;
		children: Array<Item>;
		key?: string;
		text: string;
	}
	const items = new Map<HTMLElement, Item>();
	const entries = new Map<string, Item>();
	const groups = new Map<string, Item>();
	const makeItem = (key?: string): Item => {
		const element = document.createElement("li");
		element.setAttribute("role", "treeitem");
		element.tabIndex = -1;
		const row = document.createElement("div");
		row.className = "row";
		row.append(chevron.content.cloneNode(true));
		const label = document.createElement("span");
		row.append(label);
		element.append(row);
		if (key === undefined) {
			// A group's name comes from its row alone: browsers leave the nested group out of a tree
			// item's name. An `aria-labelledby` here would make axe-core's
			// `label-content-name-mismatch` fail the item, because its visible text includes the group.
			element.setAttribute("aria-expanded", "true");
			const group = document.createElement("ul");
			group.setAttribute("role", "group");
			element.append(group);
		} else {
			element.classList.add("leaf");
			element.dataset.entry = key;
			element.setAttribute("aria-selected", "false");
		}
		const item: Item = { element, label, parent: undefined, children: [], key, text: "" };
		items.set(element, item);
		return item;
	};

	// Examples by category, each group where its first example puts it, the examples in the
	// catalogue's order (ADR-0110).
	const [exampleTree, componentTree] = trees as [HTMLElement, HTMLElement];
	/** Shows the entries in both trees, around the items and the groups already there. */
	const showTrees = () => {
		const used = new Set<string>();
		const roots: { examples: Array<Item>; components: Array<Item> } = {
			examples: [],
			components: [],
		};
		for (const item of items.values()) {
			item.children = [];
		}
		const attach = (item: Item, label: string, depth: number, parent?: Item) => {
			item.parent = parent;
			item.text = label.toLowerCase();
			item.label.textContent = label;
			item.label.title = label;
			item.label.parentElement!.style.setProperty("--depth", String(depth));
		};
		const leaf = (key: string): Item => {
			const item = entries.get(key) ?? makeItem(key);
			entries.set(key, item);
			return item;
		};
		for (const { key, category, title } of shown.examples) {
			let parent: Item | undefined;
			let siblings = roots.examples;
			category.forEach((segment, index) => {
				const path = category.slice(0, index + 1).join("\u0000");
				const group = groups.get(path) ?? makeItem();
				if (!used.has(path)) {
					used.add(path);
					groups.set(path, group);
					attach(group, segment, index, parent);
					siblings.push(group);
				}
				parent = group;
				siblings = group.children;
			});
			const item = leaf(key);
			attach(item, title, category.length, parent);
			siblings.push(item);
		}
		for (const { key, id } of shown.components) {
			const item = leaf(key);
			attach(item, id, 0);
			roots.components.push(item);
		}
		const focused = document.activeElement;
		const placeAll = (list: Element, children: ReadonlyArray<Item>) => {
			place(
				list,
				children.map((each) => each.element),
			);
			for (const each of children) {
				if (each.key === undefined) {
					placeAll(each.element.querySelector(":scope > [role='group']")!, each.children);
				}
			}
		};
		placeAll(exampleTree, roots.examples);
		placeAll(componentTree, roots.components);
		// An earlier source may give an example another category, which can leave a group empty.
		for (const [path, group] of groups) {
			if (!used.has(path)) {
				group.element.remove();
				items.delete(group.element);
				groups.delete(path);
			}
		}
		// An item that had to move lost its focus.
		if (focused instanceof HTMLElement && focused !== document.activeElement) {
			focused.focus({ preventScroll: true });
		}
		for (const tree of trees) {
			tree.previousElementSibling!.toggleAttribute("hidden", !tree.children.length);
			tree.hidden = !tree.children.length;
		}
	};

	const visible = (element: HTMLElement): boolean => {
		for (let item = items.get(element); item; item = item.parent) {
			if (item.element.hidden) {
				return false;
			}
			if (item !== items.get(element) && item.element.getAttribute("aria-expanded") === "false") {
				return false;
			}
		}
		return true;
	};
	const visibleItems = (tree: HTMLElement) =>
		[...tree.querySelectorAll<HTMLElement>("[role='treeitem']")].filter(visible);
	// One tab stop per tree: the selected item, or else its first visible one.
	const rove = (tree: HTMLElement, focus?: HTMLElement) => {
		const all = tree.querySelectorAll<HTMLElement>("[role='treeitem']");
		const target =
			focus ??
			[...all].find((each) => each.getAttribute("aria-selected") === "true" && visible(each)) ??
			visibleItems(tree)[0];
		for (const each of all) {
			each.tabIndex = each === target ? 0 : -1;
		}
	};
	const moveTo = (element: HTMLElement | undefined) => {
		if (!element) {
			return;
		}
		rove(element.closest<HTMLElement>("[role='tree']")!, element);
		element.focus();
	};
	const setExpanded = (item: Item, open: boolean) => {
		item.element.setAttribute("aria-expanded", String(open));
	};

	for (const tree of trees) {
		tree.addEventListener("click", (event) => {
			const element = (event.target as Element).closest<HTMLElement>("[role='treeitem']");
			const item = element && items.get(element);
			if (!item) {
				return;
			}
			event.stopPropagation();
			if (item.key) {
				select(item.key);
			} else {
				setExpanded(item, item.element.getAttribute("aria-expanded") === "false");
			}
			moveTo(item.element);
		});
		tree.addEventListener("keydown", (event) => {
			const element = (event.target as Element).closest<HTMLElement>("[role='treeitem']");
			const item = element && items.get(element);
			if (!item || event.altKey || event.ctrlKey || event.metaKey) {
				return;
			}
			const list = visibleItems(tree);
			const index = list.indexOf(item.element);
			const expanded = item.element.getAttribute("aria-expanded");
			let handled = true;
			if (event.key === "ArrowDown") {
				moveTo(list[index + 1]);
			} else if (event.key === "ArrowUp") {
				moveTo(list[index - 1]);
			} else if (event.key === "Home") {
				moveTo(list[0]);
			} else if (event.key === "End") {
				moveTo(list.at(-1));
			} else if (event.key === "ArrowRight") {
				if (expanded === "false") {
					setExpanded(item, true);
				} else if (expanded === "true") {
					moveTo(item.children.find((each) => visible(each.element))?.element);
				}
			} else if (event.key === "ArrowLeft") {
				if (expanded === "true") {
					setExpanded(item, false);
				} else {
					moveTo(item.parent?.element);
				}
			} else if (event.key === "Enter" || event.key === " ") {
				if (item.key) {
					select(item.key);
				} else {
					setExpanded(item, expanded === "false");
				}
			} else {
				handled = false;
			}
			if (handled) {
				event.preventDefault();
			}
		});
	}

	// The filter shows the items whose label, or whose group's label, holds the text.
	const applyFilter = (event?: Event) => {
		const query = filter.value.trim().toLowerCase();
		const show = (item: Item, inherited: boolean): boolean => {
			const match = inherited || item.text.includes(query);
			let any = false;
			for (const child of item.children) {
				any = show(child, match) || any;
			}
			const shown = !query || match || any;
			item.element.hidden = !shown;
			// An index that arrives opens no group the reader closed.
			if (event && query && any && !item.key) {
				setExpanded(item, true);
			}
			return shown;
		};
		let count = 0;
		for (const item of items.values()) {
			if (!item.parent && show(item, false)) {
				count += 1;
			}
		}
		empty.hidden = count > 0 || !query;
		for (const tree of trees) {
			const stop = tree.querySelector<HTMLElement>("[role='treeitem'][tabindex='0']");
			rove(tree, !event && stop && visible(stop) ? stop : undefined);
		}
	};
	filter.addEventListener("input", applyFilter);
	filter.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && filter.value) {
			filter.value = "";
			applyFilter(event);
			event.preventDefault();
		} else if (event.key === "ArrowDown") {
			const first = trees.map(visibleItems).find((each) => each.length)?.[0];
			if (first) {
				event.preventDefault();
				moveTo(first);
			}
		}
	});

	/** The heading, and the title of the page, for the selection. */
	const describe = (component: Component | undefined, example: Example | undefined) => {
		trail.textContent = component ? "Components" : example!.category.join(" / ");
		heading.textContent = component ? component.name : example!.title;
		description.textContent = component ? component.id : (example!.description ?? example!.id);
		description.hidden = false;
		document.title = `${heading.textContent} · unframework preview`;
	};
	/** An example opens by its own URL on each target. A component takes props, which no URL holds. */
	const showLinks = (example: Example | undefined) => {
		for (const frame of frames) {
			frame.link.hidden = !example || !frame.has(example.key) || !frame.iframe;
			if (!example) {
				continue;
			}
			const query = new URLSearchParams({
				[constants.embed.example]: example.id,
				[constants.embed.target]: frame.target,
			});
			// The embed page opens a target's first frame with the example, one of this site's before a
			// reference's: any other opens its own page.
			const having = frames.filter(
				(each) => each.target === frame.target && each.has(example.key) && each.iframe,
			);
			const first = having.find((each) => each.reference === undefined) ?? having[0];
			const page = new URL(frame.page);
			page.searchParams.set(constants.embed.example, example.id);
			frame.link.href = frame === first ? `${constants.embed.file}?${query}` : page.href;
			frame.link.setAttribute("aria-label", `Open ${example.title} on ${frame.label} in a new tab`);
		}
	};
	/** What the panel shows for an entry, to tell whether an index that arrived changed it. */
	const panelOf = (component: Component | undefined, example: Example | undefined): string =>
		JSON.stringify([
			component?.controls,
			component?.uncontrolled,
			example?.controls,
			example && isAsWritten(example.key),
		]);
	let panel = "";
	const showPanel = (component: Component | undefined, example: Example | undefined) => {
		isTouched = false;
		panel = panelOf(component, example);
		showControls(component);
		showExampleControls(example);
		// An example starts as written: every control at its default, so it takes no props.
		props = component ? propsOf(component.controls) : {};
	};
	const entryOf = (key: string | undefined) => ({
		component: shown.components.find((each) => each.key === key),
		example: shown.examples.find((each) => each.key === key),
	});

	// An entry by its key, `example:<id>` or `component:<id>`: an example beside its component
	// shares its id.
	const select = (key: string) => {
		const { component, example } = entryOf(key);
		if (!component && !example) {
			return;
		}
		selected = key;
		wanted = undefined;
		describe(component, example);
		for (const [each, { element }] of entries) {
			element.setAttribute("aria-selected", String(each === key));
		}
		for (const tree of trees) {
			rove(tree);
		}
		showPanel(component, example);
		showLinks(example);
		if (location.hash !== `#${key}`) {
			history.replaceState(null, "", `#${key}`);
		}
		sendAll();
	};
	/** The entry the URL asks for, until it's selected or no reference is left that could have it. */
	let wanted: string | undefined;
	/** Selects what the URL names, or shows it once its preview arrives. */
	const follow = () => {
		const key = decodeURIComponent(location.hash.slice(1));
		if (entries.has(key)) {
			select(key);
		} else if (pending.size && key) {
			wanted = key;
		}
	};
	/** The first selection: the URL's, waited for, or else the first entry. */
	const start = () => {
		if (wanted !== undefined && entries.has(wanted)) {
			select(wanted);
		} else if (selected === undefined && (wanted === undefined || !pending.size)) {
			select(shown.examples[0]?.key ?? shown.components[0]?.key ?? "");
		}
	};
	/** Shows what arrived since, and leaves the selection, the fields and the frames as they were. */
	const update = () => {
		shown = joined();
		const added = showFrames();
		showTrees();
		if (filter.value.trim()) {
			applyFilter();
		}
		const before = seq;
		start();
		showLoading();
		showProblems();
		if (selected === undefined || seq !== before) {
			return;
		}
		const { component, example } = entryOf(selected);
		// An earlier source may give the entry another title, or controls the page may use.
		describe(component, example);
		showLinks(example);
		const isInUse = isTouched || controlsBody.contains(document.activeElement);
		if (!isInUse && panelOf(component, example) !== panel) {
			showPanel(component, example);
			sendAll();
			return;
		}
		for (const frame of added) {
			send(frame);
		}
	};

	// Page-wide keys: `/` for the filter and `?` for the shortcuts, never while typing.
	document.addEventListener("keydown", (event) => {
		if (!filter.isConnected || event.defaultPrevented) {
			return;
		}
		if (event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}
		const typing = (event.target as Element).closest?.(
			"input, select, textarea, [contenteditable]",
		);
		if (typing || dialog.open) {
			return;
		}
		if (event.key === "/") {
			event.preventDefault();
			filter.focus();
			filter.select();
		} else if (event.key === "?") {
			event.preventDefault();
			dialog.showModal();
		}
	});
	$<HTMLButtonElement>("[data-uf-shortcuts]").addEventListener("click", () => dialog.showModal());

	showFrames();
	showTrees();
	follow();
	start();
	showLoading();
	// A link to another entry on this page, or the browser's back and forward, changes the hash.
	window.addEventListener("hashchange", follow);

	const read = makeReader(constants.index);
	for (const reference of references) {
		void load(reference, read, constants.index).then((loaded) => {
			pending.delete(reference.name);
			if ("problem" in loaded) {
				problems.set(reference.name, loaded.problem);
			} else {
				take(reference, loaded);
				watch(reference);
			}
			update();
		});
	}
}

/** The running shell server. */
export interface ShellServer {
	url: string;
	port: number;
	close(): Promise<void>;
}

/**
 * Serves the shell page at `/` and the embed page at `/embed.html` (ADR-0112) on `port` (0 for any
 * free one), and resolves once it listens.
 */
export function startShellServer(
	pages: { shell: string; embed: string },
	port: number,
): Promise<ShellServer> {
	const server: Server = createServer((request, response) => {
		const path = new URL(request.url ?? "/", "http://preview").pathname;
		const page = path === "/" ? pages.shell : path === `/${EMBED_FILE}` ? pages.embed : undefined;
		if (page === undefined || (request.method !== "GET" && request.method !== "HEAD")) {
			response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
			response.end("Not found: the preview serves its page at /.");
			return;
		}
		response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
		response.end(request.method === "HEAD" ? undefined : page);
	});
	return new Promise((resolve, reject) => {
		server.once("error", reject);
		server.listen(port, PREVIEW_HOST, () => {
			server.off("error", reject);
			const actual = (server.address() as AddressInfo).port;
			resolve({
				url: `http://${PREVIEW_HOST}:${actual}/`,
				port: actual,
				close: () =>
					new Promise<void>((done) => {
						server.close(() => done());
						server.closeAllConnections();
					}),
			});
		});
	});
}

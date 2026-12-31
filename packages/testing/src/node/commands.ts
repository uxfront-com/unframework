// The browser commands the parity layers call. They run in Vitest's main process and read the
// calling project's target and harness context per call (`test.provide`), so one set serves
// every project of a run. Register them with `test.browser.commands: browserCommands`.
import { join } from "node:path";

import type {
	ArtefactRequest,
	ArtefactResult,
	ComponentEventsRequest,
	ComponentEventsResult,
	InputRequest,
	InputResult,
	SerializedLocatorLike,
} from "../commands.ts";
import { COLOR_SCHEMES } from "../harness.ts";
import type { ColorScheme } from "../harness.ts";
import { TIME_BUDGET_MS } from "../visual-types.ts";
import { caseDirectory, caseMainSource, projectHarness } from "./context.ts";
import type { CommandProject } from "./context.ts";
import { sharedArtefactContext } from "./context.ts";
import { compiledEvents } from "./events.ts";
import { ufSpecFinished } from "./finished.ts";
import { KEBAB_CASE } from "./names.ts";
import { artefactExists, settleArtefact } from "./policy.ts";
import { VIEWPORT } from "./viewport.ts";
import { ufVisualCapture } from "./visual.ts";

/**
 * The shared expectations the browser may settle: `dom.<name>.html` and `aria.<name>.yaml` (L7)
 * and `trace.<name>.json` (L9).
 */
const BROWSER_ARTEFACT = /^(?:dom\.(.*)\.html|aria\.(.*)\.yaml|trace\.(.*)\.json)$/;

/** Whether a file is a browser artefact of a scenario with a {@link KEBAB_CASE} name. */
function isBrowserArtefact(file: string): boolean {
	const match = BROWSER_ARTEFACT.exec(file);
	const scenario = match?.[1] ?? match?.[2] ?? match?.[3];
	return scenario !== undefined && KEBAB_CASE.test(scenario);
}

/**
 * `ufArtefact`: settles a shared expectation the browser computed (L7, L9). Contents of `null`
 * say the scenario has no such file: only a trace may be absent, when no step led to it. A
 * hydrate project (L12, ADR-0095) only ever compares, the reference's included: its DOM is the
 * hydrated one, which never writes what the client render wrote. Its `optional` request passes
 * as `absent` where no spec checks the scenario, so there is no file to compare with.
 */
export function ufArtefact(context: CommandProject, request: ArtefactRequest): ArtefactResult {
	const { target, harness } = projectHarness(context);
	const hydrate = context.project.getProvidedContext().ufHydrate === true;
	if (request.optional && !hydrate) {
		throw new Error(`[uf] Only a hydrate project compares "${request.file}" where it exists.`);
	}
	if (!isBrowserArtefact(request.file)) {
		throw new Error(
			`[uf] "${request.file}" is not a browser artefact (dom.<name>.html, aria.<name>.yaml, trace.<name>.json).`,
		);
	}
	if (request.contents === null && !request.file.startsWith("trace.")) {
		throw new Error(`[uf] "${request.file}" always has contents: only a trace may be absent.`);
	}
	const path = join(caseDirectory(harness, request.case), "__expected__", request.file);
	const shared = sharedArtefactContext(harness, target, request.case);
	const artefact = hydrate ? { ...shared, role: "follower" as const } : shared;
	if (request.optional && !artefactExists(path, artefact)) {
		return { pass: true, status: "absent", message: "" };
	}
	const outcome = settleArtefact(path, request.contents ?? undefined, artefact);
	return { pass: outcome.pass, status: outcome.status, message: outcome.message };
}

/** What the ARIA and focus commands need from Vitest's command context (Playwright provider). */
export interface AriaCommandContext {
	iframe: {
		locator(selector: string): { ariaSnapshot(options: { timeout: number }): Promise<string> };
	};
}

/**
 * `ufAriaSnapshot`: Playwright's ARIA snapshot of the element a locator points at (L7), within the
 * time budget its caller sends rather than the action timeout, which a busy page outlasts.
 */
export function ufAriaSnapshot(
	context: AriaCommandContext,
	locator: SerializedLocatorLike,
	timeBudget: number = TIME_BUDGET_MS,
): Promise<string> {
	return context.iframe.locator(locator.selector).ariaSnapshot({ timeout: timeBudget });
}

/** What the focus command needs from Vitest's command context (Playwright provider). */
export interface FocusCommandContext {
	iframe: { locator(selector: string): { focus(): Promise<void> } };
}

/**
 * `ufFocus`: focuses the element a locator points at, as Playwright's `locator.focus()` does
 * (`view.user.focus`), within the action timeout. Vitest's `userEvent` has no
 * focus action.
 */
export function ufFocus(
	context: FocusCommandContext,
	locator: SerializedLocatorLike,
): Promise<void> {
	return context.iframe.locator(locator.selector).focus();
}

/** What the input command needs from Vitest's command context (Playwright provider). */
export interface InputContext {
	page: {
		mouse: {
			down(options: { clickCount: number }): Promise<void>;
			up(options: { clickCount: number }): Promise<void>;
			wheel(deltaX: number, deltaY: number): Promise<void>;
		};
		keyboard: {
			down(key: string): Promise<void>;
			up(key: string): Promise<void>;
			insertText(text: string): Promise<void>;
		};
	};
	iframe: {
		locator(selector: string): {
			isEnabled(): Promise<boolean>;
			isVisible(): Promise<boolean>;
			hover(options: { position?: { x: number; y: number } }): Promise<void>;
		};
	};
}

/**
 * `ufInput`: dispatches one input of a `view.user` action, so the browser side can settle the
 * page between two inputs, as the time between a person's would let it (ADR-0050). The move is
 * Playwright's hover, once the element is read as visible: an element that is not is refused, which
 * the hover would wait on until it timed out (ADR-0189). The hover waits until the element is
 * stable and the one under the point, then moves the mouse to the point Playwright's click would
 * press, or, where the request names an element to move `over`, to its point of that one (an
 * `<option>`'s `<select>`, in WebKit); a move before a click then refuses a disabled element, which that click would wait on
 * until it timed out. The presses and releases happen where the mouse is, as in Playwright's
 * click. A key is Playwright's keyboard's, and a character its US layout lacks is inserted as text
 * with no key, as Vitest's `userEvent.keyboard` does: its release does nothing.
 */
export async function ufInput(context: InputContext, request: InputRequest): Promise<InputResult> {
	const { mouse, keyboard } = context.page;
	switch (request.kind) {
		case "move": {
			const target = context.iframe.locator(request.locator.selector);
			const { over } = request;
			const hovered = over ? context.iframe.locator(over.locator.selector) : target;
			const position = over?.position ?? request.position;
			// The page is settled, so an element that is not visible stays so (ADR-0189): read once,
			// by Playwright's own read, which waits for nothing, where its hover would wait until it
			// timed out.
			if (!(await hovered.isVisible())) {
				throw new Error(
					`${request.locator.locator} is not visible: the pointer cannot reach it. Move onto it once it is visible.`,
				);
			}
			await hovered.hover(position ? { position } : {});
			// Checked once the element is there, never by a trial click: Playwright tries one by
			// pressing and releasing the mouse, which a listener the page added to the window before
			// Playwright's own blocking one would see.
			if (request.check === "click" && !(await target.isEnabled())) {
				throw new Error(
					`${request.locator.locator} is disabled: a click on it would do nothing. Click it once it is enabled.`,
				);
			}
			return { inserted: false };
		}
		case "press":
			await mouse.down({ clickCount: request.clickCount });
			return { inserted: false };
		case "release":
			await mouse.up({ clickCount: request.clickCount });
			return { inserted: false };
		case "wheel":
			await mouse.wheel(request.deltaX, request.deltaY);
			return { inserted: false };
		case "keydown":
			try {
				await keyboard.down(request.key);
				return { inserted: false };
			} catch (error) {
				if (!request.text || !UNKNOWN_KEY.test(String(error))) {
					throw error;
				}
				await keyboard.insertText(request.key);
				return { inserted: true };
			}
		case "keyup":
			await keyboard.up(request.key);
			return { inserted: false };
		default: {
			// The browser side builds every request, so this is a request a newer kind would add.
			const unknown: never = request;
			throw new TypeError(`ufInput: no input is ${JSON.stringify(unknown)}.`);
		}
	}
}

/** Playwright's refusal of a key its keyboard layout does not have. */
const UNKNOWN_KEY = /Unknown key: /;

/** What the input reset needs from Vitest's command context (Playwright provider). */
export interface InputCommandContext {
	page: { mouse: { move(x: number, y: number): Promise<void> } };
	frame(): Promise<{
		frameElement(): Promise<{
			boundingBox(): Promise<{ x: number; y: number; width: number; height: number } | null>;
		}>;
	}>;
}

/**
 * `ufResetInput`: moves the mouse to the bottom right corner of the tester frame, off every mount
 * root (they sit at the top left), so the next test starts with nothing hovered. Vitest's
 * `unhover` hovers the body's centre instead, which is inside any wide root. The browser side
 * releases the keys and the focus (see `resetInput`).
 */
export async function ufResetInput(context: InputCommandContext): Promise<void> {
	const frame = await context.frame();
	const box = await (await frame.frameElement()).boundingBox();
	const { width, height } = box ?? VIEWPORT;
	await context.page.mouse.move((box?.x ?? 0) + width - 1, (box?.y ?? 0) + height - 1);
}

/** What the colour-scheme command needs from Vitest's command context (Playwright provider). */
export interface ColorSchemeContext {
	page: { emulateMedia(options: { colorScheme: ColorScheme }): Promise<void> };
}

/**
 * `ufColorScheme`: emulates the `prefers-color-scheme` a case opts into (`case.json`'s
 * `colorScheme`, ADR-0061) for the page its spec file runs in, before anything mounts. The setup
 * file sets it for every spec file, `light` by default, so no file runs in the scheme of the file
 * before it.
 */
export async function ufColorScheme(
	context: ColorSchemeContext,
	scheme: ColorScheme,
): Promise<void> {
	if (!COLOR_SCHEMES.includes(scheme)) {
		throw new TypeError(
			`ufColorScheme: ${JSON.stringify(scheme)} is not a colour scheme (${COLOR_SCHEMES.join(", ")}).`,
		);
	}
	await context.page.emulateMedia({ colorScheme: scheme });
}

/**
 * `ufComponentEvents`: the events the component of a case declares, from the project's own
 * compile of the case's main `.uf.tsx` (`recordCompiledModule`), so a mount listens to exactly
 * those (an undeclared `onX` would fall through to Vue's root as a native listener). The main
 * source is the case's only one, or the one its `case.json` names (ADR-0057): the spec mounts
 * it, and its children's events reach only it.
 */
export function ufComponentEvents(
	context: CommandProject,
	request: ComponentEventsRequest,
): ComponentEventsResult {
	const { target, harness } = projectHarness(context);
	return { events: compiledEvents(caseMainSource(harness, request.case), target) };
}

/** Every command the testing API needs, keyed by the name the browser calls. */
export const browserCommands: {
	ufArtefact: typeof ufArtefact;
	ufAriaSnapshot: typeof ufAriaSnapshot;
	ufVisualCapture: typeof ufVisualCapture;
	ufFocus: typeof ufFocus;
	ufInput: typeof ufInput;
	ufResetInput: typeof ufResetInput;
	ufColorScheme: typeof ufColorScheme;
	ufComponentEvents: typeof ufComponentEvents;
	ufSpecFinished: typeof ufSpecFinished;
} = {
	ufArtefact,
	ufAriaSnapshot,
	ufVisualCapture,
	ufFocus,
	ufInput,
	ufResetInput,
	ufColorScheme,
	ufComponentEvents,
	ufSpecFinished,
};

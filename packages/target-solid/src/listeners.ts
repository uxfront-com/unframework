// Listeners and template refs as Solid writes them (ADR-0047, ADR-0049).
//
// - A listener is Solid's event prop, by solid-js 1.9's own spelling (`onClick`, `onKeyDown`,
//   `onDblClick`): Solid delegates the events it lists to the document and listens natively to
//   the others (`focus`, `blur`, `change`, `submit`, `wheel`), which keeps the DOM's semantics
//   (`event-semantics`, native). A listener with an option is a native listener with its options,
//   `on:click={{ handleEvent, capture: true }}` (`event-capture`, `event-once` and
//   `event-passive`, native). A delegated listener runs when the event reaches the document,
//   after every native one: where the component also listens to a delegated event natively
//   after its target (`once`, `passive`), its other listeners of that event are native too,
//   `on:click={save}`, so they all run in the DOM's order and `stopPropagation()` stops them
//   alike (ADR-0047). A capture listener needs no such care: it runs before the event reaches its
//   target in any case.
// - Solid takes one listener of an event on an element (`solid/jsx-no-duplicate-props` counts
//   `onClick`, `on:click` and `oncapture:click` as one prop): the element's others of that
//   event (`onClickCapture` beside `onClick`) are added from its `ref` callback, with their
//   options, as `addEventListener` takes them, and so are all its listeners of one event and
//   phase where it has more than one (`onClick` and `onClickOnce`), in attribute order, so they
//   run in that order (ADR-0047). So is one of an event Solid's types give no prop on that
//   element (`encrypted` but on `<audio>` and `<video>`).
// - A `v-model` is its element's first listener of its event (ADR-0146). Beside one plain listener,
//   one event prop holds the write, then the listener's own code. Beside any other bubble ones,
//   the `ref` callback adds the write, then each of them. Where `modelText` listens from the `ref`
//   (src/models.ts), the native listeners of its events are added after it.
// - A template ref is a `let` the element's `ref` callback sets, and clears when the element is
//   removed (`onCleanup` in the callback runs when its branch is disposed): empty again, as the
//   other targets' refs are (ADR-0049).
import {
	codeNames,
	jsxExpression,
	js,
	parseStatementsSource,
	rewriteCode,
} from "@unframework.dev/codegen";
import type { ImportSet, JsxContext, Placeholders } from "@unframework.dev/codegen";
import type {
	Code,
	DirectiveAttribute,
	ElementNode,
	EventAttribute,
	Expression,
	FunctionCode,
	FunctionItem,
	Handler,
	ListenerAttribute,
	ModelAttribute,
	RefAttribute,
	UfComponent,
} from "@unframework.dev/ir";
import { walk } from "@unframework.dev/ir";

import type { ModelWrite } from "./models.ts";
import type { Narrowings } from "./narrowing.ts";
import { eventProp } from "./props.ts";
import type { SolidCode } from "./setup.ts";

type JsxAttributeItem = ReturnType<typeof js.jsxAttribute>;

/**
 * Solid's event prop for each DOM event the IR's vocabulary holds (`DOM_EVENTS`), as solid-js
 * 1.9.15's types spell it (`CustomEventHandlersCamelCase` in `solid-js/types/jsx.d.ts`): Solid
 * reads the event's name in lower case, so only the types care how it is spelled. `encrypted`
 * has none: its listener is `on:encrypted`. Pinned by test/listeners.test.ts.
 */
export const SOLID_EVENT_PROPS: ReadonlyMap<string, string> = new Map(
	Object.entries({
		abort: "onAbort",
		animationcancel: "onAnimationCancel",
		animationend: "onAnimationEnd",
		animationiteration: "onAnimationIteration",
		animationstart: "onAnimationStart",
		auxclick: "onAuxClick",
		beforeinput: "onBeforeInput",
		beforetoggle: "onBeforeToggle",
		blur: "onBlur",
		cancel: "onCancel",
		canplay: "onCanPlay",
		canplaythrough: "onCanPlayThrough",
		change: "onChange",
		click: "onClick",
		close: "onClose",
		command: "onCommand",
		compositionend: "onCompositionEnd",
		compositionstart: "onCompositionStart",
		compositionupdate: "onCompositionUpdate",
		contextmenu: "onContextMenu",
		copy: "onCopy",
		cut: "onCut",
		dblclick: "onDblClick",
		drag: "onDrag",
		dragend: "onDragEnd",
		dragenter: "onDragEnter",
		dragleave: "onDragLeave",
		dragover: "onDragOver",
		dragstart: "onDragStart",
		drop: "onDrop",
		durationchange: "onDurationChange",
		emptied: "onEmptied",
		ended: "onEnded",
		error: "onError",
		focus: "onFocus",
		focusin: "onFocusIn",
		focusout: "onFocusOut",
		formdata: "onFormData",
		fullscreenchange: "onFullscreenChange",
		fullscreenerror: "onFullscreenError",
		gotpointercapture: "onGotPointerCapture",
		input: "onInput",
		invalid: "onInvalid",
		keydown: "onKeyDown",
		keypress: "onKeyPress",
		keyup: "onKeyUp",
		load: "onLoad",
		loadeddata: "onLoadedData",
		loadedmetadata: "onLoadedMetadata",
		loadstart: "onLoadStart",
		lostpointercapture: "onLostPointerCapture",
		mousedown: "onMouseDown",
		mouseenter: "onMouseEnter",
		mouseleave: "onMouseLeave",
		mousemove: "onMouseMove",
		mouseout: "onMouseOut",
		mouseover: "onMouseOver",
		mouseup: "onMouseUp",
		paste: "onPaste",
		pause: "onPause",
		play: "onPlay",
		playing: "onPlaying",
		pointercancel: "onPointerCancel",
		pointerdown: "onPointerDown",
		pointerenter: "onPointerEnter",
		pointerleave: "onPointerLeave",
		pointermove: "onPointerMove",
		pointerout: "onPointerOut",
		pointerover: "onPointerOver",
		pointerup: "onPointerUp",
		progress: "onProgress",
		ratechange: "onRateChange",
		reset: "onReset",
		scroll: "onScroll",
		scrollend: "onScrollEnd",
		securitypolicyviolation: "onSecurityPolicyViolation",
		seeked: "onSeeked",
		seeking: "onSeeking",
		select: "onSelect",
		stalled: "onStalled",
		submit: "onSubmit",
		suspend: "onSuspend",
		timeupdate: "onTimeUpdate",
		toggle: "onToggle",
		touchcancel: "onTouchCancel",
		touchend: "onTouchEnd",
		touchmove: "onTouchMove",
		touchstart: "onTouchStart",
		transitioncancel: "onTransitionCancel",
		transitionend: "onTransitionEnd",
		transitionrun: "onTransitionRun",
		transitionstart: "onTransitionStart",
		volumechange: "onVolumeChange",
		waiting: "onWaiting",
		wheel: "onWheel",
	}),
);

/**
 * The events Solid's compiler delegates to the document (babel-plugin-jsx-dom-expressions
 * 0.40's `DelegatedEvents`): a listener of one runs when the event reaches the document. Pinned
 * by test/listeners.test.ts.
 */
export const DELEGATED_EVENTS: ReadonlySet<string> = new Set([
	"beforeinput",
	"click",
	"contextmenu",
	"dblclick",
	"focusin",
	"focusout",
	"input",
	"keydown",
	"keyup",
	"mousedown",
	"mousemove",
	"mouseout",
	"mouseover",
	"mouseup",
	"pointerdown",
	"pointermove",
	"pointerout",
	"pointerover",
	"pointerup",
	"touchend",
	"touchmove",
	"touchstart",
]);

/** How one element's listeners and template ref print. */
interface ElementPlan {
	/** The listeners its `ref` callback adds, in attribute order: all of an event's but its prop. */
	added: ReadonlyArray<EventAttribute>;
	/**
	 * The attribute the `ref` callback prints at: the template ref, the first added listener, or
	 * its first directive, whose callback calls each directive and a `v-model`'s helper (ADR-0099).
	 * An element with one directive and nothing else for a callback prints `ref={vX(() => value)}`.
	 */
	carrier: RefAttribute | EventAttribute | DirectiveAttribute | undefined;
	/** The directives it applies, in attribute order (ADR-0099). */
	directives: ReadonlyArray<DirectiveAttribute>;
	/** Its own listener that its `v-model`'s event prop runs after the write, or none. */
	merged: EventAttribute | undefined;
	/** Whether the `ref` adds its `v-model`'s write, before the listeners of that event. */
	write: boolean;
	/** Whether its `v-model`'s `modelText` listens before the listeners the `ref` adds. */
	helperFirst: boolean;
}

/** The dialect hooks that print listeners and template refs, for one output file. */
export interface SolidListeners {
	eventAttribute(
		attribute: EventAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<JsxAttributeItem>;
	refAttribute(
		attribute: RefAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<JsxAttributeItem>;
	/** A directive (ADR-0099): `ref={vFocusTrap(() => open())}`, or a call in the `ref` callback. */
	directiveAttribute(
		attribute: DirectiveAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<JsxAttributeItem>;
	/**
	 * Whether an element prints a `ref` callback of its own (a template ref, an added listener),
	 * which a `v-model`'s helper then joins.
	 */
	carries(element: ElementNode): boolean;
	/**
	 * A listener of a child's event, `onClear={clear}`: the handler takes its payload. `chained`,
	 * on the root component, calls the consumer's listener of an event the component passes on
	 * after it (ADR-0130): `passed` reads it, with the payload's names.
	 */
	componentEvent(
		attribute: ListenerAttribute,
		chained?: { passed: string; payload: ReadonlyArray<string> },
	): Array<JsxAttributeItem>;
	/**
	 * A component ref (ADR-0054): a `let` the `ref` callback sets to what the child exposes, or to
	 * its root element where it exposes nothing (`element`, ADR-0118), and clears when the child
	 * is disposed, as an element's (ADR-0049).
	 */
	componentRef(
		attribute: RefAttribute,
		element: boolean,
		forwarded?: string,
	): Array<JsxAttributeItem>;
	/**
	 * A listener of the element that takes what falls through, which calls the consumer's of the
	 * same event after its own (ADR-0118): `onClick={(event) => { save(); props.onClick?.(event);
	 * }}`. `passed` reads the consumer's, `props.onClick`, which the split leaves out of the
	 * others, so it does not replace this one.
	 */
	composedEventAttribute(
		attribute: EventAttribute,
		element: ElementNode,
		prop: string,
		passed: string,
		typed?: boolean,
	): Array<JsxAttributeItem>;
	/**
	 * The event prop of a `v-model`: the write, the element's own plain listener of the event, then
	 * the consumer's, which `passed` reads. None where the `ref` callback adds the write. `event` is
	 * the parameter of a handler that holds no listener of the element's own.
	 */
	modelListener(
		write: ModelWrite,
		element: ElementNode,
		event: string,
		passed: string | undefined,
	): Array<JsxAttributeItem>;
}

/** What a `ref` callback does besides the element's own: hand the element to the consumer's. */
export type ForwardedRef = (element: ElementNode) => string | undefined;

/** Listeners and template refs as Solid writes them (see the module comment). */
export function solidListeners(
	code: SolidCode,
	imports: ImportSet,
	placeholders: Placeholders,
	narrowings: Narrowings,
	modelRef: (
		element: ElementNode,
		context: JsxContext,
	) => ((parameter: string) => string) | undefined,
	modelWrite: (element: ElementNode, context: JsxContext) => ModelWrite | undefined,
	forwardedRef: ForwardedRef = () => undefined,
): SolidListeners {
	const native = nativeEvents(code.component);
	const plans = new WeakMap<ElementNode, ElementPlan>();
	const planOf = (element: ElementNode): ElementPlan => {
		let plan = plans.get(element);
		if (!plan) {
			plan = elementPlan(element, code.component, native);
			plans.set(element, plan);
		}
		return plan;
	};
	let parameter: string | undefined;
	let api: string | undefined;
	/**
	 * A listener's handler. `tracked` where `solid/reactivity` reads it as a handler (an `on…`
	 * prop's value, `addEventListener`'s argument), not where it is an options object's
	 * `handleEvent`, so an arrow it hands to a function needs no `untrack` (src/untracked.ts).
	 */
	const handler = ({ handler: written }: { handler: Handler }, tracked = true): string => {
		switch (written.kind) {
			case "Function":
				return code.component.bindings.find((entry) => entry.id === written.binding)!.name;
			case "Inline":
				// Inside a branch, what its test narrows is read through the branch's accessor.
				return code.client(narrowings.client(written.function), undefined, tracked);
			default:
				return unreachable(written);
		}
	};
	const expression = (text: string) => js.jsxExpressionContainer(placeholders.expression(text));
	/** The `ref` callback of an element: its template ref set and cleared, its added listeners. */
	const refCallback = (element: ElementNode, context: JsxContext): JsxAttributeItem => {
		parameter ??= imports.claim("element");
		const statements: Array<string> = [];
		const ref = element.attributes.find((attribute) => attribute.kind === "Ref");
		if (ref) {
			const { name } = code.component.bindings.find((binding) => binding.id === ref.binding)!;
			statements.push(
				`${name} = ${parameter};`,
				`${code.solid("onCleanup")}(() => {\n${name} = null;\n});`,
			);
		}
		// A `v-model`'s helper that needs the element (src/models.ts), in the same callback.
		const model = modelRef(element, context);
		const { added: listeners, helperFirst, write: writes } = planOf(element);
		if (model && helperFirst) {
			statements.push(model(parameter));
		}
		if (writes) {
			const write = modelWrite(element, context)!;
			statements.push(
				`${parameter}.addEventListener(${JSON.stringify(write.event)}, () => ${write.code(parameter)});`,
			);
		}
		for (const added of listeners) {
			const option = options(added);
			statements.push(
				`${parameter}.addEventListener(${JSON.stringify(added.event)}, ${handler(added)}${option ? `, { ${option} }` : ""});`,
			);
		}
		if (model && !helperFirst) {
			statements.push(model(parameter));
		}
		// Each directive's factory, called while the element renders, as its own `ref` would be.
		for (const directive of planOf(element).directives) {
			const value = code.fills.expression(directive.value, () =>
				rewriteCode(directive.value, code.component, code.rules, "pure"),
			);
			statements.push(`${directive.name}(() => ${value})(${parameter});`);
		}
		// The consumer's `ref`, where the element takes it beside its own (ADR-0118): Solid's props
		// type it the element or a callback, and a consumer's JSX always passes a callback.
		const forwarded = forwardedRef(element);
		if (forwarded) {
			statements.push(`if (typeof ${forwarded} === "function") ${forwarded}(${parameter});`);
		}
		const [only] = statements;
		const body =
			statements.length === 1 && !ref && !forwarded
				? only!.slice(0, -1)
				: `{\n${statements.join("\n")}\n}`;
		return js.jsxAttribute("ref", expression(`(${parameter}) => ${body}`));
	};
	return {
		eventAttribute(attribute, element, context) {
			// A native listener on a component falls through to its root (ADR-0118): the event prop
			// Solid's types give the element it lands on, which its spread listens with.
			if (isComponentTag(element.tag)) {
				const prop = SOLID_EVENT_PROPS.get(attribute.event) ?? `on:${attribute.event}`;
				return [js.jsxAttribute(prop, expression(handler(attribute)))];
			}
			const plan = planOf(element);
			// The `v-model`'s event prop runs it (`modelListener`).
			if (plan.merged === attribute) {
				return [];
			}
			if (plan.added.includes(attribute)) {
				return plan.carrier === attribute ? [refCallback(element, context)] : [];
			}
			const option = options(attribute);
			if (option) {
				return [
					js.jsxAttribute(
						`on:${attribute.event}`,
						expression(`{ handleEvent: ${handler(attribute, false)}, ${option} }`),
					),
				];
			}
			const prop = SOLID_EVENT_PROPS.get(attribute.event);
			const name = prop && !native.has(attribute.event) ? prop : `on:${attribute.event}`;
			return [js.jsxAttribute(name, expression(handler(attribute)))];
		},
		refAttribute(_attribute, element, context) {
			return [refCallback(element, context)];
		},
		directiveAttribute(attribute, element, context) {
			const plan = planOf(element);
			if (plan.carrier !== attribute) {
				return [];
			}
			// The element's one ref is the factory's callback itself, unless a `v-model`'s helper or
			// another directive needs the element too: then one callback calls each.
			if (plan.directives.length === 1 && !modelRef(element, context) && !forwardedRef(element)) {
				const value = jsxExpression(attribute.value, context);
				return [
					js.jsxAttribute(
						"ref",
						js.jsxExpressionContainer(
							js.callExpression(js.identifier(attribute.name), [js.arrowFunction([], value)]),
						),
					),
				];
			}
			return [refCallback(element, context)];
		},
		carries: (element) => planOf(element).carrier !== undefined,
		componentEvent(attribute, chained) {
			const value = chained ? composedHandler(attribute.handler, chained) : handler(attribute);
			return [js.jsxAttribute(eventProp(attribute.event), expression(value))];
		},
		componentRef(attribute, element, forwarded) {
			const held = element
				? (parameter ??= imports.claim("element"))
				: (api ??= imports.claim("api"));
			const { name } = code.component.bindings.find((binding) => binding.id === attribute.binding)!;
			const statements = [
				`${name} = ${held};`,
				`${code.solid("onCleanup")}(() => {\n${name} = null;\n});`,
				...(forwarded ? [`if (typeof ${forwarded} === "function") ${forwarded}(${held});`] : []),
			];
			return [js.jsxAttribute("ref", expression(`(${held}) => {\n${statements.join("\n")}\n}`))];
		},
		composedEventAttribute(attribute, _element, prop, passed, typed) {
			// On a `<component is>` root, Solid types the listener as each tag's, which no one
			// parameter type fits: it is checked as the consumer's, which takes the event of whichever
			// tag renders (ADR-0122).
			const handler = composedHandler(attribute.handler, { passed });
			return [
				js.jsxAttribute(
					prop,
					expression(typed ? `(${handler}) satisfies typeof ${passed}` : handler),
				),
			];
		},
		modelListener(write, element, event, passed) {
			const { merged, write: added } = planOf(element);
			if (added) {
				return [];
			}
			const name = SOLID_EVENT_PROPS.get(write.event)!;
			if (merged) {
				return [
					js.jsxAttribute(name, expression(composedHandler(merged.handler, { passed, write }))),
				];
			}
			const body = write.code(`${event}.currentTarget`);
			return [
				js.jsxAttribute(
					name,
					expression(
						passed
							? `(${event}) => {\n${body};\n${passed}?.(${event});\n}`
							: `(${write.readsControl ? event : ""}) => ${body}`,
					),
				),
			];
		},
	};

	/**
	 * The handler that runs a listener's own, then the consumer's, as Vue chains them (ADR-0118),
	 * and before both a `v-model`'s write, where the element has one of the event (ADR-0146).
	 * An inline handler's statements come first, then the call: in a `finally` where they may
	 * return early, and an async one, whose statements after an `await` run later, is called as it
	 * is. A component event's listener takes its payload, the names `payload` gives (ADR-0130); a
	 * DOM listener takes its event.
	 */
	function composedHandler(
		written: Handler,
		{
			passed,
			payload = ["event"],
			write,
		}: { passed?: string | undefined; payload?: ReadonlyArray<string>; write?: ModelWrite },
	): string {
		const first = (names: ReadonlyArray<string>) =>
			write ? `${write.code(`${names[0]!}.currentTarget`)};\n` : "";
		const then = (names: ReadonlyArray<string>) =>
			passed ? `\n${passed}?.(${names.join(", ")});` : "";
		/** The handler's head: without the parameters where nothing in it reads them. */
		const head = (names: ReadonlyArray<string>, read: boolean) =>
			`(${passed || write?.readsControl || read ? names.join(", ") : ""}) =>`;
		/** The handler's parameters: `taken`'s first, then the payload's, each a name of its own. */
		const parameters = (texts: ReadonlyArray<string>, taken: ReadonlyArray<string> = []) => {
			const names = [...taken];
			for (const base of payload.slice(taken.length)) {
				names.push(eventName([...texts, ...names, write?.value?.code ?? ""], base));
			}
			return names;
		};
		switch (written.kind) {
			case "Function": {
				const { name } = code.component.bindings.find((entry) => entry.id === written.binding)!;
				const fn = code.component.setup.find(
					(item): item is FunctionItem =>
						item.kind === "Function" && item.binding === written.binding,
				)?.function;
				const names = parameters([name]);
				const argument = fn && fn.parameters.length === 0 ? "" : names.join(", ");
				return `${head(names, argument !== "")} {\n${first(names)}${name}(${argument});${then(names)}\n}`;
			}
			case "Inline": {
				const fn = narrowings.client(written.function);
				const simple =
					!(fn.async && passed) &&
					!(write?.value && !fn.expression && redeclares(fn.body, write.value)) &&
					fn.parameters.length <= payload.length &&
					fn.parameters.every(
						(parameter) => parameter.name !== undefined && !parameter.rest && !parameter.default,
					);
				const body = code.body(fn, true);
				if (simple) {
					const names = parameters(
						[body],
						fn.parameters.map((parameter) => parameter.name!),
					);
					// Untyped, so Solid types it as the consumer's listener takes it, which the own
					// listener's type, Solid's or the DOM's, takes too.
					const start = `${fn.async ? "async " : ""}${head(names, fn.parameters.length > 0)} {\n${first(names)}`;
					if (fn.expression) {
						return `${start}${statementExpression(body)};${then(names)}\n}`;
					}
					const statements = body.slice(1, -1).trim();
					return passed && returnsEarly(body)
						? `${start}try {\n${statements}\n} finally {${then(names)}\n}\n}`
						: `${start}${statements}${then(names)}\n}`;
				}
				const own = code.client(fn, undefined, true);
				const names = parameters([own]);
				const argument = fn.parameters.length ? names.join(", ") : "";
				return `${head(names, argument !== "")} {\n${first(names)}(${own})(${argument});${then(names)}\n}`;
			}
			default:
				return unreachable(written);
		}
	}

	/** A composed handler's parameter, `base`, unless the code it holds reads that name. */
	function eventName(texts: ReadonlyArray<string>, base = "event"): string {
		const read = new RegExp(`(?<![\\w$.])${base.replaceAll("$", String.raw`\$`)}(?![\\w$])`);
		return texts.some((text) => read.test(text)) ? imports.claim(base) : base;
	}
}

/**
 * Whether a handler's block body declares a name a `v-model`'s value reads (a radio's `value={YEARLY}`
 * beside a local `YEARLY`), which the write would then read in the same block. The analyzer
 * reports a local that shadows any name but a module's (UF3024).
 */
function redeclares(body: Code, value: Expression): boolean {
	const texts = ({ code, refs, span }: Code | Expression) =>
		refs.map((ref) => code.slice(ref.span.start - span.start, ref.span.end - span.start));
	const read = new Set(texts(body));
	const names = codeNames(body.code, "statements");
	return texts(value).some((name) => names.has(name) && !read.has(name));
}

/** An expression as a statement: one that would read as a block or a declaration is wrapped. */
function statementExpression(code: string): string {
	return /^\s*(?:\{|function\b|class\b|let\s*\[)/.test(code) ? `(${code})` : code;
}

/** Whether a block body returns before its end: a `return` outside the functions it holds. */
function returnsEarly(body: string): boolean {
	return holdsReturn(parseStatementsSource(body.slice(1, -1)).statements);
}

/** Whether part of an AST holds a `return` of its own function: not one of a function it holds. */
function holdsReturn(node: unknown): boolean {
	if (Array.isArray(node)) {
		return node.some(holdsReturn);
	}
	if (!node || typeof node !== "object") {
		return false;
	}
	const { type } = node as { type?: unknown };
	if (type === "ReturnStatement") {
		return true;
	}
	if (
		type === "FunctionDeclaration" ||
		type === "FunctionExpression" ||
		type === "ArrowFunctionExpression" ||
		type === "ClassDeclaration" ||
		type === "ClassExpression"
	) {
		return false;
	}
	return Object.entries(node).some(([key, value]) => key !== "parent" && holdsReturn(value));
}

/** Whether a tag names a component (`Field`, Solid's `Dynamic`): an element's is lower case. */
function isComponentTag(tag: string): boolean {
	return /^[A-Z]/.test(tag);
}

/**
 * The element's own listeners Solid writes as event props (`onClick`): not one its `ref`
 * callback adds, one with an option, or one of an event its listeners take natively
 * (`on:click`).
 */
export function eventProps(element: ElementNode, component: UfComponent): Array<EventAttribute> {
	const native = nativeEvents(component);
	const { added, merged } = elementPlan(element, component, native);
	return element.attributes.filter(
		(attribute): attribute is EventAttribute =>
			attribute.kind === "Event" &&
			!added.includes(attribute) &&
			attribute !== merged &&
			options(attribute) === undefined &&
			SOLID_EVENT_PROPS.has(attribute.event) &&
			!native.has(attribute.event),
	);
}

/**
 * The delegated events a component's plain listeners listen to natively: those it also listens
 * to natively in the target or bubble phase (`once`, `passive`), which run before a delegated
 * listener would, wherever it is (ADR-0047).
 */
function nativeEvents(component: UfComponent): Set<string> {
	const native = new Set<string>();
	walk(component.render, {
		enter(node) {
			if (node.kind !== "Element") {
				return;
			}
			for (const attribute of node.attributes) {
				if (attribute.kind !== "Event" || !DELEGATED_EVENTS.has(attribute.event)) {
					continue;
				}
				if (attribute.once || attribute.passive || needsDomType(attribute, component)) {
					native.add(attribute.event);
				}
			}
		},
	});
	return native;
}

/**
 * Whether a listener's handler takes its event as the DOM types it where Solid's types say less:
 * `click`'s `PointerEvent` (lib.dom), which Solid's props type a `MouseEvent`. Such a handler
 * fails L4 as any prop's value, so its element's `ref` callback adds it, as `addEventListener`
 * types it; the component's other listeners of the event are native too (see
 * {@link nativeEvents}).
 */
function needsDomType(attribute: EventAttribute, component: UfComponent): boolean {
	const { handler } = attribute;
	let fn: FunctionCode | undefined;
	switch (handler.kind) {
		case "Inline":
			fn = handler.function;
			break;
		case "Function":
			fn = component.setup.find(
				(item): item is FunctionItem =>
					item.kind === "Function" && item.binding === handler.binding,
			)?.function;
			break;
		default:
			unreachable(handler);
	}
	const type = fn?.parameters[0]?.type?.code.trim();
	return type !== undefined && SOLID_NARROWER_TYPES.get(attribute.event) === type;
}

/** The events whose DOM interface Solid's props type as a wider one, by that DOM interface. */
const SOLID_NARROWER_TYPES: ReadonlyMap<string, string> = new Map([["click", "PointerEvent"]]);

/**
 * Which of an element's listeners its `ref` callback adds. Solid takes one prop per event, and
 * its compiler orders an element's `ref` and native listener props by their attributes, in
 * reverse: so where an element listens to one event more than once in one phase (`onClick` and
 * `onClickOnce`), the `ref` callback adds all of them, in attribute order, and they run in that
 * order (ADR-0047). Of an event's listeners, one that is alone in its phase is the prop (a bubble
 * one before a capture one), and the others are added. An event Solid's types give no element of
 * this tag (`encrypted` but on media), or a handler that takes its event as the DOM types it, can
 * only be added.
 *
 * A `v-model` is its element's first listener of its event, as Vue runs it (ADR-0146). Beside one
 * plain listener, its event prop holds both. Beside any other bubble ones, the `ref` callback adds
 * its write, then each of them. Where `modelText` listens from the `ref`, the listeners that would
 * run before it are added after it. A capture listener is added beside the prop.
 */
function elementPlan(
	element: ElementNode,
	component: UfComponent,
	native: ReadonlySet<string>,
): ElementPlan {
	const listeners = element.attributes.filter(
		(attribute): attribute is EventAttribute => attribute.kind === "Event",
	);
	const model = element.attributes.find(
		(attribute): attribute is ModelAttribute => attribute.kind === "Model",
	);
	const written = model && modelEvent(model);
	const helped = model && !written ? modelTextEvents(model) : [];
	let merged: EventAttribute | undefined;
	let write = false;
	let helperFirst = false;
	const props = new Set<EventAttribute>();
	for (const event of new Set(listeners.map((listener) => listener.event))) {
		const same = listeners.filter((listener) => listener.event === event);
		const bubble = same.filter((listener) => !listener.capture);
		if (event === written) {
			const [only] = bubble;
			if (bubble.length === 1 && !options(only!) && !native.has(event)) {
				merged = only;
			} else {
				write = bubble.length > 0;
			}
			continue;
		}
		// A delegated listener runs after the helper's native one wherever it is written.
		const afterHelper =
			helped.includes(event) &&
			bubble.length > 0 &&
			(native.has(event) || !DELEGATED_EVENTS.has(event));
		helperFirst ||= afterHelper;
		const alone = (capture: boolean) => {
			const phase = same.filter((listener) => Boolean(listener.capture) === capture);
			return phase.length === 1 ? phase[0] : undefined;
		};
		const own = [afterHelper ? undefined : alone(false), alone(true)].find(
			(listener) =>
				listener !== undefined &&
				typedOn(listener.event, element.tag) &&
				!needsDomType(listener, component),
		);
		if (own) {
			props.add(own);
		}
	}
	const added = listeners.filter((listener) => !props.has(listener) && listener !== merged);
	const ref = element.attributes.find(
		(attribute): attribute is RefAttribute => attribute.kind === "Ref",
	);
	const directives = element.attributes.filter(
		(attribute): attribute is DirectiveAttribute => attribute.kind === "Directive",
	);
	return {
		added,
		carrier: ref ?? added[0] ?? directives[0],
		directives,
		merged,
		write,
		helperFirst,
	};
}

/** The elements whose type in Solid's JSX takes `encrypted` (`MediaHTMLAttributes`). */
const MEDIA_ELEMENTS: ReadonlySet<string> = new Set(["audio", "video"]);

/**
 * Whether Solid's types give an element of a tag a prop for an event: every event of
 * {@link SOLID_EVENT_PROPS} on every element, and `encrypted` (`on:encrypted`) on media ones.
 */
function typedOn(event: string, tag: string): boolean {
	return SOLID_EVENT_PROPS.has(event) || (event === "encrypted" && MEDIA_ELEMENTS.has(tag));
}

/** The event a `v-model`'s event prop listens to, or none where `modelText` listens from the `ref`. */
export function modelEvent(attribute: ModelAttribute): "input" | "change" | undefined {
	if (attribute.trim || attribute.lazy || attribute.number || attribute.control === "number") {
		return undefined;
	}
	return attribute.control === "text" || attribute.control === "textarea" ? "input" : "change";
}

/** The events `modelText` listens to natively for a `v-model` (src/models.ts). */
function modelTextEvents(attribute: ModelAttribute): ReadonlyArray<string> {
	return attribute.lazy ? ["change"] : ["input", "change"];
}

/**
 * The event prop an element's `v-model` prints: none where `modelText` or the element's `ref`
 * callback listens for it.
 */
export function modelProp(element: ElementNode, component: UfComponent): string | undefined {
	const model = element.attributes.find(
		(attribute): attribute is ModelAttribute => attribute.kind === "Model",
	);
	const event = model && modelEvent(model);
	return event && !elementPlan(element, component, nativeEvents(component)).write
		? SOLID_EVENT_PROPS.get(event)
		: undefined;
}

/** A listener's option as `addEventListener` takes it, `capture: true`, or none. */
function options(attribute: EventAttribute): string | undefined {
	if (attribute.capture) {
		return "capture: true";
	}
	if (attribute.once) {
		return "once: true";
	}
	if (attribute.passive) {
		return "passive: true";
	}
	return undefined;
}

/** The `never` default of an exhaustive switch: a kind added to a union fails type checking. */
function unreachable(value: never): never {
	throw new Error(`Unexpected IR value: ${JSON.stringify(value)}`);
}

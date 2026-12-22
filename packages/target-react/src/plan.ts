// What React needs to know about a component before it prints one statement (ADR-0046):
// which state client code writes (a mirror ref beside it, so every client read after a write sees
// it), which derived values client code reads (a live getter over the mirrors), which props and
// events deferred code reads (a prop mirror, synced after every render), which setup values and
// functions capture nothing of the component (hoisted to module scope), which local functions a
// template calls (printed for render, with a client variant where client code needs mirrors),
// and which listeners React's synthetic events cannot keep the DOM's semantics for (native). The
// names the output introduces are claimed here, after the source's own, in a fixed order (P8).
import {
	addPassThroughImports,
	codeKind,
	codeNames,
	moduleHelperName,
	ImportSet,
	parseCodeSource,
	pascalCase,
	readsElementScope,
	sourceNames,
	typeNames,
	tagAttributes,
} from "@unframework.dev/codegen";
import {
	codeOf,
	expressionsOf,
	functionsOf,
	summarize,
	summarizeCode,
	walk,
} from "@unframework.dev/ir";
import type {
	Binding,
	BindingId,
	BindingKind,
	Code,
	ComponentNode,
	ComposableApi,
	ComposableMemberApi,
	DirectiveAttribute,
	DynamicNode,
	Expression,
	ElementNode,
	EventAttribute,
	FunctionCode,
	FunctionSummary,
	ModelAttribute,
	Parameter,
	RefAttribute,
	RenderNode,
	Span,
	TypeText,
	UfComponent,
	UfComposable,
	UfModule,
	UseItem,
} from "@unframework.dev/ir";

import { componentFallthroughTags, planComposition, refFallthroughOwn } from "./composition.ts";
import type { CompositionPlan } from "./composition.ts";
import { directiveRefBase, directivesInPostOrder } from "./directive.ts";
import { elementInterface } from "./elements.ts";
import { synthetic } from "./events.ts";
import { SHARED_HELPER_NAMES } from "./shared-names.ts";

/** A `state` binding: `const [count, setCount] = useState(…)`, and its mirror when written. */
export interface StatePlan {
	name: string;
	/** The setter: absent when no code writes the state (an unused setter fails L5). */
	setter?: string;
	/**
	 * The mirror ref client code reads and writes, `countRef`: present when client code writes,
	 * and for a state a composable returns.
	 */
	mirror?: string;
	/** `currentOn()`: the live reader of a state a composable returns (ADR-0069). */
	current?: string;
}

/** A `derived` binding: `const total = useMemo(…)`, and its live getter when client code reads it. */
export interface DerivedPlan {
	name: string;
	/** Whether render code reads the memo: otherwise only the live getter is printed. */
	memo: boolean;
	/** `currentTotal()`: the getter over the mirrors, which client code calls. */
	current?: string;
}

/**
 * A member a composable's call destructures (ADR-0069): `on`, or `matches: wide`, and for a ref of
 * state or a derived value the hook's live reader, `currentMatches: currentWide`, which client code
 * calls. Each is destructured only where the output reads it, which `read` records as it prints.
 */
export interface UsedPlan {
	/** The call. */
	item: UseItem;
	/** The member's name in the composable's API. */
	member: string;
	/** The local the source destructures it to. */
	local: string;
	/** The live reader: its member name, by the API's rule (`liveReaderNames`), and its local. */
	reader?: { member: string; local: string };
	/** Whether the output reads the member's render value, and whether it calls its live reader. */
	read: { render: boolean; client: boolean };
}

/** An event the component declares (ADR-0012): the prop a consumer passes as its listener. */
export interface EventPlan {
	/** The prop: `onChange` for `change`. */
	prop: string;
	/** How code reads it: the destructured local (`onChange`, renamed where taken), or `props.onChange`. */
	local: string;
	/** The prop mirror deferred code calls it through, `onChangeRef`. */
	mirror?: string;
	/** Whether any code emits it: only those are destructured. */
	emitted: boolean;
}

/** How each listener is attached: React's synthetic prop, or a native listener. */
export type ListenerMode = "synthetic" | "native";

/**
 * An element with native listeners: its ref callback adds them. The callback is declared once
 * for the instance's life (`const [nameListeners] = useState(() => …)`), so React never removes
 * and adds the listeners again as it renders; one written in place, a new function each render,
 * only where a listener reads the list row the element is in, or a value its branch narrows.
 */
export interface NativeElement {
	/**
	 * The native listeners in attribute order, those of one event and phase together. An empty
	 * group is the `change` of a lazy field with no such listener: its `v-model`'s write alone.
	 */
	groups: Array<Array<EventAttribute>>;
	/**
	 * The handlers of the groups around a `<select>` (`PlannedListener.around`), declared once,
	 * which the native listener and the element's `onChange` both call: `formChange`.
	 */
	handlers: Map<ReadonlyArray<EventAttribute>, string>;
	/** The ref callback's name, when it is declared once. */
	callback?: string;
}

/**
 * A `<textarea>`'s `v-model`, whose ref callback puts the caret after the text once React has
 * mounted it (ADR-0060). react-dom fills the field as its default value, which leaves the caret
 * at the start, where Vue sets its value and the caret ends after the text: the next key a person
 * types would land before it. The callback is declared once, so it runs only when the element is
 * added: the element's own, named here, or the callback of its native listeners.
 */
export interface Caret {
	element: ElementNode;
	/** The callback's name, where the element has no native listeners. */
	callback?: string;
}

/** A listener's element, and how React's output attaches it. */
export interface PlannedListener {
	element: ElementNode;
	mode: ListenerMode;
	/**
	 * Whether it's a native bubble `change` on an element that may hold a `<select>`, whose
	 * `v-model` React writes after every native listener: the element then hears the select's
	 * `change` in an `onChange` beside the native listener (`fromSelect`, ADR-0155).
	 */
	around?: boolean;
}

/**
 * A `v-model_lazy`, which the field's native `change` listener writes before the field's own
 * listeners and every one around it, as Vue does. The listener clears the field's draft, so the
 * field shows the model again (ADR-0149, ADR-0155).
 */
export interface Draft {
	element: ElementNode;
	/** The field's props, `cityField`. */
	field: string;
	/** What clears the draft, `setCityDraft`. */
	setter: string;
}

/** The analysis of one component, or of one composable's hook, for the React target. */
export interface ReactPlan {
	/**
	 * The setup owner: the component, or a composable as one, with its parameters' bindings and
	 * its setup, no props and nothing to render (ADR-0069).
	 */
	readonly owner: UfComponent;
	/** The composable whose hook this plans, when it plans one. */
	readonly composable?: UfComposable;
	readonly module: UfModule;
	/** The output file's imports and names. */
	readonly names: ImportSet;
	readonly bindings: ReadonlyMap<BindingId, Binding>;
	readonly summaries: ReadonlyMap<BindingId, FunctionSummary>;
	readonly state: ReadonlyMap<BindingId, StatePlan>;
	/** The state and the models the component's own code writes, beside a `v-model` that binds them. */
	readonly codeWrites: ReadonlySet<BindingId>;
	readonly derived: ReadonlyMap<BindingId, DerivedPlan>;
	/** The `localConst` and `localFn` bindings printed at module scope. */
	readonly hoisted: ReadonlySet<BindingId>;
	/**
	 * The props deferred code reads, by binding, and a composable's getter and callback
	 * arguments: their mirror refs.
	 */
	readonly propMirrors: ReadonlyMap<BindingId, string>;
	/** What each composable's call destructures, by the member's `used*` binding (ADR-0069). */
	readonly used: ReadonlyMap<BindingId, UsedPlan>;
	/** The events, by name, in declaration order. */
	readonly events: ReadonlyMap<string, EventPlan>;
	/** The generated interface of the events' props, `CounterEvents`. */
	readonly eventsInterface?: string;
	/** The local functions a template or the setup's values call: printed for render. */
	readonly renderFunctions: ReadonlySet<BindingId>;
	/** The client variants of render functions whose client spelling differs. */
	readonly clientVariants: ReadonlyMap<BindingId, string>;
	/** Each listener's element and how it is attached. */
	readonly listeners: ReadonlyMap<EventAttribute, PlannedListener>;
	/** The guards of the listeners that run once, by listener. */
	readonly onceGuards: ReadonlyMap<EventAttribute, string>;
	/** The elements with native listeners, in render order. */
	readonly nativeElements: ReadonlyMap<ElementNode, NativeElement>;
	/** The `<textarea>` models whose ref callback places the caret, in render order. */
	readonly carets: ReadonlyMap<ModelAttribute, Caret>;
	/** The lazy models, which their field's native `change` listener writes. */
	readonly drafts: ReadonlyMap<ModelAttribute, Draft>;
	/** The DOM interface of the element each template ref attribute is on (`HTMLInputElement`). */
	readonly refInterfaces: ReadonlyMap<RefAttribute, string>;
	/**
	 * The reads, by their start, that a conditional of the template narrows for a handler written
	 * in its branch: they read the rendered value, which TypeScript narrows there as in the
	 * source, never a mirror.
	 */
	readonly narrowedReads: ReadonlySet<number>;
	/** How each local function that takes an event is attached: what its parameter is typed as. */
	readonly eventModes: ReadonlyMap<BindingId, ReadonlySet<ListenerMode>>;
	/** Where each write that is a statement stands: in a list of statements, or alone. */
	readonly writePositions: ReadonlyMap<number, "list" | "single">;
	/** The local `nextTick`, from `useNextTick()`, when code calls it. */
	readonly nextTick?: string;
	/** The inline helpers, claimed as they are needed. */
	readonly helpers: {
		listen?: string;
		fromSelect?: string;
		once?: string;
		nextTick?: string;
		refObject?: string;
		toggle?: string;
		modelText?: string;
		looseToNumber?: string;
		modelDraft?: string;
		/**
		 * The portal helper, the store subscription it passes `useSyncExternalStore`, and the local
		 * that says the component has mounted, where the template holds a `<Teleport>` (ADR-0098).
		 */
		teleport?: TeleportNames;
		/** The inline components a `<Transition>` runs through, where the template holds one (ADR-0100). */
		transition?: TransitionNames;
		/**
		 * The inline hooks a directive's element calls, and the hooks' type (ADR-0099): `hook` for
		 * a use whose value the component reads once, `each` for one whose value each element passes
		 * its ref callback (ADR-0108).
		 */
		directive?: { hook?: string; each?: string; hooks: string; queue: string };
		/**
		 * The inline helper that joins an element's ref callbacks, where a directive whose value reads
		 * the row makes its own as the row renders beside another (ADR-0108), claimed as it prints.
		 */
		mergeRefs?: string;
		/**
		 * The inline helper that leaves the styled parents' scope attributes out of the props' rest,
		 * where an element other than the root spreads it (ADR-0118).
		 */
		restAttributes?: string;
		/** The names a setup that awaits takes (ADR-0101), where it does. */
		async?: AsyncSetupNames;
	};
	/** Children, slots, models, fallthrough, expose, context and `<component is>` (ADR-0054). */
	readonly composition: CompositionPlan;
	/**
	 * The ref callback each directive's call returns (ADR-0099), or the function that makes one from
	 * an element's value (ADR-0108), in a post-order of the elements, the order the calls are
	 * declared in.
	 */
	readonly directiveRefs: Map<DirectiveAttribute, string>;
	/**
	 * The directives whose value reads a list's row or a scoped fill's props (ADR-0108): the
	 * element's callback is made from its own value as the row renders.
	 */
	readonly elementDirectives: Set<DirectiveAttribute>;
}

/**
 * Plans a component's React output, or a composable's hook, given the composable and its setup
 * owner (`composable.ts`). A hook hands what it returns to its caller (ADR-0069): its functions
 * are stable, as a function passed as a value is, its state keeps a mirror and a live reader,
 * and its derived values a memo and a live getter.
 */
export function planComponent(
	component: UfComponent,
	module: UfModule,
	composable?: UfComposable,
	shares = false,
): ReactPlan {
	const bindings = new Map(component.bindings.map((binding) => [binding.id, binding]));
	const kindOf = (id: BindingId) => bindings.get(id)?.kind;
	// A composable's returned functions, and a directive's value that is a setup function, which
	// its hooks call (ADR-0099), run as client code a value passed out of the component runs.
	const passedToDirectives = directiveFunctionValues(component);
	const returned = new Set([
		...(composable?.returns.map((member) => member.binding) ?? []),
		...passedToDirectives.keys(),
	]);
	const summaries = new Map(
		[...summarize(component)].map(([id, summary]) => [
			id,
			returned.has(id) ? { ...summary, escapes: true } : summary,
		]),
	);
	// The getter and callback arguments, which deferred code reads through mirrors, as props.
	const mirrorable = new Set(
		composable?.parameters.flatMap(({ kind, binding }) => (kind === "value" ? [] : [binding])),
	);

	const listeners = listenerModes(component, module);
	const eventModes = eventParameterModes(component, listeners);
	const names = new ImportSet(reservedNames(component, module, listeners, eventModes));
	// A source's components are joined into one module where it is loaded (ADR-0053), and a
	// `.uf.ts` module's hooks too (ADR-0069): each claims its helpers from bases of its own
	// (`cx_1`), past the names any other declares.
	const owners = composable ? (module.composables ?? []).map(setupOwner) : module.components;
	const index = owners.findIndex((each) => each.name === component.name);
	const reserved = owners.map((each) => {
		const modes = listenerModes(each, module);
		return reservedNames(each, module, modes, eventParameterModes(each, modes));
	});
	for (const helper of HELPER_NAMES) {
		if (shares && SHARED_HELPER_NAMES.includes(helper)) {
			continue;
		}
		const { base, others } = moduleHelperName(helper, reserved, index);
		names.reserve(...others);
		names.scope.rebase(helper, base);
	}
	// A shared helper (ADR-0121) is imported by every component of the source under one name, the
	// module's own unless a component declares it, so their imports are one line in the join: each
	// leaves every name of the helper's that any of them declares.
	// A child a component of the source imports binds its name in the join too, rendered or not.
	const imported = (module.imports ?? []).flatMap((entry) => entry.names.map(({ local }) => local));
	for (const helper of shares ? SHARED_HELPER_NAMES : []) {
		const own = new RegExp(`^${helper}(?:_\\d+)*$`);
		for (const each of [...reserved, imported]) {
			for (const name of each) {
				if (own.test(name)) {
					names.reserve(name);
				}
			}
		}
	}
	// The imports that pass through, which the render reads as written (ADR-0064).
	addPassThroughImports(component, module, names);
	const nativeElements = nativeElementsOf(component, listeners);
	const narrowedReads = narrowedReadsOf(component);
	const stable = (groups: ReadonlyArray<Array<EventAttribute>>) =>
		stableCallback(groups, kindOf, narrowedReads);

	// Client code: the inline handlers, the functions handlers name or client code calls, and
	// every watch callback, effect and hook.
	const clientFunctions = new Set<FunctionCode>();
	const functionItems = new Map<BindingId, FunctionCode>();
	for (const item of component.setup) {
		if (item.kind === "Function") {
			functionItems.set(item.binding, item.function);
		}
	}
	for (const { function: fn, role } of functionsOf(component)) {
		if (role === "handler" || role === "watch" || role === "watchEffect" || role === "lifecycle") {
			clientFunctions.add(fn);
		}
	}
	for (const [listener] of listeners) {
		if (listener.handler.kind === "Function") {
			const fn = functionItems.get(listener.handler.binding);
			if (fn) {
				clientFunctions.add(fn);
			}
		}
	}
	// A composable's callback argument runs in the caller's client code, as a handler does: the
	// hook calls the one its caller's last render passed (ADR-0069).
	for (const item of component.setup) {
		if (item.kind !== "Use") {
			continue;
		}
		for (const argument of item.arguments) {
			if (argument.kind === "Callback") {
				clientFunctions.add(argument.callback);
			}
		}
	}
	for (const [id, summary] of summaries) {
		if (summary.escapes) {
			clientFunctions.add(functionItems.get(id)!);
		}
	}
	// What the component exposes runs when its parent calls it, as a handler does (ADR-0054).
	for (const id of component.exposes?.functions ?? []) {
		clientFunctions.add(functionItems.get(id)!);
	}
	// What client code calls, transitively.
	for (const fn of clientFunctions) {
		for (const reference of fn.body.refs) {
			if (reference.kind !== "Binding" || kindOf(reference.binding) !== "localFn") {
				continue;
			}
			const callee = functionItems.get(reference.binding);
			if (callee) {
				clientFunctions.add(callee);
			}
		}
	}

	// State that client code writes gets a mirror: every write updates it before the setter, and
	// every client read reads it (ADR-0046).
	const written = new Set<BindingId>();
	// Models that client code writes: local state while unbound, and a mirror (ADR-0054).
	const writtenModels = new Set<BindingId>();
	for (const { code } of codeOf(component)) {
		for (const reference of code.refs) {
			if (reference.kind !== "Write") {
				continue;
			}
			if (kindOf(reference.binding) === "state") {
				written.add(reference.binding);
			}
			if (kindOf(reference.binding) === "model") {
				writtenModels.add(reference.binding);
			}
		}
	}

	// Derived values client code reads get a live getter, and so do those a live getter reads.
	const getters = new Map<BindingId, FunctionCode>();
	for (const item of component.setup) {
		if (item.kind === "Derived") {
			getters.set(item.binding, item.getter);
		}
	}
	const live = new Set<BindingId>();
	const pendingLive: Array<BindingId> = [];
	const needLive = (id: BindingId) => {
		if (live.has(id)) {
			return;
		}
		live.add(id);
		pendingLive.push(id);
	};
	// `watchEffect` reads what it depends on as its effect event's parameters (UF2015 keeps them in
	// its own straight-line code): only what the functions it calls read is live.
	const effects = new Set<FunctionCode>();
	for (const item of component.setup) {
		if (item.kind === "WatchEffect") {
			effects.add(item.effect);
		}
	}
	for (const fn of clientFunctions) {
		if (effects.has(fn)) {
			continue;
		}
		for (const reference of fn.body.refs) {
			if (reference.kind === "Binding" && kindOf(reference.binding) === "derived") {
				needLive(reference.binding);
			}
		}
	}
	// The caller's client code reads a returned derived value through its live getter.
	for (const id of returned) {
		if (kindOf(id) === "derived") {
			needLive(id);
		}
	}
	for (let id = pendingLive.pop(); id !== undefined; id = pendingLive.pop()) {
		for (const reference of getters.get(id)!.body.refs) {
			if (reference.kind === "Binding" && kindOf(reference.binding) === "derived") {
				needLive(reference.binding);
			}
		}
	}

	// Deferred reads (ADR-0046): code that runs after an `await`, inside a function written in client
	// code (a timer's callback, a cleanup), in a function passed as a value, or called from there,
	// reads props, event props and models' change callbacks through mirrors, never a render's snapshot.
	const deferred = new Set<FunctionCode>();
	for (const [id, summary] of summaries) {
		if (summary.escapes) {
			deferred.add(functionItems.get(id)!);
		}
	}
	// A ref callback declared once keeps the first render's listeners: they read what changes
	// through mirrors, as a function passed as a value does.
	const mirroredModels = new Set<BindingId>();
	for (const [element, { groups }] of nativeElements) {
		if (!stable(groups)) {
			continue;
		}
		// So does the write of a lazy model it runs before them, which calls the change callback.
		const [written] = lazyModel(element)?.value.refs ?? [];
		if (written?.kind === "Binding" && kindOf(written.binding) === "model") {
			mirroredModels.add(written.binding);
		}
		for (const listener of groups.flat()) {
			const fn =
				listener.handler.kind === "Inline"
					? listener.handler.function
					: functionItems.get(listener.handler.binding);
			if (fn) {
				deferred.add(fn);
			}
		}
	}
	// A returned derived value's live getter is the caller's, which may call it from any render's
	// client code: it reads what changes through mirrors all through (ADR-0069).
	for (const id of returned) {
		if (kindOf(id) === "derived") {
			deferred.add(getters.get(id)!);
		}
	}
	const mirroredProps = new Set<BindingId>();
	const mirroredEvents = new Set<string>();
	const ranges = new Map<FunctionCode, ReadonlyArray<Span>>();
	for (let grew = true; grew;) {
		grew = false;
		const clientCode = [...clientFunctions, ...[...live].map((id) => getters.get(id)!)];
		for (const fn of clientCode) {
			let spans = ranges.get(fn);
			if (!spans) {
				ranges.set(fn, (spans = deferredRanges(fn)));
			}
			const whole = deferred.has(fn);
			for (const reference of fn.body.refs) {
				// A write calls the model's change callback at its end, after an `await` in its value.
				const at =
					reference.kind === "Write"
						? { start: reference.span.end, end: reference.span.end }
						: reference.span;
				if (!whole && !spans.some((span) => inside(at, span))) {
					continue;
				}
				switch (reference.kind) {
					case "Binding": {
						let target: FunctionCode | undefined;
						const kind = kindOf(reference.binding)!;
						switch (kind) {
							case "prop":
								mirroredProps.add(reference.binding);
								break;
							case "argument":
								if (mirrorable.has(reference.binding)) {
									mirroredProps.add(reference.binding);
								}
								break;
							// A function or a live getter that deferred code calls runs deferred all through.
							case "localFn":
								target = functionItems.get(reference.binding);
								break;
							case "derived":
								target = getters.get(reference.binding);
								break;
							case "loopVar":
							case "state":
							case "templateRef":
							case "localConst":
							// What `use` read of the setup, the same value at every render (ADR-0101).
							case "awaited":
							case "localVar":
							case "emit":
							case "model":
							case "slots":
							case "slotScope":
							case "context":
							case "component":
							// A module's values never change, and a composable's result is read through its
							// hook's live readers and stable functions (ADR-0069, ADR-0070).
							case "moduleConst":
							case "import":
							case "usedState":
							case "usedDerived":
							case "usedFn":
							case "usedConst":
								break;
							default:
								kind satisfies never;
						}
						if (target && !deferred.has(target)) {
							deferred.add(target);
							grew = true;
						}
						break;
					}
					case "Emit":
						mirroredEvents.add(reference.event);
						break;
					// A write of a model calls its change callback, as an emit calls its event's.
					case "Write":
						if (kindOf(reference.binding) === "model") {
							mirroredModels.add(reference.binding);
						}
						break;
					case "Global":
					case "Import":
					case "Api":
					case "Event":
					case "Slot":
					case "Dev":
						break;
					default:
						reference satisfies never;
				}
			}
		}
	}

	// Render functions: those the template, an initial value or a getter calls, and what they call.
	const renderFunctions = new Set<BindingId>();
	const renderCalls = (code: Code) => {
		for (const reference of code.refs) {
			if (reference.kind === "Binding" && kindOf(reference.binding) === "localFn") {
				renderFunctions.add(reference.binding);
			}
		}
	};
	for (const { expression } of expressionsOf(component)) {
		if (![...passedToDirectives.values()].includes(expression)) {
			renderCalls(expression);
		}
	}
	for (const { code, context } of codeOf(component)) {
		if (context === "pure") {
			renderCalls(code);
		}
	}
	for (const { function: fn, role } of functionsOf(component)) {
		if (role === "getter") {
			renderCalls(fn.body);
		}
	}
	for (const id of renderFunctions) {
		for (const reached of summaries.get(id)?.reaches ?? []) {
			renderFunctions.add(reached);
		}
	}

	// Derived values render code reads: a memo each (an unread one fails L5). Render code is the
	// template, the values the setup evaluates, the functions a template calls, the watch sources
	// and the values `watchEffect` reads, which effects list; a memo's getter reads others.
	const memos = new Set<BindingId>();
	const pendingMemos: Array<BindingId> = [];
	const needMemo = (id: BindingId) => {
		if (kindOf(id) !== "derived" || memos.has(id)) {
			return;
		}
		memos.add(id);
		pendingMemos.push(id);
	};
	const renderReads = (code: Code) => {
		for (const reference of code.refs) {
			if (reference.kind === "Binding") {
				needMemo(reference.binding);
			}
		}
	};
	for (const { expression } of expressionsOf(component)) {
		renderReads(expression);
	}
	for (const { code, context, path } of codeOf(component)) {
		if (context === "pure" && !/^\/setup\/\d+\/getter\//.test(path)) {
			renderReads(code);
		}
	}
	for (const id of renderFunctions) {
		const fn = functionItems.get(id);
		if (fn) {
			renderReads(fn.body);
		}
	}
	for (const item of component.setup) {
		if (item.kind === "Watch") {
			for (const source of item.sources) {
				if (source.kind === "Ref") {
					needMemo(source.binding);
				}
			}
		} else if (item.kind === "WatchEffect") {
			for (const id of summarizeCode(item.effect.body, component).reads) {
				needMemo(id);
			}
		}
	}
	// The caller renders a returned derived value.
	for (const id of returned) {
		needMemo(id);
	}
	for (let id = pendingMemos.pop(); id !== undefined; id = pendingMemos.pop()) {
		renderReads(getters.get(id)!.body);
	}

	// Hoisting (ADR-0045): a value or a function that captures nothing of the component goes to
	// module scope (`unicorn/consistent-function-scoping` rejects such a function inside it).
	const hoisted = hoistable(component, kindOf, moduleNames(module));

	// Names, in a fixed order: the events' interface, then each item's, then the props' mirrors.
	const parameter = component.propsParameter;
	const eventProps = (component.emits?.events ?? []).map(({ name }) => `on${pascalCase(name)}`);
	// The props the source's own names take (a function `onChange`): their locals are renamed.
	const taken = new Set(eventProps.filter((prop) => names.scope.has(prop)));
	// Every event's prop is taken, destructured or not, so no name the output claims reads like one.
	names.reserve(...eventProps);
	const composition = planComposition(component, module, names, writtenModels);
	const eventsInterface = component.emits ? names.claim(`${component.name}Events`) : undefined;
	const emitted = new Set<string>();
	for (const { code } of codeOf(component)) {
		for (const reference of code.refs) {
			if (reference.kind === "Emit") {
				emitted.add(reference.event);
			}
		}
	}
	const events = new Map<string, EventPlan>();
	for (const declaration of component.emits?.events ?? []) {
		const prop = `on${pascalCase(declaration.name)}`;
		const isEmitted = emitted.has(declaration.name);
		// A source name the prop's own spelling would capture (a function `onChange`) renames it.
		const local =
			parameter?.form === "object"
				? `${parameter.name!}.${prop}`
				: isEmitted && taken.has(prop)
					? names.claim(prop)
					: prop;
		events.set(declaration.name, { prop, local, emitted: isEmitted });
	}

	const state = new Map<BindingId, StatePlan>();
	const derived = new Map<BindingId, DerivedPlan>();
	const used = new Map<BindingId, UsedPlan>();
	for (const item of component.setup) {
		if (item.kind === "Use") {
			// The live reader of each ref or derived value the call destructures, under the member
			// name every caller derives from the API, and a local of its own (ADR-0069).
			const readers = liveReaderNames(composableApi(module, item.composable).members);
			for (const member of item.members) {
				const { name } = bindings.get(member.binding)!;
				const reader = readers.get(member.member);
				used.set(member.binding, {
					item,
					member: member.member,
					local: name,
					...(reader
						? { reader: { member: reader, local: names.claim(`current${pascalCase(name)}`) } }
						: {}),
					read: { render: false, client: false },
				});
			}
		} else if (item.kind === "State") {
			const { name } = bindings.get(item.binding)!;
			const isWritten = written.has(item.binding);
			const isReturned = returned.has(item.binding);
			// A `v-model` writes it through its setter, whoever else does (ADR-0054).
			const setter =
				isWritten || composition.bound.has(item.binding)
					? { setter: names.claim(`set${pascalCase(name)}`) }
					: {};
			state.set(item.binding, {
				name,
				...setter,
				...(isWritten || isReturned || composition.mirrored.has(item.binding)
					? { mirror: names.claim(`${name}Ref`) }
					: {}),
				...(isReturned ? { current: names.claim(`current${pascalCase(name)}`) } : {}),
			});
		} else if (item.kind === "Derived") {
			const { name } = bindings.get(item.binding)!;
			derived.set(item.binding, {
				name,
				memo: memos.has(item.binding),
				...(live.has(item.binding) ? { current: names.claim(`current${pascalCase(name)}`) } : {}),
			});
		}
	}

	// A function the template calls and client code calls too gets a client variant where its
	// body reads something client code spells otherwise: a mirror, a live getter, a prop mirror.
	const clientVariants = new Map<BindingId, string>();
	const differs = (id: BindingId): boolean => {
		const summary = summaries.get(id);
		if (!summary) {
			return false;
		}
		for (const read of summary.reads) {
			const kind = kindOf(read)!;
			switch (kind) {
				case "derived":
					return true;
				case "state":
					if (written.has(read)) {
						return true;
					}
					break;
				case "prop":
				case "argument":
					if (mirroredProps.has(read)) {
						return true;
					}
					break;
				case "loopVar":
				case "templateRef":
				case "localConst":
				case "localFn":
				case "localVar":
				case "emit":
				case "model":
				case "slots":
				case "slotScope":
				case "context":
				// Client code reads a composable's ref or derived value through the hook's live reader
				// (ADR-0069).
				case "usedState":
				case "usedDerived":
					return true;
				case "component":
				case "moduleConst":
				case "import":
				case "usedFn":
				case "usedConst":
				// Render and client code read the same value of the setup by its name (ADR-0101).
				case "awaited":
					break;
				default:
					kind satisfies never;
			}
		}
		return [...summary.reaches].some((reached) => clientVariants.has(reached));
	};
	for (let grew = true; grew;) {
		grew = false;
		for (const id of renderFunctions) {
			const fn = functionItems.get(id);
			if (!fn || clientVariants.has(id) || hoisted.has(id) || !clientFunctions.has(fn)) {
				continue;
			}
			if (differs(id)) {
				clientVariants.set(id, names.claim(`current${pascalCase(bindings.get(id)!.name)}`));
				grew = true;
			}
		}
	}

	const propMirrors = new Map<BindingId, string>();
	for (const prop of component.props) {
		if (prop.binding && mirroredProps.has(prop.binding)) {
			propMirrors.set(prop.binding, names.claim(`${prop.name}Ref`));
		}
	}
	for (const argument of composable?.parameters ?? []) {
		if (mirroredProps.has(argument.binding)) {
			propMirrors.set(argument.binding, names.claim(`${argument.name}Ref`));
		}
	}
	for (const [name, event] of events) {
		if (mirroredEvents.has(name)) {
			event.mirror = names.claim(`${event.prop}Ref`);
		}
	}
	for (const [id, model] of composition.models) {
		if (mirroredModels.has(id)) {
			model.eventMirror = names.claim(`${model.event}Ref`);
		}
	}

	const onceGuards = new Map<EventAttribute, string>();
	for (const [listener] of listeners) {
		if (listener.once) {
			onceGuards.set(listener, names.claim(`${listener.event}Once`));
		}
	}
	const helpers: ReactPlan["helpers"] = {};
	if (onceGuards.size) {
		helpers.once = names.claim("useOnce");
	}
	// A directive whose value reads a list's row or a fill's props makes its element's callback as
	// the row renders, so the element's own callback is written in place too, as for a listener
	// that reads the row (ADR-0108).
	const elementDirectives = new Set(
		directivesInPostOrder(component).filter((attribute) => readsElementScope(attribute, component)),
	);
	const passesValues = (element: ElementNode) =>
		element.attributes.some(
			(attribute) => attribute.kind === "Directive" && elementDirectives.has(attribute),
		);
	for (const [element, native] of nativeElements) {
		if (stable(native.groups) && !passesValues(element)) {
			const base = callbackBase(element, bindings);
			native.callback = names.claim(`${base}Listeners`);
			for (const group of native.groups) {
				// A function of the setup has a name already.
				if (listeners.get(group[0]!)?.around && !namesFunction(group)) {
					native.handlers.set(group, names.claim(`${base}Change`));
				}
			}
		}
	}
	const drafts = new Map<ModelAttribute, Draft>();
	for (const element of nativeElements.keys()) {
		const model = lazyModel(element);
		const [bound] = model?.value.refs ?? [];
		if (model && bound?.kind === "Binding") {
			const { name } = bindings.get(bound.binding)!;
			drafts.set(model, {
				element,
				field: names.claim(`${name}Field`),
				setter: names.claim(`set${pascalCase(name)}Draft`),
			});
		}
	}
	const carets = new Map<ModelAttribute, Caret>();
	walk(component.render, {
		enter(node) {
			if (node.kind !== "Element" || node.tag !== "textarea") {
				return;
			}
			const model = node.attributes.find((attribute) => attribute.kind === "Model");
			if (model?.kind !== "Model") {
				return;
			}
			const native = nativeElements.get(node);
			// A callback written in place runs at every render, which would move the caret each time.
			if ((native && !native.callback) || passesValues(node)) {
				return;
			}
			carets.set(
				model,
				native
					? { element: node }
					: { element: node, callback: names.claim(`${callbackBase(node, bindings)}Caret`) },
			);
		},
	});

	let nextTick: string | undefined;
	for (const { code } of codeOf(component)) {
		for (const reference of code.refs) {
			if (reference.kind === "Api") {
				nextTick ??= code.code.slice(
					reference.span.start - code.span.start,
					reference.span.end - code.span.start,
				);
			}
		}
	}

	if (nextTick) {
		helpers.nextTick = names.claim("useNextTick");
	}
	let teleports = false;
	walk(component.render, {
		enter(node) {
			if (node.kind === "Teleport") {
				teleports = true;
			}
		},
	});
	if (teleports) {
		helpers.teleport = {
			helper: names.claim("teleport"),
			subscribe: names.claim("subscribeNothing"),
			mounted: names.claim("mounted"),
		};
	}
	let transitions = false;
	walk(component.render, {
		enter(node) {
			if (node.kind === "Transition") {
				transitions = true;
			}
		},
	});
	if (transitions) {
		helpers.transition = {
			component: names.claim("Transition"),
			item: names.claim("TransitionItem"),
			entry: names.claim("TransitionEntry"),
			attach: names.claim("attachRef"),
			// One store subscription serves the teleports and the transitions.
			subscribe: helpers.teleport?.subscribe ?? names.claim("subscribeNothing"),
		};
	}

	// Each directive's call, in a post-order of the elements, so a component's hooks run in Vue's
	// order (ADR-0099).
	// A directive whose value each element passes is a function that makes the element's callback
	// from the value, `withTrace(item.label)`, not a ref: React Compiler reads a `…Ref` name called
	// during render as a ref read (ADR-0108).
	const directiveRefs = new Map(
		directivesInPostOrder(component).map(
			(attribute) =>
				[
					attribute,
					names.claim(
						elementDirectives.has(attribute)
							? `with${attribute.name.slice(1)}`
							: directiveRefBase(attribute.name),
					),
				] as const,
		),
	);
	if (directiveRefs.size) {
		const perUse = [...directiveRefs.keys()].some((attribute) => !elementDirectives.has(attribute));
		const hook = perUse ? names.claim("useDirective") : undefined;
		const hooks = names.claim("DirectiveHooks");
		const queue = names.claim("queueHook");
		helpers.directive = {
			...(hook ? { hook } : {}),
			...(elementDirectives.size ? { each: names.claim("useElementDirective") } : {}),
			hooks,
			queue,
		};
	}
	// A setup that awaits splits the component in three (ADR-0101).
	if (!composable && component.setup.some((item) => item.kind === "Await")) {
		const base = component.name[0]!.toLowerCase() + component.name.slice(1);
		helpers.async = {
			setup: names.claim(`${base}Setup`),
			resolved: names.claim(`${component.name}Resolved`),
			pending: names.claim("SetupPending"),
			promise: names.claim("setup"),
			settled: names.claim("settled"),
			setSettled: names.claim("setSettled"),
			props: parameter?.form === "object" ? parameter.name! : names.claim("props"),
		};
	}

	return {
		owner: component,
		...(composable ? { composable } : {}),
		module,
		names,
		bindings,
		summaries,
		state,
		derived,
		hoisted,
		propMirrors,
		used,
		events,
		...(eventsInterface ? { eventsInterface } : {}),
		renderFunctions,
		clientVariants,
		listeners,
		onceGuards,
		nativeElements,
		carets,
		drafts,
		codeWrites: new Set([...written, ...writtenModels]),
		refInterfaces: refInterfaces(component),
		narrowedReads,
		eventModes,
		writePositions: writePositions(component),
		...(nextTick ? { nextTick } : {}),
		helpers,
		composition,
		directiveRefs,
		elementDirectives,
	};
}

/** The setup functions directives take by name as their values, by binding (ADR-0099). */
function directiveFunctionValues(component: UfComponent): Map<BindingId, Expression> {
	const found = new Map<BindingId, Expression>();
	const functions = new Set(
		component.bindings.filter(({ kind }) => kind === "localFn").map(({ id }) => id),
	);
	walk(component.render, {
		enter(node) {
			if (node.kind !== "Element") {
				return;
			}
			for (const attribute of node.attributes) {
				if (attribute.kind !== "Directive") {
					continue;
				}
				const [ref, other] = attribute.value.refs;
				if (ref?.kind === "Binding" && other === undefined && functions.has(ref.binding)) {
					found.set(ref.binding, attribute.value);
				}
			}
		},
	});
	return found;
}

/**
 * A composable as the setup owner a plan reads (ADR-0069): its bindings, its setup and the types
 * it declares, with no props and nothing to render.
 */
export function setupOwner(composable: UfComposable): UfComponent {
	return {
		name: composable.name,
		span: composable.span,
		...(composable.typeParameters ? { typeParameters: composable.typeParameters } : {}),
		props: [],
		types: composable.types,
		bindings: composable.bindings,
		setup: composable.setup,
		render: { kind: "Fragment", children: [], span: composable.span },
	};
}

/** The API of the composable a module imports under `local` (ADR-0069). */
export function composableApi(module: UfModule, local: string): ComposableApi {
	for (const entry of module.imports ?? []) {
		const name = entry.names.find((each) => each.kind === "Composable" && each.local === local);
		if (name) {
			return entry.api.composables!.find((each) => each.name === name.imported)!;
		}
	}
	throw new Error(`No composable is imported as ${local}.`);
}

/**
 * The live readers a hook returns beside its members (ADR-0069), by member name: one for each
 * state or derived value `x`, `currentX`, or where that names another member or an earlier
 * reader, the first free one of `currentX_1`, `currentX_2`…. A rule of the API alone, so the
 * hook and its callers agree on every name.
 */
export function liveReaderNames(
	members: ReadonlyArray<Pick<ComposableMemberApi, "name" | "kind">>,
): Map<string, string> {
	const taken = new Set(members.map(({ name }) => name));
	const readers = new Map<string, string>();
	for (const { name, kind } of members) {
		if (kind !== "state" && kind !== "derived") {
			continue;
		}
		const base = `current${pascalCase(name)}`;
		let reader = base;
		for (let suffix = 1; taken.has(reader); suffix++) {
			reader = `${base}_${suffix}`;
		}
		taken.add(reader);
		readers.set(name, reader);
	}
	return readers;
}

/** The names a `<Transition>` needs (ADR-0100), as the target claims them. */
export interface TransitionNames {
	/** The inline component that runs the classes around a transition's child. */
	component: string;
	/** The inline component that renders one of its elements with its classes and refs. */
	item: string;
	/** The type of one of its elements' state. */
	entry: string;
	/** The inline helper that gives an element's own ref the element. */
	attach: string;
	/** The subscription `useSyncExternalStore` takes, to a store that never changes. */
	subscribe: string;
}

/** The names an async setup needs (ADR-0101), as the target claims them. */
export interface AsyncSetupNames {
	/** The module-level `async` function that runs the awaits, `profileSetup`. */
	setup: string;
	/** The component as today, which reads the setup's values with `use`, `ProfileResolved`. */
	resolved: string;
	/** The inline fallback that tells the component its setup has settled. */
	pending: string;
	/** The setup's promise: the outer component's state, and the prop it passes it as. */
	promise: string;
	/** Whether the setup has settled: the outer component's state, and the prop it passes it as. */
	settled: string;
	/** The setter of {@link settled}. */
	setSettled: string;
	/** The outer component's props, which it passes on whole: the source's object form's name. */
	props: string;
}

/** The names a `<Teleport>` needs (ADR-0098), as the target claims them. */
export interface TeleportNames {
	/** The inline helper that portals an element into the element a selector matches. */
	helper: string;
	/** The subscription `useSyncExternalStore` takes, to a store that never changes. */
	subscribe: string;
	/** The local that is true once the component has mounted, or hydrated. */
	mounted: string;
}

/** The inline helpers' names, as the target claims them. */
const HELPER_NAMES = [
	"cx",
	"styleObject",
	"listen",
	"fromSelect",
	"useOnce",
	"useNextTick",
	"refObject",
	"toggle",
	"useModelText",
	"looseToNumber",
	"useModelDraft",
	"scopeAttributes",
	"restAttributes",
	"useDirective",
	"DirectiveHooks",
	"queueHook",
	"useElementDirective",
	"mergeRefs",
	"SetupPending",
];

/**
 * Whether a binding's value changes as the component runs: a prop, state or a derived value,
 * and a composable's argument, which its caller passes again at each render (ADR-0069).
 */
export function reactive(kind: BindingKind): boolean {
	switch (kind) {
		case "prop":
		case "argument":
		case "state":
		case "derived":
		case "model":
		case "slots":
		case "context":
		case "usedState":
		case "usedDerived":
			return true;
		case "loopVar":
		case "templateRef":
		case "localConst":
		case "localFn":
		case "localVar":
		// A read-only constant, awaited once each time the setup runs (ADR-0101).
		case "awaited":
		case "emit":
		case "slotScope":
		case "component":
		// A module's values are read-only (ADR-0070), and a composable's functions and constants are
		// one for the hook's life (ADR-0069).
		case "moduleConst":
		case "import":
		case "usedFn":
		case "usedConst":
			return false;
		default:
			return kind satisfies never;
	}
}

/** Whether a span lies inside another. */
function inside(span: Span, outer: Span): boolean {
	return span.start >= outer.start && span.end <= outer.end;
}

/**
 * Each listener of the component with its element and how it is attached: natively where React's
 * synthetic event differs from the DOM's, and then every listener of that event on an element on
 * the same path, so their order is the DOM's (ADR-0047). A `<select>`'s own bubble `change` stays
 * React's: it runs after the select's `v-model` writes there, and the elements around the select
 * hear it in React's dispatch too (ADR-0155).
 */
function listenerModes(
	component: UfComponent,
	module?: UfModule,
): Map<EventAttribute, PlannedListener> {
	const found: Array<[EventAttribute, ElementNode]> = [];
	/** The tags each element may render: one, or a `<component is>`'s candidates. */
	const tags = new Map<ElementNode, Array<string>>();
	walk(component.render, {
		enter(node) {
			const element = node.kind === "Dynamic" ? tagElementOf(node) : node;
			if (element?.kind !== "Element") {
				return;
			}
			tags.set(element, node.kind === "Dynamic" ? candidateTags(node) : [element.tag]);
			for (const attribute of element.attributes) {
				if (attribute.kind === "Event") {
					found.push([attribute, element]);
				}
			}
		},
	});
	// React dispatches its props from the root, after every native listener of the bubble phase
	// and before every one of the capture phase: a listener of an event that an element on its
	// path listens to natively goes native too, so they run in the DOM's order. React's `onFocus`
	// and `onBlur` are its root's `focusin` and `focusout` listeners, so a native listener of
	// those on the path relates to them too: the DOM fires `focus` before `focusin`.
	const entries = found.map(([listener, element]) => ({
		listener,
		element,
		// A `<component is>`'s listener is synthetic only where every tag it may render keeps it so.
		native: !tags.get(element)!.every((tag) => synthetic(listener, { ...element, tag })),
		select: tags.get(element)!.every((tag) => tag === "select"),
	}));
	const paths = elementPaths(component);
	const related = (a: ElementNode, b: ElementNode) =>
		paths.get(a)!.includes(b) || paths.get(b)!.includes(a);
	for (let grew = true; grew;) {
		grew = false;
		for (const entry of entries) {
			if (entry.native || (bubblesChange(entry.listener) && entry.select)) {
				continue;
			}
			const { event } = entry.listener;
			entry.native = entries.some(
				(other) =>
					other.native &&
					(other.listener.event === event || other.listener.event === FED_BY.get(event)) &&
					related(entry.element, other.element),
			);
			grew ||= entry.native;
		}
	}
	const modes = new Map<EventAttribute, PlannedListener>(
		entries.map(({ listener, element, native }) => [
			listener,
			{
				element,
				mode: native ? "native" : "synthetic",
				around:
					native &&
					bubblesChange(listener) &&
					!tags.get(element)!.every((tag) => CONTROL_TAGS.has(tag)),
			},
		]),
	);
	// A listener on a component falls through to its fallthrough element (ADR-0118), which takes
	// it as its prop: it is planned on an element of that tag, which holds what else falls through
	// there, and `emit` reports one React's prop would not keep the DOM's semantics for (UF1002).
	// A `change` on a checkbox or a radio, whose prop React runs from the click, is added natively
	// through the child's `ref` where that holds the element, with the parent's own `ref` (ADR-0138).
	walk(component.render, {
		enter(node) {
			if (node.kind !== "Component") {
				return;
			}
			const passed = node.attributes.filter(
				(attribute) =>
					attribute.kind === "Static" || attribute.kind === "Bound" || attribute.kind === "Event",
			);
			if (!passed.some((attribute) => attribute.kind === "Event")) {
				return;
			}
			const tags = (module && componentFallthroughTags(module, node)) ?? [""];
			const element: ElementNode = {
				kind: "Element",
				tag: tags[0]!,
				attributes: passed,
				children: [],
				span: node.span,
			};
			passedTags.set(element, tags);
			const toggle = module && toggleOf(module, node, element, tags);
			const native = toggle !== undefined;
			passedChildren.set(element, {
				name: node.component.charAt(0).toLowerCase() + node.component.slice(1),
				ownChange: toggle?.change === true,
			});
			for (const attribute of passed) {
				if (attribute.kind === "Event") {
					const mode = native && attribute.event === "change" ? "native" : "synthetic";
					modes.set(attribute, { element, mode });
				}
			}
			const ref = node.attributes.find((attribute) => attribute.kind === "Ref");
			if (
				native &&
				ref &&
				passed.some((attribute) => attribute.kind === "Event" && attribute.event === "change")
			) {
				element.attributes.push(ref);
				passedRefs.add(ref);
			} else if (ref) {
				passedRefs.delete(ref);
			}
		},
	});
	return modes;
}

/** The controls that hold no `<select>`, or are one. */
const CONTROL_TAGS = new Set(["input", "select", "textarea"]);

/** The input types whose React `onChange` runs from the click, which a parent adds natively. */
const TOGGLE_TYPES = new Set(["checkbox", "radio"]);

/**
 * What a parent passes a child lands on, where that is a checkbox or a radio that a `ref` on the
 * child holds (ADR-0138): whether it has a `change` listener of its own. The `type` the parent
 * passes wins, as the rest spreads last (ADR-0118), and otherwise the element's own, each static.
 */
function toggleOf(
	module: UfModule,
	node: ComponentNode,
	element: ElementNode,
	tags: ReadonlyArray<string>,
): { change: boolean } | undefined {
	if (tags.length !== 1 || tags[0] !== "input") {
		return undefined;
	}
	const held = refFallthroughOwn(module, node);
	if (!held) {
		return undefined;
	}
	const passed = element.attributes.find(
		(attribute) =>
			(attribute.kind === "Static" || attribute.kind === "Bound") && attribute.name === "type",
	);
	const type = passed
		? passed.kind === "Static" && typeof passed.value === "string"
			? passed.value
			: undefined
		: held.type;
	return type !== undefined && TOGGLE_TYPES.has(type.toLowerCase())
		? { change: held.change }
		: undefined;
}

/**
 * The elements with native listeners, in render order, each with its listeners grouped by event
 * and phase (and passive option) in attribute order: one `listen` call runs a group, so a
 * listener's write that React renders between two listeners never removes the second. The fields
 * with a lazy `v-model` come after them, each with a group for its write.
 */
function nativeElementsOf(
	component: UfComponent,
	listeners: ReadonlyMap<EventAttribute, PlannedListener>,
): Map<ElementNode, NativeElement> {
	const found = new Map<ElementNode, NativeElement>();
	for (const [listener, { element, mode }] of listeners) {
		if (mode !== "native") {
			continue;
		}
		let native = found.get(element);
		if (!native) {
			found.set(element, (native = { groups: [], handlers: new Map() }));
		}
		const group = native.groups.find(
			([first]) =>
				first!.event === listener.event &&
				Boolean(first!.capture) === Boolean(listener.capture) &&
				Boolean(first!.passive) === Boolean(listener.passive),
		);
		if (group) {
			group.push(listener);
		} else {
			native.groups.push([listener]);
		}
	}
	walk(component.render, {
		enter(node) {
			if (node.kind !== "Element" || !lazyModel(node)) {
				return;
			}
			const native = found.get(node);
			if (!native) {
				found.set(node, { groups: [[]], handlers: new Map() });
			} else if (!native.groups.some(commits)) {
				native.groups.push([]);
			}
		},
	});
	return found;
}

/** The element's lazy `v-model`, which its native `change` listener writes (`Draft`). */
function lazyModel(element: ElementNode): ModelAttribute | undefined {
	return element.attributes.find(
		(attribute): attribute is ModelAttribute => attribute.kind === "Model" && !!attribute.lazy,
	);
}

/** Whether a group of native listeners is of the bubble `change`, where a lazy field commits. */
export function commits([first]: ReadonlyArray<EventAttribute>): boolean {
	return first === undefined || bubblesChange(first);
}

/** Whether a listener is of `change` in the bubble phase. */
function bubblesChange(listener: EventAttribute): boolean {
	return listener.event === "change" && !listener.capture;
}

/** Whether a group of listeners is one that names a function of the setup, which needs no other. */
export function namesFunction([first, ...others]: ReadonlyArray<EventAttribute>): boolean {
	return first?.handler.kind === "Function" && !first.once && !others.length;
}

/**
 * Whether an element's ref callback is declared once: none of its listeners reads a list's row,
 * or a value its branch narrows, which only the render that wrote the element holds.
 */
function stableCallback(
	groups: ReadonlyArray<Array<EventAttribute>>,
	kindOf: (id: BindingId) => BindingKind | undefined,
	narrowedReads: ReadonlySet<number>,
): boolean {
	return groups
		.flat()
		.every(
			(listener) =>
				listener.handler.kind !== "Inline" ||
				!listener.handler.function.body.refs.some(
					(reference) =>
						reference.kind === "Binding" &&
						(kindOf(reference.binding) === "loopVar" || narrowedReads.has(reference.span.start)),
				),
		);
}

/**
 * The reads a conditional of the template narrows for a handler written in its branch (the
 * analyser's `template` paths, ADR-0046): TypeScript narrows them by the condition in the source,
 * and in a handler React writes in the branch too, where it reads the rendered value. UF3029 keeps
 * such a read to an argument of the handler's one call, which runs as the event is dispatched,
 * when the rendered value is the latest. Every other read keeps its client spelling (a mirror, a
 * live getter), whatever condition is around it.
 */
function narrowedReadsOf(component: UfComponent): Set<number> {
	const found = new Set<number>();
	for (const { code } of codeOf(component)) {
		for (const reference of code.refs) {
			if (
				reference.kind === "Binding" &&
				reference.narrowed?.some(({ scope }) => scope === "template")
			) {
				found.add(reference.span.start);
			}
		}
	}
	return found;
}

/**
 * What a ref callback is named after: the element's `name`, its template ref's, its
 * `aria-label`, or its tag (`emailListeners`, `fieldListeners`, `wheelListeners`).
 */
function callbackBase(element: ElementNode, bindings: ReadonlyMap<BindingId, Binding>): string {
	const label = (name: string) => {
		const attribute = element.attributes.find(
			(entry) => entry.kind === "Static" && entry.name === name && typeof entry.value === "string",
		);
		const words =
			attribute?.kind === "Static" ? String(attribute.value).match(/[A-Za-z0-9]+/g) : null;
		if (!words || !/^[A-Za-z]/.test(words[0])) {
			return undefined;
		}
		const base = pascalCase(words.join("-"));
		return base.charAt(0).toLowerCase() + base.slice(1);
	};
	const ref = element.attributes.find((attribute) => attribute.kind === "Ref");
	return (
		label("name") ??
		(ref?.kind === "Ref" ? bindings.get(ref.binding)!.name : undefined) ??
		label("aria-label") ??
		passedChildren.get(element)?.name ??
		element.tag.replaceAll(/-([a-z])/g, (_, next: string) => next.toUpperCase())
	);
}

/** The DOM interface of the element each template ref attribute is on, as the source types it. */
function refInterfaces(component: UfComponent): Map<RefAttribute, string> {
	const found = new Map<RefAttribute, string>();
	walk(component.render, {
		enter(node) {
			if (node.kind !== "Element") {
				return;
			}
			for (const attribute of node.attributes) {
				if (attribute.kind === "Ref") {
					found.set(attribute, elementInterface(node.tag));
				}
			}
		},
	});
	return found;
}

/** The native event each synthetic prop React dispatches from another event is fed by. */
const FED_BY: ReadonlyMap<string, string> = new Map([
	["focus", "focusin"],
	["blur", "focusout"],
]);

/** Each element of a render tree with the elements from it up to the root, itself first. */
function elementPaths(component: UfComponent): Map<ElementNode, Array<ElementNode>> {
	const paths = new Map<ElementNode, Array<ElementNode>>();
	const stack: Array<ElementNode> = [];
	walk(component.render, {
		enter(node) {
			const element = node.kind === "Dynamic" ? tagElementOf(node) : node;
			if (element?.kind !== "Element") {
				return;
			}
			stack.unshift(element);
			paths.set(element, [...stack]);
		},
		leave(node) {
			if (node.kind === "Element" || (node.kind === "Dynamic" && tagElementOf(node))) {
				stack.shift();
			}
		},
	});
	return paths;
}

const tagElements = new WeakMap<DynamicNode, ElementNode>();

/**
 * The tags of the element what a parent passes a child lands on, by the element its listeners
 * are planned on: one, or a `<component is>` root's, each of which may render (ADR-0122).
 */
export const passedTags: WeakMap<ElementNode, ReadonlyArray<string>> = new WeakMap();

/**
 * The `ref`s on components that the ref callback of a passed `change` holds (ADR-0138): the
 * callback sets them, so the component prints no `ref` of its own.
 */
export const passedRefs: WeakSet<RefAttribute> = new WeakSet();

/**
 * The child each passed element is planned for: its name, which names its ref callback
 * (`checkListeners`), and whether the element has a `change` listener of its own (ADR-0138).
 */
export const passedChildren: WeakMap<ElementNode, { name: string; ownChange: boolean }> =
	new WeakMap();

/**
 * A `<component is>` over tags as the element its listeners are planned on, the same object
 * each time: React prints it as one element, `<Tag>`, named here by its first tag. Undefined
 * over components.
 */
export function tagElementOf(node: DynamicNode): ElementNode | undefined {
	const [first] = node.candidates;
	if (first?.kind !== "Tag") {
		return undefined;
	}
	let element = tagElements.get(node);
	if (!element) {
		element = {
			kind: "Element",
			tag: first.tag,
			attributes: tagAttributes(node),
			children: node.children,
			span: node.span,
		};
		tagElements.set(node, element);
	}
	return element;
}

/** The tags a `<component is>` over tags may render. */
function candidateTags(node: DynamicNode): Array<string> {
	return node.candidates.flatMap((candidate) => (candidate.kind === "Tag" ? [candidate.tag] : []));
}

/**
 * How the events reaching each local function that takes one are attached: the listeners that
 * name it, the inline handlers that pass their event to it, and the functions that do (ADR-0047).
 */
function eventParameterModes(
	component: UfComponent,
	listeners: ReadonlyMap<EventAttribute, PlannedListener>,
): Map<BindingId, Set<ListenerMode>> {
	const modes = new Map<BindingId, Set<ListenerMode>>();
	const takesEvent = new Map<BindingId, FunctionCode>();
	for (const item of component.setup) {
		if (item.kind === "Function" && item.function.parameters.some(({ event }) => event)) {
			takesEvent.set(item.binding, item.function);
		}
	}
	const add = (id: BindingId, mode: ListenerMode): boolean => {
		let set = modes.get(id);
		if (!set) {
			modes.set(id, (set = new Set()));
		}
		if (set.has(mode)) {
			return false;
		}
		set.add(mode);
		return true;
	};
	const callees = (fn: FunctionCode) =>
		fn.body.refs.flatMap((reference) =>
			reference.kind === "Binding" && reference.call && takesEvent.has(reference.binding)
				? [reference.binding]
				: [],
		);
	for (const [listener, { mode, around }] of listeners) {
		const reached =
			listener.handler.kind === "Function"
				? [listener.handler.binding].filter((id) => takesEvent.has(id))
				: listener.handler.function.parameters[0]?.event
					? callees(listener.handler.function)
					: [];
		for (const id of reached) {
			add(id, mode);
			if (around) {
				add(id, "synthetic");
			}
		}
	}
	for (let grew = true; grew;) {
		grew = false;
		for (const [id, fn] of takesEvent) {
			for (const mode of modes.get(id) ?? []) {
				for (const callee of callees(fn)) {
					grew = add(callee, mode) || grew;
				}
			}
		}
	}
	return modes;
}

/**
 * The names the output must leave alone: the source's (`sourceNames`), but for the DOM event
 * types that only the annotations React rewrites name (`KeyboardEvent` in `(event:
 * KeyboardEvent)` on a synthetic listener), which the output imports from `react` instead; and
 * the types the output imports and exports by the source's names (ADR-0067, ADR-0068), so the
 * interfaces React declares (`CardEvents`) never take one.
 */
function reservedNames(
	component: UfComponent,
	module: UfModule,
	listeners: ReadonlyMap<EventAttribute, { mode: ListenerMode }>,
	eventModes: ReadonlyMap<BindingId, ReadonlySet<ListenerMode>>,
): Set<string> {
	const names = sourceAndEventNames(component, module, listeners, eventModes);
	for (const entry of module.typeImports ?? []) {
		for (const name of entry.names) {
			names.add(name.local);
		}
	}
	// The module's values, which the output declares or imports at module scope as the source
	// does (ADR-0070), and the composables its calls import (ADR-0069).
	for (const name of moduleNames(module)) {
		names.add(name);
	}
	for (const item of component.setup) {
		if (item.kind === "Use") {
			names.add(item.composable);
		}
	}
	for (const entry of module.typeExports ?? []) {
		if (entry.kind === "Declaration") {
			names.add(entry.name);
		} else {
			for (const name of entry.names) {
				names.add(name.exported);
			}
		}
	}
	return names;
}

/** The names of a module's top-level constants and of the values it imports from `.ts` modules. */
export function moduleNames(module: UfModule): Set<string> {
	return new Set([
		...(module.constants ?? []).map(({ name }) => name),
		...(module.moduleImports ?? []).flatMap(({ names }) => names.map(({ local }) => local)),
	]);
}

/** The source's names, but for the DOM event types React rewrites (`reservedNames`). */
function sourceAndEventNames(
	component: UfComponent,
	module: UfModule,
	listeners: ReadonlyMap<EventAttribute, { mode: ListenerMode }>,
	eventModes: ReadonlyMap<BindingId, ReadonlySet<ListenerMode>>,
): Set<string> {
	const rewritten = new Set<Parameter>();
	for (const item of component.setup) {
		if (item.kind !== "Function" || eventModes.get(item.binding)?.has("native")) {
			continue;
		}
		for (const parameter of item.function.parameters) {
			if (parameter.event && parameter.type) {
				rewritten.add(parameter);
			}
		}
	}
	for (const [listener, { mode }] of listeners) {
		const [first] = listener.handler.kind === "Inline" ? listener.handler.function.parameters : [];
		if (first?.event && first.type && mode === "synthetic") {
			rewritten.add(first);
		}
	}
	if (rewritten.size === 0) {
		return sourceNames(component, module);
	}
	const strip = (fn: FunctionCode): FunctionCode => ({
		...fn,
		parameters: fn.parameters.map((parameter) => {
			if (!rewritten.has(parameter)) {
				return parameter;
			}
			const { type: _type, ...rest } = parameter;
			return rest;
		}),
	});
	const render = (node: RenderNode): RenderNode =>
		node.kind === "Element"
			? {
					...node,
					attributes: node.attributes.map((attribute) =>
						attribute.kind === "Event" && attribute.handler.kind === "Inline"
							? {
									...attribute,
									handler: { ...attribute.handler, function: strip(attribute.handler.function) },
								}
							: attribute,
					),
					children: node.children.map(render),
				}
			: node.kind === "If"
				? {
						...node,
						branches: node.branches.map((branch) => ({
							...branch,
							children: branch.children.map(render),
						})),
					}
				: node.kind === "For"
					? { ...node, body: render(node.body) as ElementNode }
					: node;
	const stripped: UfComponent = {
		...component,
		setup: component.setup.map((item) =>
			item.kind === "Function" ? { ...item, function: strip(item.function) } : item,
		),
		render:
			component.render.kind === "Fragment"
				? { ...component.render, children: component.render.children.map(render) }
				: (render(component.render) as ElementNode),
	};
	return sourceNames(stripped, module);
}

/**
 * The `localConst` and `localFn` bindings that capture nothing of the component: their code reads
 * only globals, its own names and other such bindings, and writes, emits and calls `nextTick`
 * (a hook's result on React) not at all. An `Id` is the instance's, so never, and neither is a
 * binding whose types or code name a type parameter of a generic component, which exists only
 * inside it (ADR-0068). A module's constants and imported values are at module scope already
 * (ADR-0070).
 */
function hoistable(
	component: UfComponent,
	kindOf: (id: BindingId) => Binding["kind"] | undefined,
	moduleLevel: ReadonlySet<string>,
): Set<BindingId> {
	const nameOf = new Map(component.bindings.map(({ id, name }) => [id, name]));
	const code = new Map<BindingId, Array<Code>>();
	const parameters = new Set(component.typeParameters?.map(({ name }) => name));
	const typed = new Set<BindingId>();
	const names = (types: ReadonlyArray<TypeText | undefined>, pieces: ReadonlyArray<Code>) => {
		const found = new Set<string>();
		for (const type of types) {
			if (type) {
				for (const name of typeNames(type)) {
					found.add(name);
				}
			}
		}
		for (const piece of pieces) {
			for (const name of codeNames(piece.code, codeKind(piece, component))) {
				found.add(name);
			}
		}
		return [...found].some((name) => parameters.has(name));
	};
	for (const item of component.setup) {
		if (item.kind === "Const") {
			code.set(item.binding, [item.value]);
			if (parameters.size && names([item.type], [item.value])) {
				typed.add(item.binding);
			}
		} else if (item.kind === "Function") {
			const fn = item.function;
			const pieces = [
				fn.body,
				...fn.parameters.flatMap((parameter) => (parameter.default ? [parameter.default] : [])),
			];
			code.set(item.binding, pieces);
			const types = [...fn.parameters.map((parameter) => parameter.type), fn.returnType];
			if (parameters.size && names(types, pieces)) {
				typed.add(item.binding);
			}
		}
	}
	const verdicts = new Map<BindingId, boolean>();
	const decide = (id: BindingId): boolean => {
		const known = verdicts.get(id);
		if (known !== undefined) {
			return known;
		}
		// A cycle (local functions do not recurse, UF2024) stays inside the component.
		verdicts.set(id, false);
		const pieces = code.get(id);
		// One named like a module's value the output declares at module scope stays inside: the
		// source's binding shadows it there (ADR-0070).
		const free =
			pieces !== undefined &&
			!typed.has(id) &&
			!moduleLevel.has(nameOf.get(id)!) &&
			pieces.every((piece) =>
				piece.refs.every((reference) => {
					switch (reference.kind) {
						case "Global":
						case "Import":
						case "Event":
						// `process.env.NODE_ENV` reads the same at module scope (ADR-0117).
						case "Dev":
							return true;
						case "Binding": {
							const kind = kindOf(reference.binding)!;
							switch (kind) {
								case "localConst":
								case "localFn":
									return decide(reference.binding);
								// A module's values are at module scope too (ADR-0070).
								case "moduleConst":
								case "import":
									return true;
								case "prop":
								case "loopVar":
								case "state":
								case "derived":
								case "templateRef":
								case "localVar":
								// The resolved component reads it from its setup's promise (ADR-0101).
								case "awaited":
								case "emit":
								case "model":
								case "slots":
								case "slotScope":
								case "context":
								case "component":
								case "argument":
								case "usedState":
								case "usedDerived":
								case "usedFn":
								case "usedConst":
									return false;
								default:
									return kind satisfies never;
							}
						}
						case "Write":
						case "Emit":
						case "Api":
						case "Slot":
							return false;
						default:
							return reference satisfies never;
					}
				}),
			);
		verdicts.set(id, free);
		return free;
	};
	return new Set([...code.keys()].filter(decide));
}

/**
 * The spans of a client function's code that run later than its call: after its first `await`
 * (and the whole of a loop that awaits), and inside the functions it writes. Conservative: a
 * read there goes through a mirror, which is right wherever it runs.
 */
function deferredRanges(fn: FunctionCode): Array<Span> {
	const { body } = fn;
	const offset = body.span.start;
	const kind = fn.expression ? "expression" : "statements";
	const { root } = parseCodeSource(body.code, kind);
	const spans: Array<Span> = [];
	let firstAwait = Number.POSITIVE_INFINITY;
	const loops = new Set([
		"ForStatement",
		"ForInStatement",
		"ForOfStatement",
		"WhileStatement",
		"DoWhileStatement",
	]);
	const functions = new Set([
		"ArrowFunctionExpression",
		"FunctionExpression",
		"FunctionDeclaration",
	]);
	/** Visits a node; returns whether it awaits outside a nested function. */
	const visit = (node: unknown): boolean => {
		if (Array.isArray(node)) {
			let awaits = false;
			for (const item of node) {
				awaits = visit(item) || awaits;
			}
			return awaits;
		}
		if (!isNode(node)) {
			return false;
		}
		if (functions.has(node.type)) {
			spans.push({ start: offset + node.start, end: offset + node.end });
			return false;
		}
		let awaits =
			node.type === "AwaitExpression" ||
			(node.type === "ForOfStatement" && (node as { await?: boolean }).await === true);
		if (node.type === "AwaitExpression") {
			firstAwait = Math.min(firstAwait, node.start);
		}
		for (const [key, value] of Object.entries(node)) {
			if (key !== "type" && key !== "parent" && typeof value === "object") {
				awaits = visit(value) || awaits;
			}
		}
		if (awaits && loops.has(node.type)) {
			spans.push({ start: offset + node.start, end: offset + node.end });
		}
		return awaits;
	};
	visit(root);
	if (firstAwait !== Number.POSITIVE_INFINITY) {
		spans.push({ start: offset + firstAwait, end: body.span.end });
	}
	return spans;
}

/**
 * Where each write that is a statement stands, by its start: in a list of statements, where a
 * setter call can follow it, or alone (an `if`'s or a loop's body), where the two statements need
 * a block.
 */
function writePositions(component: UfComponent): Map<number, "list" | "single"> {
	const positions = new Map<number, "list" | "single">();
	const lists = new Set(["BlockStatement", "FunctionBody", "SwitchCase", "StaticBlock"]);
	for (const { function: fn } of functionsOf(component)) {
		if (fn.expression) {
			continue;
		}
		const offset = fn.body.span.start;
		const { root } = parseCodeSource(fn.body.code, codeKind(fn.body, component));
		const visit = (node: unknown, list: boolean): void => {
			if (Array.isArray(node)) {
				for (const item of node) {
					visit(item, list);
				}
				return;
			}
			if (!isNode(node)) {
				return;
			}
			if (node.type === "ExpressionStatement") {
				const { expression } = node as unknown as { expression: Node };
				positions.set(offset + expression.start, list ? "list" : "single");
			}
			for (const [key, value] of Object.entries(node)) {
				if (key === "type" || key === "parent" || typeof value !== "object") {
					continue;
				}
				visit(value, Array.isArray(value) && lists.has(node.type));
			}
		};
		visit(root, true);
	}
	return positions;
}

/** A node of oxc's AST, as far as a walk reads it. */
interface Node {
	type: string;
	start: number;
	end: number;
}

function isNode(value: unknown): value is Node {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as Node).type === "string" &&
		typeof (value as Node).start === "number"
	);
}

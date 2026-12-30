// Composition in Qwik (ADR-0053 to ADR-0055):
// - a child is imported from its output file (`import Field from "./Field"`); a component that
//   renders itself is a named `component$` const;
// - a component's event is its QRL prop, `onClear$={…}`, as an element's listener is (ADR-0047);
// - the default slot is projected, `<Slot />`, its fallback the `<Slot>`'s children, which take
//   the values they read as parameters (ADR-0131); any other slot is a QRL render prop,
//   `title$?: QRL<() => JSXOutput>`, rendered `{title$?.()}` (with `?? fallback`), tested
//   `title$` and filled `title$={() => <h2 />}` (`named-slot`, `scoped-slot`: emulated). Qwik's
//   `<Slot>` takes no props and has no presence API, and a plain function prop does not serialise
//   (ADR-0054);
// - a model is a prop and its change callback, `value` and `onValueChange$`: the component reads
//   a `useComputed$` of the prop, or of a local signal while the prop is `undefined`, and a write
//   goes through a `$()` setter that writes the local signal while unbound and awaits the
//   callback; a form control's `v-model` reads its state in render (see `modelAttribute`);
// - a consumer's `class` and `style` are props merged into the element that spreads the rest of
//   the props, its other attributes and listeners (`fallthrough`, ./fallthrough.ts);
// - `defineExpose` fills the consumer's `ref` signal with the exposed QRLs once the component is
//   in the document, and empties it when it goes (`exposeRef`, emulated);
// - an injection key is a `createContextId`, `provide` `useContextProvider`, and `inject`
//   `useContext` with its fallback.
import {
	bindingOf,
	expressionCode,
	js,
	jsxBranch,
	jsxChildren,
	jsxExpression,
	jsxSlotProps,
	writeBacks,
} from "@unframework.dev/codegen";
import type { AnyModelAttribute, JsxContext } from "@unframework.dev/codegen";
import { codeOf, expressionsOf, walk } from "@unframework.dev/ir";
import type {
	Binding,
	BindingId,
	BoundAttribute,
	ComponentNode,
	DynamicNode,
	ElementNode,
	Expression,
	FragmentNode,
	Handler,
	IfNode,
	ModelAttribute,
	ModelBindingAttribute,
	ModelItem,
	RenderNode,
	SlotDeclaration,
	SlotFill,
	SlotOutletNode,
	Span,
	UfComponent,
	UfModule,
} from "@unframework.dev/ir";

import { qwikEventProp } from "./events.ts";
import { Passed, classAndStyleRoot, importedApi } from "./fallthrough.ts";
import { genericModelType } from "./generics.ts";
import { chainedListener, listenerValue } from "./listeners.ts";
import { unreachable } from "./plan.ts";
import type { OutputNames, SetupPlan } from "./plan.ts";
import { clientStatements, handlerStatements, printFunction } from "./setup.ts";
import { optionSource } from "./title.ts";
import { isAlwaysNullish, mayHoldNullish, nullishness } from "./values.ts";

// The ESTree node types, named through codegen's builders: a target imports only ir and codegen.
type AstExpression = Parameters<typeof js.conditionalExpression>[0];
type JsxAttribute = ReturnType<typeof js.jsxAttribute>;

/** A model the component declares (ADR-0054), and the names its output gives it. */
export interface ModelPlan {
	item: ModelItem;
	binding: Binding;
	/** The prop's name: the model's, `value`. */
	name: string;
	/** The destructured prop: its name, or `valueProp` where the source takes it. */
	prop: string;
	/** The change callback's prop, `onValueChange$`, and its destructured local. */
	callbackProp: string;
	callback: string;
	/** The signal that holds the value while the consumer binds none. */
	local: string;
	/** The `$()` setter a write calls. */
	setter: string;
	/** Whether client code writes it: the setter and the callback are declared only then. */
	written: boolean;
}

/** What a component's composition adds to its props and names. */
export interface CompositionPlan {
	/** Each slot rendered as a QRL render prop, by its name: the destructured `title$`. */
	readonly slots: ReadonlyMap<string, string>;
	/** Each model, by its binding. */
	readonly models: ReadonlyMap<BindingId, ModelPlan>;
	/**
	 * The `class` and `style` props a consumer's attributes fall through as, which the node that
	 * spreads the rest merges (`target`, ./fallthrough.ts).
	 */
	readonly fallthrough?: { className: string; style: string; target: Span };
	/** The `ref` prop that `defineExpose` fills. */
	readonly expose?: { ref: string };
	/** What the component takes apart from its declared props (ADR-0118, ./fallthrough.ts). */
	readonly passed?: Passed;
}

/** Plans a component's composition: see {@link CompositionPlan}. */
export function planComposition(
	component: UfComponent,
	module: UfModule,
	names: OutputNames,
): CompositionPlan {
	// Each prop's local: destructured, or read from the props object in the object form.
	const props =
		component.propsParameter?.form === "object" ? component.propsParameter.name : undefined;
	const local = (prop: string, name = prop) =>
		props === undefined ? names.fresh(name) : `${props}.${prop}`;
	const slots = new Map<string, string>();
	for (const slot of renderedSlots(component)) {
		slots.set(slot, local(slotProp(slot)));
	}
	const written = new Set<BindingId>();
	for (const { code, context } of codeOf(component)) {
		if (context !== "client") {
			continue;
		}
		for (const reference of code.refs) {
			if (reference.kind === "Write") {
				written.add(reference.binding);
			}
		}
	}
	// A model a `v-model` binds, on an element or a child, is written there too.
	walk(component.render, {
		enter(node) {
			if (!("attributes" in node)) {
				return;
			}
			for (const attribute of node.attributes) {
				if (attribute.kind !== "Model" && attribute.kind !== "ModelBinding") {
					continue;
				}
				for (const reference of attribute.value.refs) {
					if (reference.kind === "Binding") {
						written.add(reference.binding);
					}
				}
			}
		},
	});
	const models = new Map<BindingId, ModelPlan>();
	for (const item of component.setup) {
		if (item.kind !== "Model") {
			continue;
		}
		const binding = bindingOf(component, item.binding);
		const taken = names.imports.scope.has(item.name);
		const callbackProp = modelCallback(item.name);
		models.set(item.binding, {
			item,
			binding,
			name: item.name,
			prop: local(item.name, taken ? `${item.name}Prop` : item.name),
			callbackProp,
			callback: local(callbackProp),
			local: names.fresh(`${binding.name}Local`),
			setter: names.fresh(`set${capitalized(binding.name)}`),
			written: written.has(item.binding),
		});
	}
	const passed = new Passed(component, module, declaredProps(component), (name) =>
		names.fresh(name),
	);
	// A root `<component is>` over tags takes the consumer's `class` and `style` alone, with no
	// rest (ADR-0119).
	const target = passed.target ?? classAndStyleRoot(component, module)?.span;
	return {
		slots,
		models,
		...(target
			? {
					fallthrough: { className: local("class", "className"), style: local("style"), target },
				}
			: {}),
		...(component.exposes ? { expose: { ref: local("ref") } } : {}),
		...(passed.target || passed.rootRef ? { passed } : {}),
	};
}

/**
 * The props a component declares, by the names a consumer passes them as: its props, its events'
 * and models' QRL props, its render-prop slots, `class` and `style`, and the `ref` it exposes
 * through. None of them falls through (ADR-0118).
 */
export function declaredProps(component: UfComponent): Set<string> {
	const declared = new Set(component.props.map((prop) => prop.name));
	for (const event of component.emits?.events ?? []) {
		declared.add(qwikEventProp(event.name));
	}
	for (const item of component.setup) {
		if (item.kind !== "Model") {
			continue;
		}
		declared.add(item.name);
		declared.add(modelCallback(item.name));
	}
	for (const slot of component.slots?.slots ?? []) {
		if (isRenderProp(component, slot.name)) {
			declared.add(slotProp(slot.name));
		}
	}
	declared.add("class");
	declared.add("style");
	if (component.exposes) {
		declared.add("ref");
	}
	return declared;
}

/**
 * The context names Qwik's Vite plugin strips from an app's build, as `stripCtxName`: a `$`
 * segment whose name starts with one becomes a no-op QRL, whose call throws `Code(Q14)`. The
 * client build strips the first list and the server build the second (`@qwik.dev/core`
 * 2.0.0-rc.5, `dist/optimizer.mjs:578` and `:587`, applied at `:932`). A `lib` build strips
 * nothing, so only a source build shows it (ADR-0158).
 */
export const STRIPPED_CONTEXT_NAMES: {
	readonly client: ReadonlyArray<string>;
	readonly server: ReadonlyArray<string>;
} = {
	client: [
		"useServer",
		"route",
		"server",
		"action$",
		"loader$",
		"zod$",
		"validator$",
		"globalAction$",
	],
	server: ["useClient", "useBrowser", "useVisibleTask", "client", "browser", "event$"],
};

/** Whether an app's client or server build strips a `$` prop of this name. */
function stripped(prop: string): boolean {
	return [...STRIPPED_CONTEXT_NAMES.client, ...STRIPPED_CONTEXT_NAMES.server].some((name) =>
		prop.startsWith(name),
	);
}

/**
 * The QRL prop of a slot rendered as a render prop: `title$`, `item$`. A name an app's build
 * strips takes `<slot>Slot$`, like `actionSlot$`, and `slot<Slot>$`, like `slotRoute$`, where
 * the slot's own name starts with a stripped one (ADR-0158). The component and its consumers
 * compute it from the slot's name alone.
 */
export function slotProp(slot: string): string {
	for (const prop of [`${slot}$`, `${slot}Slot$`]) {
		if (!stripped(prop)) {
			return prop;
		}
	}
	return `slot${capitalized(slot)}$`;
}

/**
 * The first two of a component's render-prop slots that `slotProp` gives one name, like `action`
 * and `actionSlot`, which the qwik target reports (ADR-0158).
 */
export function slotPropClash(
	component: UfComponent,
): [SlotDeclaration, SlotDeclaration] | undefined {
	const seen = new Map<string, SlotDeclaration>();
	for (const slot of component.slots?.slots ?? []) {
		if (!isRenderProp(component, slot.name)) {
			continue;
		}
		const earlier = seen.get(slotProp(slot.name));
		if (earlier) {
			return [earlier, slot];
		}
		seen.set(slotProp(slot.name), slot);
	}
	return undefined;
}

/** The change callback of a model, by ADR-0012's names: `onValueChange$`. */
export function modelCallback(model: string): string {
	return qwikEventProp(`${model}Change`);
}

/**
 * Whether a slot is rendered as a QRL render prop: every slot but a default one without props,
 * which `<Slot />` projects. A `<Slot />` projects once, and in a fill a child renders it
 * projects the child's content: a default slot the component renders more than once at a time,
 * or inside such a fill, is a render prop too (ADR-0128).
 */
export function isRenderProp(component: UfComponent, slot: string): boolean {
	if (slot !== "default") {
		return true;
	}
	const declared = component.slots?.slots.find((each) => each.name === slot);
	return Boolean(declared && (declared.props || defaultProp(declared)));
}

/**
 * Whether a default slot without props is `default$`: `<Slot />` projects once (`repeated` or
 * `inFill`, ADR-0128), and says nothing of whether it got content (`tested`, ADR-0144).
 */
function defaultProp(slot: { repeated?: true; inFill?: true; tested?: true }): boolean {
	return Boolean(slot.repeated || slot.inFill || slot.tested);
}

/**
 * Whether a fill is the children a child projects: the default slot's without a parameter, but
 * for a child whose default slot is the render prop `default$` because it's `repeated`, `inFill`
 * (ADR-0128) or `tested` (ADR-0144). The child's API says so, or its declaration where the
 * module declares it.
 */
export function projectedFill(fill: SlotFill, module: UfModule, child: string): boolean {
	if (fill.slot !== "default" || fill.parameter) {
		return false;
	}
	const api = importedApi(module, child);
	const slots =
		api === null ? module.components.find((each) => each.name === child)?.slots?.slots : api?.slots;
	const slot = slots?.find((each) => each.name === "default");
	return !(slot && defaultProp(slot));
}

/**
 * A child that the parent forwards a slot into as its `<Slot />`, written once per presence of
 * that slot (ADR-0144): `default$ ? <Box>{default$?.()}</Box> : <Box />`. Qwik counts any child
 * it projects, one that renders nothing included, so a fill passed where the slot is absent
 * would hide the `<Slot>`'s fallback. A `<component is>` whose candidates take the fill
 * differently is written per candidate (ADR-0128), each through this. `slots` names the
 * component's own render-prop slots.
 */
export function presenceBranches(
	node: ComponentNode | DynamicNode,
	module: UfModule,
	slots: ReadonlyMap<string, string>,
): ComponentNode | DynamicNode | IfNode {
	const fills = node.fills ?? [];
	const projected = fills.find(
		(fill) =>
			fill.forward !== undefined &&
			candidatesOf(node).every((child) => projectedFill(fill, module, child)),
	);
	if (!projected) {
		return node;
	}
	const withFills = (list: Array<SlotFill>): ComponentNode | DynamicNode =>
		node.kind === "Component" ? { ...node, fills: list } : { ...node, fills: list };
	const { span } = node;
	const outlet: SlotOutletNode = {
		kind: "SlotOutlet",
		slot: projected.forward!,
		fallback: [],
		span,
	};
	const passed: SlotFill = { slot: "default", children: [outlet], span: projected.span };
	return {
		kind: "If",
		branches: [
			{
				condition: { code: slots.get(projected.forward!)!, span, refs: [] },
				children: [withFills(fills.map((fill) => (fill === projected ? passed : fill)))],
				span,
			},
			{ children: [withFills(fills.filter((fill) => fill !== projected))], span },
		],
		span,
	};
}

/**
 * The render tree with {@link presenceBranches} applied to each component element and
 * `<component is>`, inner ones first. A node it doesn't change keeps its identity, since the
 * target keys what it plans by node and by expression.
 */
export function withForwardedDefaults<T>(
	value: T,
	module: UfModule,
	slots: ReadonlyMap<string, string>,
): T {
	if (Array.isArray(value)) {
		const next = value.map((item: unknown) => withForwardedDefaults(item, module, slots));
		return next.some((item, index) => item !== value[index]) ? (next as T) : value;
	}
	if (value === null || typeof value !== "object") {
		return value;
	}
	let changed = false;
	const next: Record<string, unknown> = {};
	for (const [key, child] of Object.entries(value) as Array<[string, unknown]>) {
		next[key] =
			key === "span" || key === "attributes" ? child : withForwardedDefaults(child, module, slots);
		changed ||= next[key] !== child;
	}
	const copy = (changed ? next : value) as unknown as RenderNode;
	return (
		copy.kind === "Component" || copy.kind === "Dynamic"
			? presenceBranches(copy, module, slots)
			: copy
	) as T;
}

/** The components a component element or a `<component is>` may render, by their local names. */
export function candidatesOf(node: ComponentNode | DynamicNode): Array<string> {
	return node.kind === "Component"
		? [node.component]
		: node.candidates.flatMap((each) => (each.kind === "Component" ? [each.component] : []));
}

/**
 * The render-prop slots the component's code names, in the order it first names them: an outlet
 * or a forwarded fill, then a presence test.
 */
function renderedSlots(component: UfComponent): Array<string> {
	const found: Array<string> = [];
	const add = (slot: string) => {
		if (isRenderProp(component, slot) && !found.includes(slot)) {
			found.push(slot);
		}
	};
	walk(component.render, {
		enter(node) {
			if (node.kind === "SlotOutlet") {
				add(node.slot);
			}
			if (node.kind !== "Component" && node.kind !== "Dynamic") {
				return;
			}
			for (const fill of node.kind === "Component" ? node.fills : (node.fills ?? [])) {
				if (fill.forward !== undefined) {
					add(fill.forward);
				}
			}
		},
	});
	for (const { expression } of expressionsOf(component)) {
		for (const reference of expression.refs) {
			if (reference.kind === "Slot") {
				add(reference.slot);
			}
		}
	}
	return found;
}

/**
 * Where a component renders a slot: `<Slot />` for the default one, with its fallback as the
 * `<Slot>`'s children; `{title$?.()}`, `{item$?.({ item })}` for a render prop, and
 * `{title$?.() ?? fallback}` with a fallback.
 */
export function slotOutlet(
	node: SlotOutletNode,
	context: JsxContext,
	plan: CompositionPlan,
	slotComponent: () => string,
	locals: RenderLocals,
	fresh: (name: string) => string,
): AstExpression {
	const local = plan.slots.get(node.slot);
	if (local === undefined) {
		return js.jsxElement(slotComponent(), [], slotFallback(node, context, locals, fresh));
	}
	const props = jsxSlotProps(node, context);
	const args = props ? [props] : [];
	if (!node.fallback.length) {
		return optionalCall(local, args);
	}
	// `title$?.() ?? fallback`, not a ternary: Qwik's lint takes a call of a `$` name as a loader
	// (`qwik/loader-location`). A filled slot's call is a promise, never nullish.
	return js.logicalExpression("??", optionalCall(local, args), jsxBranch(node.fallback, context));
}

/** The kinds of binding Qwik's output reads as a signal, or through its props: a reactive read. */
const REACTIVE_KINDS: ReadonlySet<Binding["kind"]> = new Set([
	"prop",
	"model",
	"state",
	"derived",
	"context",
	"usedState",
	"usedDerived",
]);

/**
 * The `<Slot>`'s children: its fallback. A fallback that reads a reactive binding takes each as
 * a parameter of an arrow it calls in place, `<Slot>{((user) => user.name)(user)}</Slot>`, so it
 * holds no signal: Qwik's scheduler loops forever when a signal in a `<Slot>`'s fallback changes
 * in the update in which the component's own render removes the `<Slot>` (ADR-0131). A prop
 * keeps its name, which TypeScript narrows through the call as the branch does; a signal's
 * value takes a name of its own, so a listener in the fallback still writes the signal. What
 * the render declares before it returns (`const Tag = …`, a control's `const currentText = …`)
 * the arrow declares, beside the parameters it reads.
 */
function slotFallback(
	node: SlotOutletNode,
	context: JsxContext,
	locals: RenderLocals,
	fresh: (name: string) => string,
): ReturnType<typeof jsxChildren> {
	const { component } = context;
	const within = (span: Span) =>
		node.fallback.some((child) => child.span.start <= span.start && span.end <= child.span.end);
	const reactive = expressionsOf(component).some(
		({ expression }) =>
			within(expression.span) &&
			expression.refs.some(
				(reference) =>
					reference.kind === "Binding" &&
					REACTIVE_KINDS.has(bindingOf(component, reference.binding).kind),
			),
	);
	if (!reactive) {
		return jsxChildren(node.fallback, context);
	}
	// A parameter for each reactive binding the body prints, in the order it prints them.
	const parameters = new Map<BindingId, { name: string; value: string }>();
	const rules = context.rules!;
	locals.enter(false, true);
	const body = jsxBranch(node.fallback, {
		...context,
		rules: {
			...rules,
			binding(reference, binding, written, site) {
				const value = rules.binding(reference, binding, written, site);
				if (site !== "render" || !REACTIVE_KINDS.has(binding.kind)) {
					return value;
				}
				let parameter = parameters.get(binding.id);
				if (parameter === undefined) {
					const name = IDENTIFIER.test(value) ? value : fresh(`${binding.name}Value`);
					parameter = { name, value };
					parameters.set(binding.id, parameter);
				}
				return parameter.name;
			},
		},
	});
	const values = [...parameters.values()];
	const arrow = js.arrowFunction(
		values.map(({ name }) => context.placeholders.parameter(name)),
		body,
	);
	const call = js.callExpression(
		withLocals(arrow, locals.leave(), context),
		values.map(({ value }) => context.placeholders.expression(value)),
	);
	return [js.jsxExpressionContainer(call)];
}

/** A plain identifier: a prop's own name, which its parameter may shadow. */
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

/** `name?.(args)`. */
function optionalCall(
	name: string,
	args: Parameters<typeof js.callExpression>[1],
): ReturnType<typeof js.chainExpression> {
	return js.chainExpression({ ...js.callExpression(js.identifier(name), args), optional: true });
}

/**
 * Whether nodes in expression position print a slot's call, not JSX: one outlet, or one
 * conditional that has such nodes as a branch.
 */
function isSlotCall(nodes: ReadonlyArray<RenderNode>): boolean {
	const [only, ...rest] = nodes;
	if (only === undefined || rest.length) {
		return false;
	}
	return (
		only.kind === "SlotOutlet" ||
		(only.kind === "If" && only.branches.some((branch) => isSlotCall(branch.children)))
	);
}

/**
 * A fill of a child's render-prop slot (ADR-0054): `title$={() => <h2 />}`, a scoped one
 * `item$={({ item }) => …}`, and a forwarded one the parent's own `title$`. Qwik's optimizer
 * makes the arrow a QRL, as it makes a listener's.
 */
export function fillAttribute(
	fill: SlotFill,
	context: JsxContext,
	plan: CompositionPlan,
	locals: RenderLocals,
): Array<JsxAttribute> {
	const name = slotProp(fill.slot);
	if (fill.forward !== undefined) {
		const local = plan.slots.get(fill.forward)!;
		return [js.jsxAttribute(name, js.jsxExpressionContainer(js.identifier(local)))];
	}
	locals.enter(true);
	// A fill that is one slot's outlet, or a conditional with one as a branch, calls that slot's
	// QRL, which returns a promise, so it renders in a fragment: a render prop returns `JSXOutput`.
	const body = isSlotCall(fill.children)
		? js.jsxFragment(jsxChildren(fill.children, context))
		: jsxBranch(fill.children, context);
	const parameter = fill.parameter && (fill.parameter.name ?? fill.parameter.pattern!.code);
	const arrow = js.arrowFunction(
		parameter === undefined ? [] : [context.placeholders.parameter(parameter)],
		body,
	);
	return [
		js.jsxAttribute(name, js.jsxExpressionContainer(withLocals(arrow, locals.leave(), context))),
	];
}

/** `value` → `Value`. */
export function capitalized(name: string): string {
	return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

/**
 * A listener of a child's event (ADR-0053): a setup function as its QRL, or one written in place
 * as the arrow the optimizer makes a QRL, its calls of QRLs awaited (./calls.ts). A function that
 * moved to module scope is called from an arrow, which takes the event's payload.
 */
export function componentHandler(
	handler: Handler,
	context: JsxContext,
	plan: SetupPlan,
): AstExpression {
	if (handler.kind === "Inline") {
		return context.placeholders.expression(printFunction(plan, handler.function, "client").text);
	}
	const fn = plan.functions.get(handler.binding)!;
	if (fn.form !== "module") {
		return js.identifier(fn.qrl);
	}
	return context.placeholders.expression(`(...payload) => ${fn.binding.name}(...payload)`);
}

/**
 * A handler of a root component's event the component passes on (ADR-0130): it runs the
 * component's own listener, then the consumer's, `consumer`, with the payload, whose names
 * `payload` gives. An inline listener's own code is written out, under its own parameters' names.
 */
export function chainedHandler(
	handler: Handler,
	payload: ReadonlyArray<string>,
	consumer: string,
	context: JsxContext,
	plan: SetupPlan,
): AstExpression {
	const fn = handler.kind === "Inline" ? handler.function : undefined;
	const inline =
		fn !== undefined &&
		!fn.async &&
		fn.parameters.length <= payload.length &&
		fn.parameters.every((parameter) => parameter.name !== undefined && !parameter.rest);
	const names = payload.map((name, index) => (inline && fn.parameters[index]?.name) || name);
	const parameters = names.join(", ");
	let own: string;
	if (inline) {
		own = handlerStatements(plan, fn);
	} else if (handler.kind === "Function") {
		const local = plan.functions.get(handler.binding)!;
		own = clientStatements(
			plan,
			`${local.form === "module" ? local.binding.name : local.qrl}(${parameters});`,
		);
	} else {
		own = `await (${printFunction(plan, handler.function, "client").text})(${parameters});`;
	}
	const async = /\bawait\b/.test(own) ? "async " : "";
	return context.placeholders.expression(
		`${async}(${parameters}) => {\n${own}\n${consumer}?.(${parameters});\n}`,
	);
}

/**
 * A component's `v-model:<name>` (ADR-0054): the child's prop and the callback it writes the model
 * with, the parent's own model's setter or an arrow that writes its state,
 * `(value) => (cups.value = value)`. Where the parent's code may write the model back, the child
 * takes what it wrote for one render first (ADR-0153).
 */
export function modelBinding(
	attribute: ModelBindingAttribute,
	context: JsxContext,
	plan: SetupPlan,
	shown: ShownModels,
): Array<JsxAttribute> {
	const { value, model: name } = attribute;
	const prop = (key: string, code: string) =>
		js.jsxAttribute(key, js.jsxExpressionContainer(context.placeholders.expression(code)));
	const reference = value.refs.find((each) => each.kind === "Binding");
	const binding = reference && bindingOf(plan.component, reference.binding);
	const setter = binding && plan.composition.models.get(binding.id)?.setter;
	const parameter = binding?.name === "value" ? "next" : "value";
	const written = shown.written(attribute);
	if (written === undefined) {
		return [
			js.jsxAttribute(name, js.jsxExpressionContainer(jsxExpression(value, context))),
			prop(modelCallback(name), setter ?? `(${parameter}) => (${value.code} = ${parameter})`),
		];
	}
	const read = expressionCode(value, context);
	const pass = `${plan.names.once("passModel")}(${written}, ${parameter});`;
	const write =
		setter === undefined ? `${value.code} = ${parameter};` : `return ${setter}(${parameter});`;
	return [
		prop(name, `${written}.value ? ${written}.value.value : ${read}`),
		prop(modelCallback(name), `(${parameter}) => {\n${pass}\n${write}\n}`),
	];
}

/**
 * What shows the `v-model`s that the component's own code may write back (ADR-0153, codegen's
 * `writeBacks`): for a native control's, a signal that remembers the control the person changed
 * last, and a task that sets it on each write; for a component's, a signal that holds what the
 * child wrote. A `ref` would not do: in a list one `v-model` prints many controls.
 */
export class ShownModels {
	readonly #plan: SetupPlan;
	readonly #models: ReadonlySet<AnyModelAttribute>;
	/** Each signal, by what its task needs: the controls of one model share one, as radios do. */
	readonly #controls = new Map<string, string>();
	readonly #written = new Map<ModelBindingAttribute, string>();
	/** The signals and the tasks, which come after the setup, so after the component's watchers. */
	readonly statements: Array<string> = [];

	constructor(plan: SetupPlan) {
		this.#plan = plan;
		this.#models = writeBacks(plan.component);
	}

	/** The signal that remembers a `v-model`'s control, where the model may be written back. */
	control(attribute: ModelAttribute, element: ElementNode): string | undefined {
		if (!this.#models.has(attribute)) {
			return undefined;
		}
		const { names } = this.#plan;
		const model = modelBindingName(attribute.value, this.#plan);
		const type = controlType(element);
		const options = modelTextOptions(attribute);
		const key = `${model} ${type} ${options ?? ""}`;
		let signal = this.#controls.get(key);
		if (signal === undefined) {
			signal = names.fresh(`${model}Control`);
			this.#controls.set(key, signal);
			const track = names.once("track");
			const shown = [`${signal}.value`, `${track}(${model})`, ...(options ? [options] : [])];
			this.statements.push(
				`const ${signal} = ${names.core("useSignal")}<${type}>();`,
				`${names.core("useTask$")}(({ ${track === "track" ? track : `track: ${track}`} }) => {\n${names.once("showModel")}(${shown.join(", ")});\n});`,
			);
		}
		return signal;
	}

	/** The signal that holds what a child wrote to its model, where that may be written back. */
	written(attribute: ModelBindingAttribute): string | undefined {
		if (!this.#models.has(attribute)) {
			return undefined;
		}
		let signal = this.#written.get(attribute);
		if (signal === undefined) {
			const { names } = this.#plan;
			const model = modelBindingName(attribute.value, this.#plan);
			signal = names.fresh(`${model}Written`);
			this.#written.set(attribute, signal);
			this.statements.push(
				`const ${signal} = ${names.core("useSignal")}<{ value: typeof ${model}.value }>();`,
			);
		}
		return signal;
	}
}

/** The DOM type of a `v-model`'s control that is no `<input>`, by its tag. */
const CONTROL_TYPES: Readonly<Record<string, string>> = {
	select: "HTMLSelectElement",
	textarea: "HTMLTextAreaElement",
};

/** The DOM type of a `v-model`'s control. */
function controlType(element: ElementNode): string {
	return CONTROL_TYPES[element.tag] ?? "HTMLInputElement";
}

/**
 * What the component's render declares before it returns (ADR-0054): the `const` a
 * `<component is>` renders, and the values form controls read in render.
 */
export class RenderLocals {
	readonly #plan: SetupPlan;
	readonly #declared = new Map<string, string>();
	readonly statements: Array<string> = [];
	/** The callbacks being printed (a list's, a fill's), innermost last, with what they declare. */
	readonly #scopes: Array<{
		statements: Array<string>;
		fill: boolean;
		functions: Map<string, string>;
		/** Whether it takes what the render declares, a slot's fallback's arrow (ADR-0131). */
		captures: boolean;
		declared: Map<string, string>;
	}> = [];

	constructor(plan: SetupPlan) {
		this.#plan = plan;
	}

	/**
	 * `const Tag = …;`, under a fresh name: in the innermost callback where `local`, and otherwise
	 * in the innermost one that captures the render's declarations.
	 */
	declare(base: string, code: string, local = false): string {
		const name = this.#plan.names.fresh(base);
		const scope = local ? this.#scopes.at(-1) : this.#capturing();
		(scope?.statements ?? this.statements).push(`const ${name} = ${code};`);
		return name;
	}

	/** `const manyCopies = useConstant(…);`, in the component's body: no callback may call a hook. */
	hook(base: string, code: string): string {
		const name = this.#plan.names.fresh(base);
		this.statements.push(`const ${name} = ${code};`);
		return name;
	}

	/** A read of a model's value in render, declared once: `const currentName = name.value;`. */
	current(read: string, base: string): string {
		// Declared where it is read first: a capturing callback's own is visible only inside it.
		const declared = this.#capturing()?.declared ?? this.#declared;
		let name = this.#declared.get(read) ?? declared.get(read);
		if (name === undefined) {
			name = this.declare(`current${capitalized(base)}`, read);
			declared.set(read, name);
		}
		return name;
	}

	/**
	 * Starts printing a callback: a list's, a fill's (a `$` scope), or one that `captures` what the
	 * render would declare before it returns.
	 */
	enter(fill: boolean, captures = false): void {
		this.#scopes.push({
			statements: [],
			fill,
			functions: new Map(),
			captures,
			declared: new Map(),
		});
	}

	#capturing() {
		return this.#scopes.findLast((scope) => scope.captures);
	}

	/** Ends the callback {@link enter} started: what it declares, its functions first. */
	leave(): Array<string> {
		const scope = this.#scopes.pop()!;
		return [...scope.functions.values(), ...scope.statements];
	}

	/** Whether a fill's callback is being printed: its code runs as a `$` scope. */
	get inFill(): boolean {
		return this.#scopes.some((scope) => scope.fill);
	}

	/** Declares a setup function in the innermost fill's callback, once. */
	declareInFill(name: string, declaration: () => string): void {
		const fill = this.#scopes.findLast((scope) => scope.fill);
		if (!fill || fill.functions.has(name)) {
			return;
		}
		fill.functions.set(name, declaration());
	}
}

/**
 * A callback's arrow with what it declares before what it returns:
 * `(item) => { const Tag = item.tag; return <Tag />; }`.
 */
export function withLocals(
	arrow: ReturnType<typeof js.arrowFunction>,
	statements: ReadonlyArray<string>,
	context: JsxContext,
): ReturnType<typeof js.arrowFunction> {
	const { body } = arrow;
	if (!statements.length || body.type === "BlockStatement") {
		return arrow;
	}
	return js.arrowFunction(arrow.params, [
		context.placeholders.statements(`${statements.join("\n")}\n`),
		js.returnStatement(body),
	]);
}

/** Whether an expression reads a binding only a callback of the render declares. */
export function readsRenderLocal(expression: Expression, component: UfComponent): boolean {
	return expression.refs.some(
		(reference) =>
			reference.kind === "Binding" &&
			["loopVar", "slotScope"].includes(bindingOf(component, reference.binding).kind),
	);
}

/**
 * The expressions of the fills a component passes as render props: Qwik's optimizer makes each
 * fill a `$` scope, which declares a copy of each setup function it calls, as a listener does.
 */
export function fillExpressions(component: UfComponent, module: UfModule): Set<Expression> {
	const found = new Set<Expression>();
	walk(component.render, {
		enter(node) {
			if (node.kind !== "Component" && node.kind !== "Dynamic") {
				return;
			}
			const children = candidatesOf(node);
			for (const fill of node.kind === "Component" ? node.fills : (node.fills ?? [])) {
				if (
					fill.forward !== undefined ||
					children.every((child) => projectedFill(fill, module, child))
				) {
					continue;
				}
				const render: FragmentNode = { kind: "Fragment", children: fill.children, span: fill.span };
				for (const { expression } of expressionsOf({
					...component,
					props: [],
					setup: [],
					render,
				})) {
					found.add(expression);
				}
			}
		},
	});
	return found;
}

/**
 * A form control's `v-model` (ADR-0054): its state from the model, and the listener that writes
 * it back, which takes the control as Qwik's element argument. Qwik writes a prop the optimizer
 * can make a signal (`value={name.value}`, as `bind:value`) as an attribute when it creates the
 * element, and any other as the DOM property, as Vue does (ADR-0058): so the control reads its
 * model in render, through a local. A text control listens to `input`, a lazy one to `change`; a
 * modifier or a number control's cast goes through `modelText`, which also keeps the person's own
 * text where it reads as the value, as Vue's `vModelText` does, through a ref to the control, or
 * through `modelCopies` where the control is `repeated` (ADR-0154). A checkbox binds `checked`,
 * into an array through `toggle`; a radio is checked where the model holds its value; a select's
 * options are selected where the model holds theirs (./index.ts), and a multiple one writes
 * `selectedValues`. In a list in a fill, the listener is `$(…)`, as an element's is there
 * (`Listeners.explicit`).
 */
export function modelAttribute(
	attribute: ModelAttribute,
	element: ElementNode,
	context: JsxContext,
	plan: SetupPlan,
	locals: RenderLocals,
	shown: ShownModels,
	explicit: boolean,
	repeated: RepeatedField | undefined,
): Array<JsxAttribute> {
	const read = expressionCode(attribute.value, context);
	const current = locals.current(read, modelBindingName(attribute.value, plan));
	const model = modelListener(attribute, element, context, plan, shown);
	const { event } = model;
	// An element that listens to the event itself runs the model's handler first in its own prop
	// (./listeners.ts), as Vue's directive listens before the element's listeners: two props of
	// one name fail type-checking (TS17001).
	const listens = element.attributes.some(
		(other) => other.kind === "Event" && other.event === event,
	);
	// On the element that spreads the props' rest, the consumer's listener of the event runs after
	// the model's write, in its handler (./fallthrough.ts, ./listeners.ts).
	const passed = listens ? undefined : plan.composition.passed?.listener(element, event);
	const handler = chainedListener(plan, { model, ...(passed === undefined ? {} : { passed }) });
	const listener = listens
		? []
		: [
				js.jsxAttribute(
					qwikEventProp(event),
					js.jsxExpressionContainer(listenerValue(plan, context, { handler }, explicit)),
				),
			];
	const prop = (name: string, code: string) =>
		js.jsxAttribute(name, js.jsxExpressionContainer(context.placeholders.expression(code)));
	switch (attribute.control) {
		case "text":
		case "number":
		case "textarea": {
			const options = modelTextOptions(attribute);
			if (!options) {
				// Qwik removes the attribute for `null` and leaves the property, so the field would keep
				// its text: such a model shows as no text, as Vue's `vModelText` writes it.
				const reference = attribute.value.refs.find((each) => each.kind === "Binding");
				const nullish = reference && mayHoldNullish(reference.binding, plan.component, plan.module);
				return [prop("value", nullish ? `${current} ?? ""` : current), ...listener];
			}
			if (repeated) {
				const base = modelBindingName(attribute.value, plan);
				return [
					...repeatedField(element, context, repeated, plan, locals, base, current, options),
					...listener,
				];
			}
			const modelText = plan.names.once("modelText");
			const ref = controlRef(element, plan, locals, modelBindingName(attribute.value, plan));
			return [
				...(ref.attribute
					? [js.jsxAttribute("ref", js.jsxExpressionContainer(js.identifier(ref.name)))]
					: []),
				prop("value", `${modelText}.shown(${ref.name}.value, ${current}, ${options})`),
				...listener,
			];
		}
		case "checkbox":
			return [prop("checked", current), ...listener];
		case "checkbox-group":
			return [
				prop("checked", `${current}.includes(${controlValue(element, context)})`),
				...listener,
			];
		case "radio":
			return [prop("checked", `${current} === ${controlValue(element, context)}`), ...listener];
		case "select":
		case "select-multiple":
			return listener;
		default:
			return unreachable(attribute.control);
	}
}

/**
 * The listener a form control's `v-model` writes its model back with: the event, and the
 * handler, which takes the control as Qwik's element argument (see {@link modelAttribute}).
 */
export function modelListener(
	attribute: ModelAttribute,
	element: ElementNode,
	context: JsxContext,
	plan: SetupPlan,
	shown: ShownModels,
): { event: string; handler: string; write: string } {
	const remembered = shown.control(attribute, element);
	// A model or state of a generic component's type parameter takes the control's value as its
	// type (src/generics.ts).
	const reference = attribute.value.refs.find((each) => each.kind === "Binding");
	const generic = reference && genericModelType(plan.component, reference.binding);
	const typed = (value: string) => (generic ? `${value} as ${generic}` : value);
	// The name every handler of the element gives Qwik's element argument (./listeners.ts), so a
	// handler that runs the write beside other listeners reads it.
	const control = plan.names.once("element");
	const event = modelEvent(attribute);
	const listener = (value: string, parameters = `_, ${control}`) => {
		const write = modelWrite(attribute.value, value, plan);
		if (remembered === undefined) {
			return { event, handler: `(${parameters}) => ${write}`, write };
		}
		// The task that shows the model runs on its write, so the control comes first.
		const remember = `${remembered}.value = ${control};`;
		return {
			event,
			handler: `(_, ${control}) => {\n${remember}\nreturn ${write};\n}`,
			write: `${remember}\n${write}`,
		};
	};
	switch (attribute.control) {
		case "text":
		case "number":
		case "textarea": {
			const options = modelTextOptions(attribute);
			return options
				? listener(typed(`${plan.names.once("modelText")}.read(${control}, ${options})`))
				: listener(typed(`${control}.value`));
		}
		case "checkbox":
			return listener(`${control}.checked`);
		case "checkbox-group": {
			const read = expressionCode(attribute.value, context);
			const value = controlValue(element, context);
			return listener(`${plan.names.once("toggle")}(${read}, ${value}, ${control}.checked)`);
		}
		case "radio":
			return listener(controlValue(element, context), "");
		case "select":
			return listener(typed(`${control}.value`));
		case "select-multiple":
			return listener(typed(`${plan.names.once("selectedValues")}(${control})`));
		default:
			return unreachable(attribute.control);
	}
}

/** A field whose one `v-model` the page may hold more than once at a time (ADR-0154). */
export interface RepeatedField {
	/** Whether it is a `<Transition>`'s child, whose helper hands a `ref` function an `Element`. */
	inTransition: boolean;
}

/** Whether `modelText` runs a `v-model`: a text control's, with a modifier or a number's cast. */
export function usesModelText(attribute: ModelAttribute): boolean {
	return (
		["text", "number", "textarea"].includes(attribute.control) &&
		modelTextOptions(attribute) !== undefined
	);
}

/**
 * A repeated field's `ref` and `value` (ADR-0154). Its copies are a set no render follows: each
 * copy's `ref` runs on every render, so a signal it wrote, and render read, would render forever.
 * The field's own template ref is filled by the same `ref`, and never read here.
 */
function repeatedField(
	element: ElementNode,
	context: JsxContext,
	repeated: RepeatedField,
	plan: SetupPlan,
	locals: RenderLocals,
	base: string,
	current: string,
	options: string,
): Array<JsxAttribute> {
	const { names } = plan;
	const type = controlType(element);
	const copies = locals.hook(
		`${base}Copies`,
		`${names.core("useConstant")}((): Set<${type}> => new Set())`,
	);
	const helper = names.once("modelCopies");
	const parameter = names.once("element");
	const copy = repeated.inTransition ? `${parameter} as ${type}` : parameter;
	const show = `${helper}.show(${copies}, ${copy}, ${current})`;
	const own = element.attributes.find((attribute) => attribute.kind === "Ref");
	const ref =
		own?.kind === "Ref"
			? `(${parameter}) => {\n${bindingOf(plan.component, own.binding).name}.value = ${copy};\n${show};\n}`
			: `(${parameter}) => ${show}`;
	return [
		js.jsxAttribute("ref", js.jsxExpressionContainer(context.placeholders.expression(ref))),
		js.jsxAttribute(
			"value",
			js.jsxExpressionContainer(
				context.placeholders.expression(`${helper}.shown(${copies}, ${current}, ${options})`),
			),
		),
	];
}

/** The event a form control's `v-model` writes its model on. */
export function modelEvent({ control, lazy }: ModelAttribute): "change" | "input" {
	const text = control === "text" || control === "number" || control === "textarea";
	return text && !lazy ? "input" : "change";
}

/** A text control's `modelText` options, from its modifiers and its type, or none. */
function modelTextOptions(attribute: ModelAttribute): string | undefined {
	const modifiers = [
		...(attribute.trim ? ["trim: true"] : []),
		...(attribute.lazy ? ["lazy: true"] : []),
		...(attribute.number || attribute.control === "number" ? ["number: true"] : []),
	];
	return modifiers.length ? `{ ${modifiers.join(", ")} }` : undefined;
}

/** The name of the state or the model a `v-model` binds: `name` in `name.value`. */
function modelBindingName(value: Expression, plan: SetupPlan): string {
	const reference = value.refs.find((each) => each.kind === "Binding");
	return reference ? bindingOf(plan.component, reference.binding).name : "value";
}

/**
 * The template ref `modelText` reads a control through: the control's own `ref`, or a signal the
 * component declares for it, `nameInput`.
 */
function controlRef(
	element: ElementNode,
	plan: SetupPlan,
	locals: RenderLocals,
	base: string,
): { name: string; attribute: boolean } {
	const own = element.attributes.find((attribute) => attribute.kind === "Ref");
	if (own?.kind === "Ref") {
		return { name: bindingOf(plan.component, own.binding).name, attribute: false };
	}
	const name = locals.declare(
		`${base}${element.tag === "textarea" ? "Textarea" : "Input"}`,
		`${plan.names.core("useSignal")}<${controlType(element)}>()`,
	);
	return { name, attribute: true };
}

/** A write of a `v-model`'s value: the model's setter, or the state's `.value`. */
function modelWrite(value: Expression, written: string, plan: SetupPlan): string {
	const reference = value.refs.find((each) => each.kind === "Binding");
	const model = reference && plan.composition.models.get(reference.binding);
	return model ? `${model.setter}(${written})` : `(${value.code} = ${written})`;
}

/** The value a checkbox or a radio stands for: its `value` attribute, as written. */
export function controlValue(element: ElementNode, context: JsxContext): string {
	for (const attribute of element.attributes) {
		if (attribute.kind === "Static" && attribute.name === "value" && attribute.value !== true) {
			return JSON.stringify(attribute.value);
		}
		if (attribute.kind === "Bound" && attribute.name === "value") {
			return expressionCode(attribute.value, context);
		}
	}
	// Without a `value`, a checkbox stands for "on", as the DOM's does.
	return JSON.stringify("on");
}

/**
 * The options of each select a `v-model` binds, with the model: an option is selected where the
 * model holds its value (`selected={size.value === "m"}`), so the server renders it selected too.
 */
export function modelOptions(root: RenderNode | FragmentNode): Map<ElementNode, ModelAttribute> {
	const found = new Map<ElementNode, ModelAttribute>();
	walk(root, {
		enter(node) {
			if (node.kind !== "Element" || node.tag !== "select") {
				return;
			}
			const model = node.attributes.find(
				(attribute): attribute is ModelAttribute => attribute.kind === "Model",
			);
			if (!model) {
				return;
			}
			walk(node, {
				enter(inner) {
					if (inner.kind === "Element" && inner.tag === "option") {
						found.set(inner, model);
					}
				},
			});
		},
	});
	return found;
}

/** The `selected` of an option a `v-model`'s select holds (see {@link modelOptions}). */
export function optionSelected(
	option: ElementNode,
	model: ModelAttribute,
	context: JsxContext,
	plan: SetupPlan,
	locals: RenderLocals,
): JsxAttribute {
	const read = locals.current(
		expressionCode(model.value, context),
		modelBindingName(model.value, plan),
	);
	const value = controlValue(option, context);
	const selected =
		model.control === "select-multiple" ? `${read}.includes(${value})` : `${read} === ${value}`;
	return js.jsxAttribute(
		"selected",
		js.jsxExpressionContainer(context.placeholders.expression(selected)),
	);
}

/** The authoring types of a ref a key may hold, and the Qwik signal each is. */
const REF_SIGNALS: ReadonlyArray<readonly [string, string]> = [
	["Ref", "Signal"],
	["ComputedRef", "ReadonlySignal"],
	["ModelRef", "ReadonlySignal"],
];

/**
 * An injection key's value type as Qwik's context holds it (ADR-0054): a ref the key holds is
 * Qwik's signal, which is provided itself.
 */
export function keyType(type: string, names: OutputNames): string {
	let written = type;
	for (const [name, signal] of REF_SIGNALS) {
		const reference = new RegExp(`(?<![\\w$.])${name}(?=\\s*<)`, "g");
		if (reference.test(written)) {
			written = written.replaceAll(reference, names.core(signal, { type: true }));
		}
	}
	return written;
}

/**
 * The `selected` of an option without a `value`, whose value is its text, as the DOM's is
 * (ASCII whitespace collapsed and stripped): compared with the model as written, or, where the
 * text holds expressions, as the option renders it. `undefined` for an option holding anything
 * else (a conditional), which then shows unselected.
 */
export function textOptionSelected(
	option: ElementNode,
	model: ModelAttribute,
	context: JsxContext,
	plan: SetupPlan,
	locals: RenderLocals,
): BoundAttribute | undefined {
	const read = locals.current(
		expressionCode(model.value, context),
		modelBindingName(model.value, plan),
	);
	const [prefix, suffix] =
		model.control === "select-multiple" ? [`${read}.includes(`, ")"] : [`${read} === `, ""];
	const at = option.span;
	const parts: Array<string | Expression> = [];
	for (const child of optionSource(option)) {
		if (child.kind === "Text") {
			parts.push(child.value);
		} else if (child.kind === "Interpolation") {
			parts.push(child.value);
		} else {
			return undefined;
		}
	}
	let compared: string;
	if (parts.every((part) => typeof part === "string")) {
		compared = JSON.stringify(optionText(parts.join("")));
	} else {
		// The text the option renders, read as the DOM reads an option's value.
		const template = parts
			.map((part) =>
				typeof part === "string"
					? part.replaceAll(/[`\\]|\$\{/g, (found) => `\\${found}`)
					: // A nullish value renders nothing, as in Vue's text. TypeScript rejects `?? ""` after
						// an expression it knows never is, or always is (./values.ts).
						textPart(part, context),
			)
			.join("");
		compared = `\`${template}\`.replace(/[\\t\\n\\f\\r ]+/g, " ").replace(/^ | $/g, "")`;
	}
	const code = `${prefix}${compared}${suffix}`;
	return {
		kind: "Bound",
		name: "selected",
		value: { code, refs: [], span: { start: at.start, end: at.start + code.length } },
		span: at,
	};
}

/** An interpolation as a template literal's part: its text, or none where it is nullish. */
function textPart(part: Expression, context: JsxContext): string {
	const code = expressionCode(part, context);
	const nullish = nullishness(part);
	switch (nullish) {
		case "never":
			return `\${${code}}`;
		case "sometimes":
			return `\${${nullishOperand(code)} ?? ""}`;
		case "always":
			// TypeScript reads `a ?? null` as always nullish, though `a` may not be: `join` renders a
			// nullish value as no text, with no `??` (TS2871).
			return isAlwaysNullish(part) ? "" : `\${[${code}].join("")}`;
		default:
			return unreachable(nullish);
	}
}

/** Code as the left operand of `??`: in parentheses unless it is a name or a member. */
function nullishOperand(code: string): string {
	return /^[\w$]+(?:(?:\?\.|\.)[\w$]+)*$/.test(code) ? code : `(${code})`;
}

/** An option's value from its text, as the DOM reads it: ASCII whitespace collapsed and stripped. */
function optionText(text: string): string {
	return text.replaceAll(/[\t\n\f\r ]+/g, " ").replaceAll(/^ | $/g, "");
}

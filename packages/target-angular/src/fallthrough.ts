// What falls through a component on Angular (ADR-0056, ADR-0118). Angular has no attribute
// spread, and a host that carries an attribute is not unwrapped (ADR-0010), so a component that
// takes what its consumer passes declares it as inputs, which the consumer binds on the host:
// `class` and `style`, merged into the element that takes them, and two records, `ufAttributes`
// (each attribute by its name) and `ufListeners` (each native listener by its event), which a
// directive, `[ufFallthrough]`, puts on that element: shared in the tree's `_unframework/` with the
// listeners' types (ADR-0121), or inline in the component's file where the emit shares nothing. A root
// component passes them on to its own root component. A ref on a component that exposes nothing
// holds its root element: the component declares it, `ufElement`, a query of its root element, or
// of its root component's own, and the parent's ref reads it.
import { angularDialect, candidateAttributes } from "@unframework.dev/codegen";
import { walk } from "@unframework.dev/ir";
import type {
	ApiEvent,
	ApiMember,
	ComponentApi,
	ComponentNode,
	DynamicNode,
	ElementNode,
	FragmentNode,
	UfComponent,
	UfModule,
} from "@unframework.dev/ir";

import { ELEMENT_INTERFACES } from "./elements.ts";
import { outputName } from "./outputs.ts";

/** The input that takes the consumer's attributes, each by its name. */
export const ATTRIBUTES_INPUT = "ufAttributes";
/** The input that takes the consumer's native listeners, each by its event's name. */
export const LISTENERS_INPUT = "ufListeners";
/**
 * The input that takes, by name, the box of each held prop a component further up a chain passes
 * on (ADR-0130): present or absent, so "not bound" crosses a component that can't leave a binding
 * out.
 */
export const PASSED_INPUT = "ufPassed";
/** The member that holds the element a ref on the component holds, where it exposes nothing. */
export const ELEMENT_MEMBER = "ufElement";
/** The template ref the root carries for {@link ELEMENT_MEMBER}'s query. */
export const ELEMENT_REF = "ufElement";
/** The attribute of the directive that puts the records on their element. */
export const FALLTHROUGH_ATTRIBUTE = "ufFallthrough";

/**
 * The names a component that takes fallthrough declares beside its own (ADR-0056, ADR-0118):
 * a prop, an event or an exposed function of one of them is UF2003, and a setup binding of one
 * is renamed.
 */
export const FALLTHROUGH_MEMBERS: ReadonlyArray<string> = [
	"class",
	"style",
	ATTRIBUTES_INPUT,
	LISTENERS_INPUT,
	ELEMENT_MEMBER,
	PASSED_INPUT,
];

/**
 * The component's root (an element, or a fragment of one element, one component or one
 * `<component is>` over tags, ADR-0119), which what a consumer passes falls through to
 * (ADR-0054, ADR-0118), or none. A `<component is>` takes only `class` and `style`, in each
 * `@case`.
 */
export function fallthroughRoot(
	render: ElementNode | FragmentNode,
): ElementNode | ComponentNode | DynamicNode | undefined {
	if (render.kind === "Element") {
		return render;
	}
	const [only] = render.children;
	if (render.children.length !== 1) {
		return undefined;
	}
	if (only?.kind === "Element" || only?.kind === "Component") {
		return only;
	}
	return only?.kind === "Dynamic" && only.candidates.every((each) => each.kind === "Tag")
		? only
		: undefined;
}

/**
 * What a component passes on to its root component's own props, models and events (ADR-0130),
 * which it declares as its own inputs, models and outputs, typed as the root component's class
 * types them, and binds on the root component. Angular has no input spread.
 */
export interface PassedOn {
	/** The root component's class, whose members type them: `ReturnType<Base["tone"]>`. */
	className: string;
	props: ReadonlyArray<ApiMember>;
	models: ReadonlyArray<ApiMember>;
	events: ReadonlyArray<ApiEvent>;
	/**
	 * The props the root component sets itself: an input can't tell a consumer's `undefined` from
	 * no binding, so each holds the consumer's value in a box, `{ value }`, absent until it binds
	 * one, and the root takes the own value while it is absent.
	 */
	boxed: ReadonlySet<string>;
	/** The events the root component listens to itself, whose listener emits the output after. */
	chained: ReadonlySet<string>;
	/**
	 * The props held (`ApiMember.held`): those `boxed`, and those the root component holds, which
	 * the component boxes too, and passes on in the root component's `ufPassed` record rather than
	 * binding them, so their absence crosses it. A held prop reads its own box, else the record's.
	 */
	held: ReadonlySet<string>;
	/** The props the root component holds, whose input reads a box (`ReturnType` is the box). */
	rootHeld: ReadonlySet<string>;
}

/**
 * What a component passes on to its root component (ADR-0130), but the names in `clashing`,
 * which another name of its API takes on Angular (UF2003). None where it passes nothing on.
 */
export function passedOn(
	component: UfComponent,
	module: UfModule,
	clashing: ReadonlySet<string>,
): PassedOn | undefined {
	const { forwards } = component;
	const root = forwards && fallthroughRoot(component.render);
	if (!forwards || root?.kind !== "Component") {
		return undefined;
	}
	const kept = <T extends { name: string }>(members: ReadonlyArray<T>) =>
		members.filter(({ name }) => !clashing.has(name));
	const props = kept(forwards.props);
	const events = kept(forwards.events);
	const rootHeld = heldBy(module, root.component);
	return {
		className: root.component,
		held: new Set(props.flatMap(({ name, held }) => (held ? [name] : []))),
		rootHeld: new Set(props.flatMap(({ name }) => (rootHeld.has(name) ? [name] : []))),
		props,
		models: kept(forwards.models),
		events,
		boxed: new Set(
			root.attributes.flatMap((attribute) =>
				attribute.kind === "Prop" && props.some(({ name }) => name === attribute.name)
					? [attribute.name]
					: [],
			),
		),
		chained: new Set(
			root.attributes.flatMap((attribute) =>
				attribute.kind === "Listener" && events.some(({ name }) => name === attribute.event)
					? [attribute.event]
					: [],
			),
		),
	};
}

/**
 * The props a child holds (`ApiMember.held`, ADR-0130), by the local name the template renders it
 * by: from its import's API, or from the module's own component.
 */
function heldBy(module: UfModule, local: string): Set<string> {
	const held = (members: ReadonlyArray<ApiMember> | undefined) =>
		new Set((members ?? []).flatMap(({ name, held: each }) => (each ? [name] : [])));
	for (const entry of module.imports ?? []) {
		const imported = entry.names.find((name) => name.kind === "Component" && name.local === local);
		if (imported) {
			const api = entry.api.components.find((each) =>
				imported.imported === "default"
					? each.export === "default"
					: each.export === "named" && each.name === imported.imported,
			);
			return held(api?.props);
		}
	}
	return held(module.components.find((each) => each.name === local)?.forwards?.props);
}

/** The members a component declares for what it passes on to its root component (ADR-0130). */
export function forwardedMembers(component: UfComponent): Array<string> {
	const { forwards } = component;
	return forwards
		? [
				...forwards.props.map(({ name }) => name),
				...forwards.models.map(({ name }) => name),
				...forwards.events.map(({ name }) => outputName(name)),
			]
		: [];
}

/** The attributes a host clears where an input takes them: on a host, each affects the page. */
const CLEARED_ATTRIBUTES: ReadonlyArray<string> = ["id", "title"];

/**
 * The attributes the host clears since the component has a public input of that name (ADR-0155): a
 * prop, a model by its own name, or either passed on to its root component. Angular sets the input
 * a consumer's plain attribute names, and keeps the attribute on the host too. One that no input
 * takes stays there, where clearing it would lose it.
 */
export function clearedAttributes(
	component: UfComponent,
	passed: PassedOn | undefined,
): Array<string> {
	const inputs = new Set([
		...component.props.map(({ name }) => name),
		...component.setup.flatMap((item) => (item.kind === "Model" ? [item.name] : [])),
		...(passed ? [...passed.props, ...passed.models].map(({ name }) => name) : []),
	]);
	return CLEARED_ATTRIBUTES.filter((name) => inputs.has(name));
}

/** How a component takes what its consumer passes it. */
export interface FallthroughPlan {
	/**
	 * The node that takes it: the root element or component, or, with `inheritAttrs: false`, the
	 * element that spreads the props' rest.
	 */
	target: ElementNode | ComponentNode | DynamicNode;
	/** Whether {@link target} is the rest's element. */
	rest: boolean;
	/**
	 * Whether the component declares the records' inputs: not where its root component takes no
	 * attribute of its own, which would then have no input to bind them to.
	 */
	passes: boolean;
	/** The event map its listeners are typed by: the SVG one for an `<svg>`. */
	events: "HTMLElementEventMap" | "SVGElementEventMap";
	/**
	 * The root that takes the consumer's `class` and `style` apart from the records, where the
	 * props' rest is spread on a component, {@link target} (ADR-0136). Absent otherwise.
	 */
	root?: ElementNode | ComponentNode;
}

/** What a parent reads of a child, its own module's or another's. */
export interface ChildApi {
	/** Whether it exposes functions, so a ref on it holds them and no element. */
	exposes: boolean;
	/** The tag of the element a ref on it holds, where it exposes nothing. */
	refTag?: string;
	/** The tag of the element what a consumer passes lands on. */
	fallthroughTag?: string;
	/**
	 * The attribute that puts the element what a consumer passes would land on in a literal region
	 * (`title="a {{ b }}"`, ADR-0037): Angular binds nothing there, so the child takes nothing,
	 * and a parent reports what it passes (UF1002, ADR-0122). Absent otherwise.
	 */
	literal?: string;
}

/**
 * The API of the component a template renders by its local name: from its import, or from the
 * module's own component, read as the analyser reads it (`fillRootComponents`).
 */
export function childApi(
	module: UfModule,
	local: string,
	seen: ReadonlySet<string> = new Set(),
): ChildApi | undefined {
	for (const entry of module.imports ?? []) {
		const imported = entry.names.find((name) => name.kind === "Component" && name.local === local);
		if (!imported) {
			continue;
		}
		const api = entry.api.components.find((each: ComponentApi) =>
			imported.imported === "default"
				? each.export === "default"
				: each.export === "named" && each.name === imported.imported,
		);
		if (!api) {
			return undefined;
		}
		// A `<component is>` root's first tag stands for them all: every tag takes what falls
		// through, and a ref holds whichever renders (ADR-0122).
		const refTag = api.refTag ?? api.refTags?.[0];
		const takes = api.fallthroughTag ?? (api.inheritAttrs ? api.rootTags?.[0] : undefined);
		// The element's own static attributes are in its API: one holding `{{` puts it in a literal
		// region (`literalRegion`), where `class` and `style` are bound apart.
		const literal =
			takes === undefined
				? undefined
				: api.fallthroughOwn?.attributes.find(
						({ name, value }) =>
							name !== "class" &&
							name !== "style" &&
							typeof value === "string" &&
							value.includes("{{"),
					)?.name;
		const fallthroughTag = literal === undefined ? takes : undefined;
		return {
			exposes: api.exposes.length > 0,
			...(refTag === undefined ? {} : { refTag }),
			...(fallthroughTag === undefined ? {} : { fallthroughTag }),
			...(literal === undefined ? {} : { literal }),
		};
	}
	const own = module.components.find((each) => each.name === local);
	if (!own || seen.has(local)) {
		return undefined;
	}
	const next = new Set([...seen, local]);
	const exposes = (own.exposes?.functions.length ?? 0) > 0;
	const root = fallthroughRoot(own.render);
	const rootChild = root?.kind === "Component" ? childApi(module, root.component, next) : undefined;
	const rootTag =
		root?.kind === "Element"
			? root.tag
			: root?.kind === "Dynamic" && root.candidates[0]?.kind === "Tag"
				? root.candidates[0].tag
				: undefined;
	// The component the props' rest is spread on places it, and holds the element a ref holds
	// (ADR-0136).
	const restOn = own.inheritAttrs === false ? restComponent(own.render) : undefined;
	const restChild = restOn && childApi(module, restOn.component, next);
	const refTag = exposes
		? undefined
		: restOn
			? restChild && !restChild.exposes
				? restChild.refTag
				: undefined
			: (rootTag ?? (rootChild && !rootChild.exposes ? rootChild.refTag : undefined));
	const rest = own.inheritAttrs === false ? restElement(own.render)?.element : undefined;
	const takes =
		own.inheritAttrs === false
			? (rest?.tag ?? restChild?.fallthroughTag)
			: (rootTag ?? rootChild?.fallthroughTag);
	const literal =
		takes === undefined
			? rootChild?.literal
			: literalAttribute(
					rest
						? [rest]
						: root?.kind === "Dynamic"
							? tagElements(root)
							: root?.kind === "Element"
								? [root]
								: [],
				);
	const fallthroughTag = literal === undefined ? takes : undefined;
	return {
		exposes,
		...(refTag === undefined ? {} : { refTag }),
		...(fallthroughTag === undefined ? {} : { fallthroughTag }),
		...(literal === undefined ? {} : { literal }),
	};
}

/** Each tag of a `<component is>` over tags as the element its `@case` writes. */
export function tagElements(root: DynamicNode): Array<ElementNode> {
	return root.candidates.flatMap((candidate) =>
		candidate.kind === "Tag"
			? [
					{
						kind: "Element" as const,
						tag: candidate.tag,
						attributes: candidateAttributes(root, candidate.tag),
						children: root.children,
						span: root.span,
					},
				]
			: [],
	);
}

/** The static attribute holding `{{` that puts one of `elements` in a literal region (ADR-0037). */
export function literalAttribute(elements: ReadonlyArray<ElementNode>): string | undefined {
	for (const element of elements) {
		if (angularDialect.literalRegion?.(element) === undefined) {
			continue;
		}
		const found = element.attributes.find(
			(attribute) =>
				attribute.kind === "Static" && attribute.value !== true && attribute.value.includes("{{"),
		);
		if (found?.kind === "Static") {
			return found.name;
		}
	}
	return undefined;
}

/**
 * How the component takes what its consumer passes (ADR-0056, ADR-0118), or `undefined` where it
 * takes nothing: its root, one element or one component, unless it sets `inheritAttrs: false`,
 * when the element that spreads the props' rest takes it, if one does. An element Angular binds
 * nothing on (`{{` in an attribute, ADR-0037) takes nothing.
 */
export function planFallthrough(
	component: UfComponent,
	module: UfModule,
): FallthroughPlan | undefined {
	if (component.inheritAttrs === false) {
		const found = restElement(component.render);
		// On a component, which takes the records through its inputs, and the root the `class`
		// and the `style` (ADR-0136).
		const restOn = found ? undefined : restComponent(component.render);
		const root = fallthroughRoot(component.render);
		if (restOn && root && root.kind !== "Dynamic") {
			const tag = childApi(module, restOn.component, new Set([component.name]))?.fallthroughTag;
			return {
				target: restOn,
				rest: true,
				passes: tag !== undefined,
				events: eventsOf(tag),
				root,
			};
		}
		if (!found || angularDialect.literalRegion?.(found.element) !== undefined) {
			return undefined;
		}
		return {
			target: found.element,
			rest: true,
			passes: true,
			events: found.svg ? "SVGElementEventMap" : "HTMLElementEventMap",
		};
	}
	const root = fallthroughRoot(component.render);
	if (!root) {
		return undefined;
	}
	if (root.kind === "Element") {
		if (angularDialect.literalRegion?.(root) !== undefined) {
			return undefined;
		}
		return { target: root, rest: false, passes: true, events: eventsOf(root.tag) };
	}
	if (root.kind === "Dynamic") {
		// Each `@case` is an element of its own tag, which takes the consumer's `class` and `style`
		// (ADR-0119), and binds the directive that puts the rest on it (ADR-0122).
		const bindable = root.candidates.every(
			(candidate) =>
				candidate.kind === "Tag" &&
				angularDialect.literalRegion?.({
					kind: "Element",
					tag: candidate.tag,
					attributes: candidateAttributes(root, candidate.tag),
					children: root.children,
					span: root.span,
				}) === undefined,
		);
		if (!bindable) {
			return undefined;
		}
		return { target: root, rest: false, passes: true, events: "HTMLElementEventMap" };
	}
	const child = childApi(module, root.component);
	const tag = child?.fallthroughTag;
	return {
		target: root,
		rest: false,
		passes: tag !== undefined,
		events: eventsOf(tag),
	};
}

/** The event map of the element a tag names. */
function eventsOf(tag: string | undefined): FallthroughPlan["events"] {
	return tag === "svg" ? "SVGElementEventMap" : "HTMLElementEventMap";
}

/** The element a ref on the component holds, which it declares as {@link ELEMENT_MEMBER}. */
export interface RootElementPlan {
	/**
	 * Its root, which carries the template ref the query reads, or the component its props' rest
	 * is spread on (ADR-0136).
	 */
	root: ElementNode | ComponentNode | DynamicNode;
	/**
	 * The DOM interface of a root element (`HTMLButtonElement`), or of each tag of a `<component
	 * is>` root, whose element of each `@case` carries the template ref (ADR-0122).
	 */
	type?: string;
}

/**
 * The element a ref on the component holds (ADR-0118), where it exposes nothing: its root
 * element, or its root component's own, which that component declares, or the own of the
 * component its props' rest is spread on (ADR-0136). `undefined` where a ref holds no element.
 */
export function planRootElement(
	component: UfComponent,
	module: UfModule,
): RootElementPlan | undefined {
	if (component.exposes?.functions.length) {
		return undefined;
	}
	// The component the props' rest is spread on holds it (ADR-0136).
	const restOn = component.inheritAttrs === false ? restComponent(component.render) : undefined;
	if (restOn) {
		const child = childApi(module, restOn.component, new Set([component.name]));
		return child && !child.exposes && child.refTag !== undefined ? { root: restOn } : undefined;
	}
	const root = fallthroughRoot(component.render);
	if (!root) {
		return undefined;
	}
	// Whichever tag renders, in its `@case` (ADR-0122).
	if (root.kind === "Dynamic") {
		const types = root.candidates.map((candidate) =>
			candidate.kind === "Tag" ? ELEMENT_INTERFACES.get(candidate.tag) : undefined,
		);
		if (types.some((type) => type === undefined)) {
			return undefined;
		}
		return { root, type: [...new Set(types)].join(" | ") };
	}
	if (root.kind === "Element") {
		const type = ELEMENT_INTERFACES.get(root.tag);
		if (type === undefined || angularDialect.literalRegion?.(root) !== undefined) {
			return undefined;
		}
		return { root, type };
	}
	const child = childApi(module, root.component, new Set([component.name]));
	return child && !child.exposes && child.refTag !== undefined ? { root } : undefined;
}

/** The component that spreads the props' rest, where no element does (ADR-0136). */
export function restComponent(render: UfComponent["render"]): ComponentNode | undefined {
	let found: ComponentNode | undefined;
	walk(render, {
		enter(node) {
			if (found || node.kind !== "Component") {
				return;
			}
			if (node.attributes.some((attribute) => attribute.kind === "Rest")) {
				found = node;
			}
		},
	});
	return found;
}

/** The element that spreads the props' rest, which the analyser allows on one element. */
function restElement(
	render: UfComponent["render"],
): { element: ElementNode; svg: boolean } | undefined {
	let found: { element: ElementNode; svg: boolean } | undefined;
	const svg: Array<boolean> = [];
	walk(render, {
		enter(node) {
			if (found || node.kind !== "Element") {
				return;
			}
			svg.push(node.tag === "svg" || svg.at(-1) === true);
			if (node.attributes.some((attribute) => attribute.kind === "Rest")) {
				found = { element: node, svg: svg.at(-1)! };
			}
		},
		leave(node) {
			if (node.kind === "Element") {
				svg.pop();
			}
		},
	});
	return found;
}

/**
 * The directive that puts what a consumer passes on the element that takes it (ADR-0118), and
 * the type of the listeners' record. Angular has no attribute spread, so it emulates Vue's
 * `$attrs`: as the record changes it sets each attribute through `Renderer2`, removes one that
 * is `null` or `undefined` as `[attr.name]` does, and so overrides the element's own attribute
 * of the name, the consumer's winning, on the server and in the browser. It writes only as the
 * record changes, so an attribute the element binds itself binds the consumer's value where the
 * record has its name (`consumerFirst` in ./template.ts), or Angular would write the element's
 * own over it each time that binding changes. In the browser it listens to each event with
 * `Renderer2.listen`, again on a new handler, and stops with the element. Its inputs are set
 * after the element's own listeners are added, so those run first.
 */
export function fallthroughDirectiveCode(
	names: { listeners: string; directive?: string },
	events: FallthroughPlan["events"],
	core: (name: string, type?: boolean) => string,
	common: (name: string) => string,
): string {
	const { directive: className, listeners } = names;
	const type = listenersTypeCode(listeners, events);
	if (className === undefined) {
		return type;
	}
	return `${type}\n${fallthroughClassCode(className, listeners, core, common)}`;
}

/**
 * The directive's class (see {@link fallthroughDirectiveCode}), whose records' listeners are of
 * the type `listeners` names: one type, inline, or the union of both event maps' types, where the
 * directive is shared in `_unframework/` (ADR-0121) and so takes either.
 */
export function fallthroughClassCode(
	className: string,
	listeners: string,
	core: (name: string, type?: boolean) => string,
	common: (name: string) => string,
): string {
	return [
		"/**",
		" * Puts what a consumer passes the component, and the component does not declare, on the element",
		" * that takes it (ADR-0118): the attributes, the consumer's winning over the element's own, and",
		" * the native listeners, which run after the element's own.",
		" */",
		`@${core("Directive")}({ selector: "[${FALLTHROUGH_ATTRIBUTE}]" })`,
		`export class ${className} implements ${core("OnChanges", true)}, ${core("OnDestroy", true)} {`,
		`  readonly ${FALLTHROUGH_ATTRIBUTE} = ${core("input")}.required<{`,
		"    attributes: Record<string, unknown> | undefined;",
		`    listeners: ${listeners} | undefined;`,
		"  }>();",
		`  private readonly element = ${core("inject")}<${core("ElementRef")}<Element>>(${core("ElementRef")});`,
		`  private readonly renderer = ${core("inject")}(${core("Renderer2")});`,
		`  private readonly browser = ${common("isPlatformBrowser")}(${core("inject")}(${core("PLATFORM_ID")}));`,
		"  private readonly listening = new Map<string, { handler: unknown; stop: () => void }>();",
		"  private written: Record<string, unknown> = {};",
		"",
		"  ngOnChanges(): void {",
		"    const element = this.element.nativeElement;",
		`    const { attributes = {}, listeners = {} } = this.${FALLTHROUGH_ATTRIBUTE}();`,
		"    for (const name of Object.keys(this.written)) {",
		"      if (!(name in attributes)) this.renderer.removeAttribute(element, name);",
		"    }",
		"    for (const [name, value] of Object.entries(attributes)) {",
		"      if (value === null || value === undefined) this.renderer.removeAttribute(element, name);",
		"      else this.renderer.setAttribute(element, name, String(value));",
		"    }",
		"    this.written = attributes;",
		"    if (!this.browser) return;",
		"    const handlers = new Map(Object.entries(listeners));",
		"    for (const [event, { handler, stop }] of this.listening) {",
		"      if (handlers.get(event) === handler) continue;",
		"      stop();",
		"      this.listening.delete(event);",
		"    }",
		"    for (const [event, handler] of handlers) {",
		"      if (handler === undefined || this.listening.has(event)) continue;",
		"      this.listening.set(event, { handler, stop: this.renderer.listen(element, event, handler) });",
		"    }",
		"  }",
		"",
		"  ngOnDestroy(): void {",
		"    for (const { stop } of this.listening.values()) stop();",
		"  }",
		"}",
		"",
	].join("\n");
}

/**
 * The type of the listeners' record: a handler of each event, typed by its event. `exported`
 * exports it, from the module where it is shared (ADR-0121).
 */
export function listenersTypeCode(
	name: string,
	events: FallthroughPlan["events"],
	exported = false,
): string {
	return [
		events === "SVGElementEventMap"
			? "/** A native listener of each event a consumer passes an SVG element, by name (ADR-0118). */"
			: "/** A native listener of each event a consumer passes, by the event's name (ADR-0118). */",
		`${exported ? "export " : ""}type ${name} = { [K in keyof ${events}]?: (event: ${events}[K]) => void };`,
		"",
	].join("\n");
}

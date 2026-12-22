// The JSX printer (plan §5.8): IR render trees as JSX ASTs, for React, Solid and Qwik. The
// defaults print React-style JSX (ternary chains with `null`, `.map` with keys, `{expr}`,
// `name={expr}`, `onClick={handler}`, `ref={input}`); a dialect overrides what its framework
// writes differently. Expressions and handlers enter the AST as placeholders that
// `printComponentModule` (or `Placeholders.print`) splices with their source text, so
// literals, spacing and comments stay as the author wrote them.
import type * as AST from "@oxc-project/types";
import type {
	Binding,
	BindingId,
	BoundAttribute,
	ClassAttribute,
	Attribute,
	ComponentAttribute,
	ComponentNode,
	DynamicNode,
	ElementNode,
	EventAttribute,
	Expression,
	ForNode,
	FragmentNode,
	Handler,
	IfNode,
	ListenerAttribute,
	ModelAttribute,
	ModelBindingAttribute,
	PropAttribute,
	RawHtmlAttribute,
	DirectiveAttribute,
	RefAttribute,
	RestAttribute,
	RenderNode,
	SlotFill,
	SlotOutletNode,
	SpreadAttribute,
	SpreadKey,
	StaticAttribute,
	StyleAttribute,
	TeleportNode,
	TransitionNode,
	UfComponent,
	UfModule,
} from "@unframework.dev/ir";

import { handlerText } from "./functions.ts";
import * as js from "./js/builders.ts";
import { Placeholders } from "./js/placeholders.ts";
import { referencedBindings } from "./references.ts";
import { bindingOf, rewriteExpression } from "./rewrite.ts";
import type { ParenthesesSlot, RewriteRules, RewriteSite } from "./rewrite.ts";
import { scopeAttribute, slottedAttributes } from "./scope.ts";

/**
 * How a JSX target writes what its framework writes differently from the defaults. Each hook
 * gets the context, so it can print nested nodes and expressions with the same machinery
 * ({@link jsxNode}, {@link jsxChildren}, {@link jsxExpression}).
 */
export interface JsxDialect {
	/**
	 * The attribute name the framework expects (React: `class` → `className`), which may depend
	 * on the element's other attributes (an input's `type`).
	 */
	attributeName?(name: string, element: ElementNode): string;
	/**
	 * The value to write for an attribute given without one in the source
	 * (`<input disabled />`). `true` writes it bare; a string writes that value.
	 */
	presentAttributeValue?(name: string, element: ElementNode): true | string;
	/**
	 * The code an expression prints as, for `site` (`render`, or `key` for a list's key). By
	 * default its source text, with each reference spelled by the context's rewrite rules.
	 */
	expression?(expression: Expression, context: JsxContext, site: RewriteSite): string;
	/** A conditional: by default a ternary chain ending in `null` ({@link ternaryChain}). */
	conditional?(node: IfNode, context: JsxContext): AST.Expression;
	/** A list: by default `source.map((item, index) => <el key={…}>…</el>)` ({@link mapCall}). */
	list?(node: ForNode, context: JsxContext): AST.Expression;
	/** A static attribute: by default {@link staticJsxAttribute}. */
	staticAttribute?(
		attribute: StaticAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/** A bound attribute: by default `name={expr}`. */
	boundAttribute?(
		attribute: BoundAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/** A `class` built from parts: by default `class={["a", tone, { on: active }]}`. */
	classAttribute?(
		attribute: ClassAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/** A `style`: by default `style={{ color: "red", marginTop: gap }}` (camelCase keys). */
	styleAttribute?(
		attribute: StyleAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * A spread with known keys: by default one attribute per declared key, `title={attrs.title}`,
	 * with a `class` key merged into the element's `class`.
	 */
	spreadAttribute?(
		attribute: SpreadAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * A listener: by default `onClick={handler}` (see {@link eventJsxAttribute}). The event's name
	 * is the framework's (React's `onKeyDown`, Qwik's `onKeyDown$`), so a target writes its own.
	 */
	eventAttribute?(
		attribute: EventAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * `innerHTML={markup}` (ADR-0097): the element's content is the markup, parsed, not escaped.
	 * By default `innerHTML={markup}`, Solid's spelling: React writes
	 * `dangerouslySetInnerHTML={{ __html: markup }}`, and Qwik `dangerouslySetInnerHTML={markup}`.
	 */
	rawHtmlAttribute?(
		attribute: RawHtmlAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * A directive (ADR-0099): its hooks run in the browser once the element is in the DOM, after a
	 * render that changes the value, and once it leaves. Each JSX target composes it with the
	 * element's ref its own way (Solid's `ref={vFocusTrap(() => open())}`, React's helper's ref
	 * callback, Qwik's signal ref).
	 */
	directiveAttribute?(
		attribute: DirectiveAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/** A template ref: by default `ref={input}`, the binding by its name. */
	refAttribute?(
		attribute: RefAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * The tag a component element is written with (ADR-0053): by default its local name. A
	 * component's `class`, `style` and `ref` go through the element hooks above, with an element
	 * of this tag and no attributes.
	 */
	componentTag?(node: ComponentNode, context: JsxContext): string;
	/** A prop passed to a component: by default `label="Name"` or `tone={tone}`. */
	propAttribute?(
		attribute: PropAttribute,
		node: ComponentNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * A listener of a child's event: by default `onClear={handler}`, React's and Solid's spelling
	 * (Qwik's is `onClear$`), the handler taking the event's payload.
	 */
	componentEvent?(
		attribute: ListenerAttribute,
		node: ComponentNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * What a component element passes through to the child's fallthrough element (ADR-0118): its
	 * attributes the child does not declare and its native listeners, in source order. By default
	 * each is printed as the element hooks print it on the component's tag. A target that passes
	 * them as one value (Angular's record) prints them all at once.
	 */
	fallthroughAttributes?(
		attributes: ReadonlyArray<StaticAttribute | BoundAttribute | EventAttribute>,
		node: ComponentNode,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * `{...rest}` on an element (ADR-0118), or on a component, whose tag `element` carries
	 * (ADR-0136): what the component's consumer passes it that it does not declare. No default:
	 * each target names and spreads its rest its own way.
	 */
	restAttribute?(
		attribute: RestAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * A fill of a child's slot as a prop (ADR-0054): by default `title={<h2 />}`, a scoped one
	 * `item={({ item }) => …}`, and a forwarded one `title={…}` with {@link slotValue}'s value.
	 * The default slot's fill without a parameter is the children instead, unless
	 * {@link defaultFillAsProp} says otherwise.
	 */
	fillAttribute?(
		fill: SlotFill,
		node: ComponentNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * One of the component's own slots as a value, which a forwarded fill passes on (React's
	 * `title`, Solid's `props.title`, Qwik's `title$`). No default: each target names its slots.
	 */
	slotValue?(slot: string, context: JsxContext): AST.Expression;
	/**
	 * Whether a component takes `fill`, the default slot's without a parameter, through
	 * {@link fillAttribute}, not as its children: Qwik's, where the child renders that slot as a
	 * render prop (ADR-0128). By default, never.
	 */
	defaultFillAsProp?(fill: SlotFill, node: ComponentNode, context: JsxContext): boolean;
	/**
	 * The children of a default fill that may render nothing at run time, given to a child that
	 * tests whether its default slot is filled (ADR-0144), written so that the child reads them
	 * as filled, since the consumer wrote a fill: React's `<>{…}</>`, which is never nullish, and
	 * Solid's `{[…]}`, which `children()` keeps an array. By default, as they are.
	 */
	filledChildren?(children: Array<AST.JSXChild>, context: JsxContext): Array<AST.JSXChild>;
	/**
	 * Whether a child reads its fill as what the fill renders, so a fill that is one child other
	 * than an element or text goes through {@link filledChildren} too: Solid's and Solid 2's
	 * `children()`, where a component element is what the component returns and the server's `For`
	 * renders an empty list as `undefined`. By default, a child reads the elements it was given,
	 * as React does, so only a conditional, an expression or a named slot's outlet may be nothing.
	 */
	fillsResolve?: boolean;
	/**
	 * Whether the framework writes an element's bound attributes in their printed order, as Solid,
	 * Solid 2 and Qwik may: a slider's `v-model` then prints after its bound `min`, `max` and `step`,
	 * since the browser fits a value to the bounds it has when the value is set (ADR-0170). By
	 * default, a `v-model` prints where the source has it.
	 */
	writesInOrder?: boolean;
	/**
	 * Where the component renders one of its slots, with its props and fallback (ADR-0054). No
	 * default: each target renders a slot its own way ({@link jsxSlotProps} and {@link jsxBranch}
	 * give the parts).
	 */
	slotOutlet?(node: SlotOutletNode, context: JsxContext): AST.Expression;
	/**
	 * A form control's `v-model` (ADR-0054): the control's value or checked state, and the
	 * listener that writes it back. No default: each target writes its state and its setter its
	 * own way.
	 */
	modelAttribute?(
		attribute: ModelAttribute,
		element: ElementNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * A component's `v-model:<name>` (ADR-0054): the model's value and its change callback. No
	 * default: each target names the callback and writes the value its own way.
	 */
	modelBinding?(
		attribute: ModelBindingAttribute,
		node: ComponentNode,
		context: JsxContext,
	): Array<AST.JSXAttributeItem>;
	/**
	 * `<component is>` (ADR-0054). No default: React and Qwik render a `const` the component
	 * declares, Solid its `<Dynamic>`. {@link jsxDynamic} prints the element under the name each
	 * gives it.
	 */
	dynamic?(node: DynamicNode, context: JsxContext): AST.Expression;
	/**
	 * `<Teleport to>` (ADR-0098): its one element, mounted into `to` once the component has
	 * mounted. No default: React portals it, Solid and Qwik move it with inline helpers.
	 * {@link jsxElement} prints the element.
	 */
	teleport?(node: TeleportNode, context: JsxContext): AST.Expression;
	/**
	 * `<Transition name appear>` (ADR-0100): its child, one element or one conditional of
	 * elements, with Vue's classes as it enters or leaves. No default: React, Solid and Qwik run
	 * them with inline helpers.
	 */
	transition?(node: TransitionNode, context: JsxContext): AST.Expression;
	/**
	 * What an element, a component's tag or a `<component is>` carries after its scope attributes:
	 * the JSX targets spread, on the component's root nodes (`scopeRoots`), the scope attributes
	 * the styled parents that render it pass (the child-root rule, ADR-0063). The node is the
	 * element, or the tag in an element's shape, with the node's span.
	 */
	scopeRootAttributes?(element: ElementNode, context: JsxContext): Array<AST.JSXAttributeItem>;
}

/** What a JSX printer prints one component with. */
export interface JsxContext {
	readonly component: UfComponent;
	readonly dialect: JsxDialect;
	/** How references are spelled: as written when absent. */
	readonly rules: RewriteRules | undefined;
	/** Where expressions go until the module is printed. */
	readonly placeholders: Placeholders;
	/**
	 * The bindings the printed code references, handlers included: a list's index parameter
	 * outside it is left out (an unused parameter fails L5).
	 */
	readonly referenced: ReadonlySet<BindingId>;
	/** The module, whose imports give a child's scoped styles (ADR-0063). */
	readonly module?: UfModule | undefined;
	/**
	 * The `-s` attributes of the children whose slot the nodes being printed fill: set while a
	 * fill's content prints, for each child whose sheets use `:slotted()` (ADR-0063).
	 */
	readonly slotted?: ReadonlyArray<string> | undefined;
}

/** The options of {@link jsxContext}. */
export interface JsxContextOptions {
	component: UfComponent;
	/**
	 * The component's module: without it, the content filled into a styled child carries no
	 * `-s` attribute (ADR-0063).
	 */
	module?: UfModule;
	dialect?: JsxDialect;
	rules?: RewriteRules;
	placeholders?: Placeholders;
	/** Whether lists' keys count as printed references: `false` for a target without keys. */
	includeKeys?: boolean;
	/**
	 * Whether handlers and the setup's client code count as printed references: `false` for a
	 * target that prints none (see `referencedBindings`). Default `true`.
	 */
	includeClient?: boolean;
}

/** The context to print a component's JSX with. */
export function jsxContext(options: JsxContextOptions): JsxContext {
	return {
		component: options.component,
		module: options.module,
		dialect: options.dialect ?? {},
		rules: options.rules,
		placeholders: options.placeholders ?? new Placeholders(),
		referenced: referencedBindings(options.component, {
			...(options.includeKeys === undefined ? {} : { includeKeys: options.includeKeys }),
			...(options.includeClient === undefined ? {} : { includeClient: options.includeClient }),
		}),
	};
}

/** The binding a component declares under `id`. */
export function jsxBinding(id: BindingId, context: JsxContext): Binding {
	return bindingOf(context.component, id);
}

/**
 * The code an expression prints as, for `site` (`render` by default): the dialect's, or its
 * source with references rewritten.
 */
export function expressionCode(
	expression: Expression,
	context: JsxContext,
	site: RewriteSite = "render",
): string {
	if (context.dialect.expression) {
		return context.dialect.expression(expression, context, site);
	}
	return context.rules
		? rewriteExpression(expression, context.component, context.rules, site)
		: expression.code;
}

/**
 * An expression in the AST: a placeholder for its code, parenthesised when `slot` needs it
 * (`argument`, the default, takes any expression). Each call makes a new placeholder, to be
 * printed once.
 */
export function jsxExpression(
	expression: Expression,
	context: JsxContext,
	slot: ParenthesesSlot = "argument",
	site: RewriteSite = "render",
): AST.Expression {
	return context.placeholders.expression(expressionCode(expression, context, site), slot);
}

/**
 * A node in expression position: the root (`return <div>…</div>`), a conditional's branch or
 * a list's body. Text is a string literal there, and an interpolation its expression.
 */
export function jsxNode(node: RenderNode | FragmentNode, context: JsxContext): AST.Expression {
	const { dialect } = context;
	switch (node.kind) {
		case "Element":
			return jsxElement(node, context);
		case "Fragment":
			return js.jsxFragment(jsxChildren(node.children, context));
		case "Text":
			return js.stringLiteral(node.value);
		case "Interpolation":
			return jsxExpression(node.value, context);
		case "If":
			return dialect.conditional ? dialect.conditional(node, context) : ternaryChain(node, context);
		case "For":
			return dialect.list ? dialect.list(node, context) : mapCall(node, context);
		case "Component":
			return jsxComponent(node, context);
		case "SlotOutlet":
			return hook(context, "slotOutlet")(node, context);
		case "Dynamic":
			return hook(context, "dynamic")(node, context);
		case "Teleport":
			return hook(context, "teleport")(node, context);
		case "Transition":
			return hook(context, "transition")(node, context);
		default:
			return unreachable(node);
	}
}

/**
 * Nodes in child position: elements as they are, text as JSX text (see {@link jsxText}), and
 * everything else in `{…}`, unless a dialect printed it as an element (Solid's `<Show>`).
 */
export function jsxChildren(
	nodes: ReadonlyArray<RenderNode>,
	context: JsxContext,
): Array<AST.JSXChild> {
	return nodes.map((node): AST.JSXChild => {
		switch (node.kind) {
			case "Element":
				return jsxElement(node, context);
			case "Text":
				return jsxText(node.value);
			case "Component":
				return jsxComponent(node, context);
			case "Interpolation":
			case "If":
			case "For":
			case "SlotOutlet":
			case "Dynamic":
			case "Teleport":
			case "Transition": {
				const expression = jsxNode(node, context);
				return expression.type === "JSXElement" || expression.type === "JSXFragment"
					? expression
					: js.jsxExpressionContainer(expression);
			}
			default:
				return unreachable(node);
		}
	});
}

/**
 * What a conditional's branch renders, in expression position: `null` for nothing, the node
 * itself for one, and a fragment for several.
 */
export function jsxBranch(
	children: ReadonlyArray<RenderNode>,
	context: JsxContext,
): AST.Expression {
	const [only] = children;
	if (!only) {
		return js.nullLiteral();
	}
	if (children.length === 1) {
		return jsxNode(only, context);
	}
	return js.jsxFragment(jsxChildren(children, context));
}

/**
 * A conditional as a ternary chain, `a ? <A /> : b ? <B /> : null`: the else branch, or
 * `null`, ends it. Never `&&`: `0 && <A />` renders `0`, where the IR's truthiness test renders
 * nothing (ADR-0036).
 */
export function ternaryChain(node: IfNode, context: JsxContext): AST.Expression {
	const branches = [...node.branches];
	const last = branches.at(-1);
	let chain: AST.Expression = js.nullLiteral();
	if (last && !last.condition) {
		chain = jsxBranch(last.children, context);
		branches.pop();
	}
	for (const branch of branches.toReversed()) {
		chain = js.conditionalExpression(
			jsxExpression(branch.condition!, context, "test"),
			jsxBranch(branch.children, context),
			chain,
		);
	}
	return chain;
}

/**
 * A list as `source.map((item, index) => <el key={key}>…</el>)`, the key first on the body.
 * The index parameter is left out when nothing printed reads it.
 */
export function mapCall(node: ForNode, context: JsxContext): AST.Expression {
	const key = js.jsxAttribute(
		"key",
		js.jsxExpressionContainer(jsxExpression(node.key, context, "argument", "key")),
	);
	const body =
		node.body.kind === "Element"
			? jsxElement(node.body, context, [key])
			: jsxComponent(node.body, context, [key]);
	return js.callExpression(
		js.memberExpression(jsxExpression(node.source, context, "operand"), "map"),
		[js.arrowFunction(listParameters(node, context), body)],
	);
}

/**
 * A list callback's parameters: the item, and the index when a printed expression reads it.
 */
export function listParameters(node: ForNode, context: JsxContext): Array<AST.BindingIdentifier> {
	const item = jsxBinding(node.item, context);
	const index = node.index === undefined ? undefined : jsxBinding(node.index, context);
	const parameters = [js.bindingIdentifier(item.name)];
	if (index && context.referenced.has(index.id)) {
		parameters.push(js.bindingIdentifier(index.name));
	}
	return parameters;
}

/**
 * An element, self-closing when it has no children; `leading` attributes (a list body's
 * `key`) come first.
 */
export function jsxElement(
	node: ElementNode,
	context: JsxContext,
	leading: ReadonlyArray<AST.JSXAttributeItem> = [],
): AST.JSXElement {
	return js.jsxElement(
		node.tag,
		[...leading, ...jsxAttributes(node, context)],
		jsxChildren(node.children, context),
	);
}

/**
 * A component element (ADR-0053), self-closing without content; `leading` attributes (a list
 * body's `key`) come first. Its attributes go through the dialect's hooks in source order, then
 * its fills: the default slot's (without a parameter) as the children, any other as a prop.
 */
export function jsxComponent(
	node: ComponentNode,
	context: JsxContext,
	leading: ReadonlyArray<AST.JSXAttributeItem> = [],
): AST.JSXElement {
	const tag = context.dialect.componentTag?.(node, context) ?? node.component;
	return componentElement(node, tag, [node.component], context, leading);
}

/**
 * A component element written with `tag`: its attributes, then the scope attributes (ADR-0063),
 * then its fills. `children` are the components it may render: the content filled into them
 * carries the `-s` attribute of each whose sheets use `:slotted()`.
 */
function componentElement(
	node: ComponentNode,
	tag: string,
	children: ReadonlyArray<string>,
	context: JsxContext,
	leading: ReadonlyArray<AST.JSXAttributeItem>,
): AST.JSXElement {
	const { dialect } = context;
	// The element-shaped context the class, style and ref hooks take: the component's tag.
	const element: ElementNode = {
		kind: "Element",
		tag,
		attributes: [],
		children: [],
		span: node.span,
	};
	const passed: Array<StaticAttribute | BoundAttribute | EventAttribute> = [];
	const fallthrough = (attribute: StaticAttribute | BoundAttribute | EventAttribute) => {
		passed.push(attribute);
		return [];
	};
	const attributes = node.attributes.flatMap((attribute): Array<AST.JSXAttributeItem> => {
		switch (attribute.kind) {
			case "Prop":
				return dialect.propAttribute
					? dialect.propAttribute(attribute, node, context)
					: propJsxAttribute(attribute, node, context);
			case "Listener":
				return dialect.componentEvent
					? dialect.componentEvent(attribute, node, context)
					: listenerJsxAttribute(attribute, node, context);
			case "Class":
				return dialect.classAttribute
					? dialect.classAttribute(attribute, element, context)
					: classJsxAttribute(attribute, element, context);
			case "Style":
				return dialect.styleAttribute
					? dialect.styleAttribute(attribute, element, context)
					: styleJsxAttribute(attribute, element, context);
			case "Ref":
				return dialect.refAttribute
					? dialect.refAttribute(attribute, element, context)
					: refJsxAttribute(attribute, element, context);
			case "ModelBinding":
				return hook(context, "modelBinding")(attribute, node, context);
			// What falls through (ADR-0118): printed all at once below where the dialect takes them
			// so, and otherwise each as the element hooks print it on the component's tag.
			case "Static":
				if (dialect.fallthroughAttributes) {
					return fallthrough(attribute);
				}
				return dialect.staticAttribute
					? dialect.staticAttribute(attribute, element, context)
					: staticJsxAttribute(attribute, element, context);
			case "Bound":
				if (dialect.fallthroughAttributes) {
					return fallthrough(attribute);
				}
				return dialect.boundAttribute
					? dialect.boundAttribute(attribute, element, context)
					: boundJsxAttribute(attribute, element, context);
			case "Event":
				if (dialect.fallthroughAttributes) {
					return fallthrough(attribute);
				}
				return dialect.eventAttribute
					? dialect.eventAttribute(attribute, element, context)
					: eventJsxAttribute(attribute, element, context);
			// The props' rest spread on a component (ADR-0136), as on an element: each target names
			// and spreads its rest its own way.
			case "Rest":
				return hook(context, "restAttribute")(attribute, element, context);
			default:
				return unreachable(attribute);
		}
	});
	if (passed.length) {
		attributes.push(...dialect.fallthroughAttributes!(passed, node, element, context));
	}
	attributes.push(...scopeJsxAttributes(element, context));
	// A fill's content is the parent's, so it keeps the parent's attribute, and takes the `-s` of
	// this child alone: a child further out stamps only the content filled into it.
	const fillContext: JsxContext = {
		...context,
		slotted: slottedAttributes(context.module, children),
	};
	const content: Array<AST.JSXChild> = [];
	for (const fill of node.fills) {
		if (
			fill.slot === "default" &&
			fill.forward === undefined &&
			!fill.parameter &&
			!dialect.defaultFillAsProp?.(fill, node, context)
		) {
			const printed = jsxChildren(fill.children, fillContext);
			const marked =
				dialect.filledChildren &&
				mayRenderNothing(fill, dialect.fillsResolve === true) &&
				context.module !== undefined &&
				children.some((child) => testsDefaultSlot(context.module!, child));
			content.push(...(marked ? dialect.filledChildren!(printed, context) : printed));
		} else {
			attributes.push(
				...(dialect.fillAttribute
					? dialect.fillAttribute(fill, node, fillContext)
					: fillJsxAttribute(fill, node, fillContext)),
			);
		}
	}
	return js.jsxElement(tag, [...leading, ...attributes], content);
}

/**
 * JSX children as one array child, `{[<Show …>…</Show>]}`: Solid's `children()` resolves an array
 * to an array, which is never falsy, whatever its items render (`filledChildren`, ADR-0144).
 */
export function jsxChildrenArray(
	children: ReadonlyArray<AST.JSXChild>,
): AST.JSXExpressionContainer {
	return js.jsxExpressionContainer(
		js.arrayExpression(
			children.map((child): AST.Expression => {
				switch (child.type) {
					case "JSXExpressionContainer":
						if (child.expression.type === "JSXEmptyExpression") {
							throw new Error("An empty expression is no child of a fill.");
						}
						return child.expression;
					case "JSXText":
						return js.stringLiteral(child.value);
					case "JSXSpreadChild":
						throw new Error("A spread child is no child of a fill.");
					default:
						return child;
				}
			}),
		),
	);
}

/**
 * Whether a fill may render nothing at run time: one conditional, expression or named slot's
 * outlet, or, where fills `resolve`, one child of any kind but an element or text. A fill of two
 * or more children is never nothing, and neither is the default slot's outlet, which React writes
 * for a forwarded slot (`<Box>{children}</Box>`) and which keeps that slot's presence.
 */
function mayRenderNothing(fill: SlotFill, resolve: boolean): boolean {
	const [only, ...rest] = fill.children;
	if (rest.length || only === undefined) {
		return false;
	}
	switch (only.kind) {
		case "Element":
		case "Text":
			return false;
		case "If":
		case "Interpolation":
			return true;
		case "SlotOutlet":
			return only.slot !== "default";
		default:
			return resolve;
	}
}

/**
 * Whether a child tests whether its default slot is filled (`tested`, ADR-0144): an imported
 * child's API says, and the module's own component's declaration.
 */
function testsDefaultSlot(module: UfModule, local: string): boolean {
	for (const entry of module.imports ?? []) {
		const imported = entry.names.find((name) => name.kind === "Component" && name.local === local);
		if (!imported) {
			continue;
		}
		const api = entry.api.components.find((each) =>
			imported.imported === "default"
				? each.export === "default"
				: each.export === "named" && each.name === imported.imported,
		);
		return api?.slots.find((slot) => slot.name === "default")?.tested === true;
	}
	const own = module.components.find((component) => component.name === local);
	return own?.slots?.slots.find((slot) => slot.name === "default")?.tested === true;
}

/**
 * `<component is>` written as an element named `name` (ADR-0054): React's and Qwik's `const`
 * (`<Tag>`), Solid's `<Dynamic>` with its `component` among the `leading` attributes. Tag
 * candidates take the node's attributes as their first tag's, and its children; component
 * candidates take them as their first component's, and its fills.
 */
export function jsxDynamic(
	node: DynamicNode,
	name: string,
	context: JsxContext,
	leading: ReadonlyArray<AST.JSXAttributeItem> = [],
	tag: () => AST.Expression = () => js.identifier(name),
): AST.JSXElement {
	const [first] = node.candidates;
	if (first?.kind === "Component") {
		const component: ComponentNode = {
			kind: "Component",
			component: first.component,
			attributes: node.attributes as Array<ComponentAttribute>,
			fills: node.fills ?? [],
			span: node.span,
		};
		const children = node.candidates.flatMap((each) =>
			each.kind === "Component" ? [each.component] : [],
		);
		return componentElement(component, name, children, context, leading);
	}
	const element: ElementNode = {
		kind: "Element",
		tag: first?.kind === "Tag" ? first.tag : name,
		attributes: node.attributes as Array<Attribute>,
		children: node.children,
		span: node.span,
	};
	return js.jsxElement(
		name,
		[...leading, ...jsxAttributes(element, onlyContext(node, tag, context))],
		jsxChildren(node.children, context),
	);
}

/**
 * The context a `<component is>` over tags prints its attributes in (ADR-0119): an attribute
 * only some tags take is printed as the first of them would print it, under a guard on the tag
 * that renders, `href={Tag === "a" ? href : undefined}`, which every JSX target leaves out.
 */
export function onlyContext(
	node: DynamicNode,
	tag: () => AST.Expression,
	context: JsxContext,
): JsxContext {
	if (!node.only?.length) {
		return context;
	}
	const only = new Map(node.only.map((entry) => [entry.name, entry.tags]));
	const { dialect } = context;
	const guarded = <T extends StaticAttribute | BoundAttribute>(
		print: (attribute: T, element: ElementNode, context: JsxContext) => Array<AST.JSXAttributeItem>,
	) =>
		function (attribute: T, element: ElementNode, at: JsxContext): Array<AST.JSXAttributeItem> {
			const tags = only.get(attribute.name);
			if (!tags) {
				return print(attribute, element, at);
			}
			const items = print(attribute, { ...element, tag: tags[0]! }, at);
			return items.map((item) => guardJsxAttribute(item, () => tagTest(tag, tags)));
		};
	return {
		...context,
		dialect: {
			...dialect,
			staticAttribute: guarded<StaticAttribute>(
				dialect.staticAttribute?.bind(dialect) ?? staticJsxAttribute,
			),
			boundAttribute: guarded<BoundAttribute>(
				dialect.boundAttribute?.bind(dialect) ?? boundJsxAttribute,
			),
		},
	};
}

/**
 * Whether the tag that renders is one of `tags`: `Tag === "a"`, `Tag === "a" || Tag === "b"`.
 * `tag` makes a new node for each use, since a placeholder prints once.
 */
export function tagTest(tag: () => AST.Expression, tags: ReadonlyArray<string>): AST.Expression {
	return tags
		.map((each) => js.binaryExpression("===", tag(), js.stringLiteral(each)) as AST.Expression)
		.reduce((left, right) => js.logicalExpression("||", left, right));
}

/**
 * An attribute that renders only where `test` holds: `name={test ? value : undefined}`. A
 * dialect may print it as an object spread (Qwik's untyped attributes, `{...{ form: "f" }}`),
 * whose each key is guarded the same way, `{...{ form: test ? "f" : undefined }}`. `test` makes
 * a new node for each use, since a placeholder prints once.
 */
function guardJsxAttribute(
	item: AST.JSXAttributeItem,
	test: () => AST.Expression,
): AST.JSXAttributeItem {
	const guard = (value: AST.Expression) =>
		js.conditionalExpression(test(), value, js.identifier("undefined"));
	if (item.type === "JSXSpreadAttribute") {
		const { argument } = item;
		if (argument.type !== "ObjectExpression") {
			// Any other object renders all of its keys or none.
			return {
				...item,
				argument: js.conditionalExpression(test(), argument, js.objectExpression([])),
			};
		}
		return {
			...item,
			argument: {
				...argument,
				properties: argument.properties.map((property) =>
					property.type === "Property" ? { ...property, value: guard(property.value) } : property,
				),
			},
		};
	}
	const { value } = item;
	const expression: AST.Expression =
		value === null
			? js.booleanLiteral(true)
			: value.type === "JSXExpressionContainer"
				? value.expression.type === "JSXEmptyExpression"
					? js.identifier("undefined")
					: value.expression
				: value.type === "Literal"
					? js.stringLiteral(value.value)
					: value;
	return { ...item, value: js.jsxExpressionContainer(guard(expression)) };
}

/** A prop, `label="Name"` for a string literal (as written), and `tone={tone}` otherwise. */
export function propJsxAttribute(
	attribute: PropAttribute,
	_node: ComponentNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const literal = /^"[^"\\&\n\r]*"$/.test(attribute.value.code) ? attribute.value.code : undefined;
	return [
		js.jsxAttribute(
			attribute.name,
			literal === undefined
				? js.jsxExpressionContainer(jsxExpression(attribute.value, context))
				: literal.slice(1, -1),
		),
	];
}

/** A listener of a child's event, `onClear={handler}`. */
export function listenerJsxAttribute(
	attribute: ListenerAttribute,
	_node: ComponentNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const name = `on${attribute.event.charAt(0).toUpperCase()}${attribute.event.slice(1)}`;
	return [js.jsxAttribute(name, js.jsxExpressionContainer(jsxHandler(attribute.handler, context)))];
}

/**
 * A fill as a prop named like its slot: what it renders, a function of its parameter for a
 * scoped one, or the parent's own slot for a forwarded one ({@link jsxFillValue}).
 */
export function fillJsxAttribute(
	fill: SlotFill,
	_node: ComponentNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	return [js.jsxAttribute(fill.slot, js.jsxExpressionContainer(jsxFillValue(fill, context)))];
}

/**
 * What a fill passes: the parent's own slot where it forwards one ({@link JsxDialect.slotValue}),
 * `({ item }) => …` for a scoped one, its parameter as written, and what it renders otherwise.
 */
export function jsxFillValue(fill: SlotFill, context: JsxContext): AST.Expression {
	if (fill.forward !== undefined) {
		return hook(context, "slotValue")(fill.forward, context);
	}
	const body = jsxBranch(fill.children, context);
	if (!fill.parameter) {
		return body;
	}
	const parameter = fill.parameter.name ?? fill.parameter.pattern!.code;
	return js.arrowFunction([context.placeholders.parameter(parameter)], body);
}

/** The object a slot outlet passes its slot, `{ item }`, or nothing for one without props. */
export function jsxSlotProps(
	node: SlotOutletNode,
	context: JsxContext,
): AST.Expression | undefined {
	return node.props && jsxExpression(node.props, context);
}

/** A composition hook a dialect that meets its construct must have (ADR-0055). */
function hook<
	K extends
		| "slotValue"
		| "slotOutlet"
		| "modelAttribute"
		| "modelBinding"
		| "dynamic"
		| "teleport"
		| "transition"
		| "directiveAttribute"
		| "restAttribute",
>(context: JsxContext, name: K): NonNullable<JsxDialect[K]> {
	const found = context.dialect[name];
	if (!found) {
		throw new Error(`The JSX dialect does not print composition yet (${name}).`);
	}
	return found.bind(context.dialect) as NonNullable<JsxDialect[K]>;
}

/** The attributes the browser fits a slider's value to. */
const SLIDER_BOUNDS: ReadonlySet<string> = new Set(["min", "max", "step"]);

/** Whether an attribute binds one of a slider's bounds, by itself or as a key of a spread. */
function bindsSliderBound(attribute: Attribute): boolean {
	return (
		(attribute.kind === "Bound" && SLIDER_BOUNDS.has(attribute.name)) ||
		(attribute.kind === "Spread" && attribute.keys.some(({ name }) => SLIDER_BOUNDS.has(name)))
	);
}

/**
 * An element's attributes in source order, but for a slider's `v-model`, which moves after the
 * last bound `min`, `max` or `step` (ADR-0170): see {@link JsxDialect.writesInOrder}. A bound
 * `type` is not known to be a slider's.
 */
function modelAfterBounds(attributes: ReadonlyArray<Attribute>): ReadonlyArray<Attribute> {
	const slider = attributes.some(
		(attribute) =>
			attribute.kind === "Static" && attribute.name === "type" && attribute.value === "range",
	);
	const model = attributes.findIndex(({ kind }) => kind === "Model");
	const bound = attributes.findLastIndex(bindsSliderBound);
	if (!slider || model === -1 || bound < model) {
		return attributes;
	}
	return [
		...attributes.slice(0, model),
		...attributes.slice(model + 1, bound + 1),
		attributes[model]!,
		...attributes.slice(bound + 1),
	];
}

/**
 * An element's attributes, in source order, each through its dialect hook, then its scope
 * attributes ({@link scopeJsxAttributes}). A dialect that {@link JsxDialect.writesInOrder}
 * prints a slider's `v-model` after its bounds.
 */
export function jsxAttributes(node: ElementNode, context: JsxContext): Array<AST.JSXAttributeItem> {
	const { dialect } = context;
	const ordered = dialect.writesInOrder ? modelAfterBounds(node.attributes) : node.attributes;
	const attributes = ordered.flatMap((attribute) => {
		switch (attribute.kind) {
			case "Static":
				return dialect.staticAttribute
					? dialect.staticAttribute(attribute, node, context)
					: staticJsxAttribute(attribute, node, context);
			case "Bound":
				return dialect.boundAttribute
					? dialect.boundAttribute(attribute, node, context)
					: boundJsxAttribute(attribute, node, context);
			case "Class":
				return dialect.classAttribute
					? dialect.classAttribute(attribute, node, context)
					: classJsxAttribute(attribute, node, context);
			case "Style":
				return dialect.styleAttribute
					? dialect.styleAttribute(attribute, node, context)
					: styleJsxAttribute(attribute, node, context);
			case "Spread":
				return dialect.spreadAttribute
					? dialect.spreadAttribute(attribute, node, context)
					: spreadJsxAttributes(attribute, node, context);
			case "Event":
				return dialect.eventAttribute
					? dialect.eventAttribute(attribute, node, context)
					: eventJsxAttribute(attribute, node, context);
			case "Ref":
				return dialect.refAttribute
					? dialect.refAttribute(attribute, node, context)
					: refJsxAttribute(attribute, node, context);
			case "Model":
				return hook(context, "modelAttribute")(attribute, node, context);
			case "RawHtml":
				return dialect.rawHtmlAttribute
					? dialect.rawHtmlAttribute(attribute, node, context)
					: [
							js.jsxAttribute(
								"innerHTML",
								js.jsxExpressionContainer(jsxExpression(attribute.value, context)),
							),
						];
			case "Directive":
				return hook(context, "directiveAttribute")(attribute, node, context);
			case "Rest":
				return hook(context, "restAttribute")(attribute, node, context);
			default:
				return unreachable(attribute);
		}
	});
	return [...attributes, ...scopeJsxAttributes(node, context)];
}

/**
 * The scope attributes an element or a component's tag carries after its own (ADR-0063): the
 * styled component's `data-uf-<scopeId>`, which a child's root takes too (the child-root rule),
 * and the `-s` of each child whose slot it fills. Each is `name=""`, as every framework renders
 * it: a bare JSX attribute is `true`, which React writes as `"true"`.
 */
export function scopeJsxAttributes(
	element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const { scopeId } = context.component;
	const names = [...(scopeId ? [scopeAttribute(scopeId)] : []), ...(context.slotted ?? [])];
	return [
		...names.flatMap((name) =>
			staticJsxAttribute({ kind: "Static", name, value: "", span: element.span }, element, context),
		),
		...(context.dialect.scopeRootAttributes?.(element, context) ?? []),
	];
}

/** The attribute name a dialect writes. */
export function jsxAttributeName(name: string, element: ElementNode, context: JsxContext): string {
	return context.dialect.attributeName?.(name, element) ?? name;
}

/**
 * A static attribute: `name="value"` or `{"value"}` (see {@link jsxAttributeValue}), or bare
 * as the dialect's `presentAttributeValue` says. A static `class` beside a spread that carries
 * `class` merges with it: `class={["a b", attrs.class]}`.
 */
export function staticJsxAttribute(
	attribute: StaticAttribute,
	element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const name = jsxAttributeName(attribute.name, element, context);
	if (attribute.name === "class" && typeof attribute.value === "string") {
		const reads = spreadClassReads(element, context);
		if (reads.length) {
			const items = [js.stringLiteral(attribute.value), ...reads];
			return [js.jsxAttribute(name, js.jsxExpressionContainer(js.arrayExpression(items)))];
		}
	}
	const value =
		attribute.value === true
			? (context.dialect.presentAttributeValue?.(attribute.name, element) ?? true)
			: attribute.value;
	return [js.jsxAttribute(name, value === true ? null : jsxAttributeValue(value))];
}

/** A bound attribute, `name={expr}`. */
export function boundJsxAttribute(
	attribute: BoundAttribute,
	element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const value = js.jsxExpressionContainer(jsxExpression(attribute.value, context));
	return [js.jsxAttribute(jsxAttributeName(attribute.name, element, context), value)];
}

/**
 * A `class` from parts as an array (Qwik's and Vue's form): static names as strings, dynamic
 * parts as written, adjacent toggles as one object, and the class of each spread after them.
 */
export function classJsxAttribute(
	attribute: ClassAttribute,
	element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const items = [...classArrayItems(attribute, context), ...spreadClassReads(element, context)];
	return [
		js.jsxAttribute(
			jsxAttributeName("class", element, context),
			js.jsxExpressionContainer(js.arrayExpression(items)),
		),
	];
}

/**
 * The parts of a `class` as array items: `"a b"` for static names, the expression for a
 * dynamic part, and `{ name: condition }` for toggles, adjacent ones in one object.
 */
export function classArrayItems(
	attribute: ClassAttribute,
	context: JsxContext,
): Array<AST.Expression> {
	const items: Array<AST.Expression> = [];
	let toggles: AST.ObjectExpression | undefined;
	for (const item of attribute.items) {
		if (item.kind === "Toggle") {
			const entry = js.property(item.name, jsxExpression(item.condition, context));
			if (toggles) {
				toggles.properties.push(entry);
			} else {
				items.push((toggles = js.objectExpression([entry])));
			}
			continue;
		}
		toggles = undefined;
		items.push(
			item.kind === "Static" ? js.stringLiteral(item.value) : jsxExpression(item.value, context),
		);
	}
	return items;
}

/** A `style` as an object with camelCase keys (React's and Qwik's form). */
export function styleJsxAttribute(
	attribute: StyleAttribute,
	element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	return [
		js.jsxAttribute(
			jsxAttributeName("style", element, context),
			js.jsxExpressionContainer(styleObject(attribute, context, "camel")),
		),
	];
}

/**
 * A `style`'s declarations as an object literal, in source order: static values as strings,
 * bound ones as written. Keys are camelCase (`marginTop`, React and Qwik) or kebab-case
 * (`"margin-top"`, Solid); custom properties keep their name (`"--gap"`).
 */
export function styleObject(
	attribute: StyleAttribute,
	context: JsxContext,
	keys: "camel" | "kebab",
): AST.ObjectExpression {
	return js.objectExpression(
		attribute.declarations.map((declaration) => [
			styleKey(declaration.property, keys),
			declaration.kind === "Static"
				? js.stringLiteral(declaration.value)
				: jsxExpression(declaration.value, context),
		]),
	);
}

/**
 * A CSS property as a style object's key: kebab-case as the IR holds it, or camelCase with
 * React's vendor spellings (`-webkit-x` → `WebkitX`, `-ms-x` → `msX`). Custom properties
 * never change.
 */
export function styleKey(property: string, keys: "camel" | "kebab"): string {
	if (keys === "kebab" || property.startsWith("--")) {
		return property;
	}
	return property
		.replace(/^-ms-/, "ms-")
		.replace(/^-/, "")
		.replaceAll(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())
		.replace(/^(webkit|moz|o)(?=[A-Z])/, (prefix) => prefix[0]!.toUpperCase() + prefix.slice(1));
}

/**
 * A spread as one attribute per declared key (ADR-0039): `title={attrs.title}`, through `?.`
 * when the source may be nullish. A `class` key is left to the element's own `class`, which
 * merges it, when the element has one.
 */
export function spreadJsxAttributes(
	attribute: SpreadAttribute,
	element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const merged = hasClass(element);
	return attribute.keys
		.filter((key) => !(merged && key.name === "class"))
		.map((key) =>
			js.jsxAttribute(
				jsxAttributeName(key.name, element, context),
				js.jsxExpressionContainer(spreadRead(attribute, key, context)),
			),
		);
}

/** Whether an element has a `class` of its own, static or from parts. */
function hasClass(element: ElementNode): boolean {
	return element.attributes.some(
		(attribute) =>
			attribute.kind === "Class" || (attribute.kind === "Static" && attribute.name === "class"),
	);
}

/**
 * The value of one of a spread's keys: `attrs.title`, `attrs["aria-label"]`, or through `?.`
 * when the analyser found that the source may be nullish there (`attrs?.title`,
 * `(on ? attrs : undefined)?.title`), as a spread of nothing renders no key.
 */
export function spreadRead(
	attribute: SpreadAttribute,
	key: SpreadKey,
	context: JsxContext,
): AST.Expression {
	const source = jsxExpression(attribute.value, context, "operand");
	if (!attribute.nullish) {
		return js.memberExpression(source, key.name);
	}
	const read = js.memberExpression(source, key.name, { optional: true });
	return js.chainExpression(read);
}

/**
 * The reads of `class` from the spreads on an element that carry one: what the element's
 * `class` merges (one at most, by ADR-0039's invariant).
 */
export function spreadClassReads(element: ElementNode, context: JsxContext): Array<AST.Expression> {
	return element.attributes.flatMap((attribute) => {
		if (attribute.kind !== "Spread") {
			return [];
		}
		const key = attribute.keys.find((entry) => entry.name === "class");
		return key ? [spreadRead(attribute, key, context)] : [];
	});
}

/**
 * A listener as React writes one: `on` and the event's name with its first letter in upper case,
 * `Capture` for the capture phase (`onClickCapture`), and the handler ({@link jsxHandler}). The
 * name is the DOM's otherwise (`onKeydown`, where React writes `onKeyDown`): the event table is
 * the target's (P6), which writes its own through `eventAttribute`. JSX has no spelling of its
 * own for `once` or `passive`, so a listener with either throws here: its dialect prints it.
 */
export function eventJsxAttribute(
	attribute: EventAttribute,
	_element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const option = attribute.once ? "once" : attribute.passive ? "passive" : undefined;
	if (option) {
		throw new Error(
			`JSX has no spelling for a ${option} \`${attribute.event}\` listener: the target's dialect prints it (eventAttribute).`,
		);
	}
	const name = `on${attribute.event.charAt(0).toUpperCase()}${attribute.event.slice(1)}${attribute.capture ? "Capture" : ""}`;
	return [js.jsxAttribute(name, js.jsxExpressionContainer(jsxHandler(attribute.handler, context)))];
}

/**
 * A listener's handler in the AST, for the `client` site: a named handler's function, as the
 * context's rules spell it, or an inline handler as an arrow (`functionText`), each a
 * placeholder.
 */
export function jsxHandler(handler: Handler, context: JsxContext): AST.Expression {
	return context.placeholders.expression(
		handlerText(handler, context.component, context.rules, "client"),
	);
}

/** A template ref, `ref={input}`: the binding by its name, which the target declares. */
export function refJsxAttribute(
	attribute: RefAttribute,
	_element: ElementNode,
	context: JsxContext,
): Array<AST.JSXAttributeItem> {
	const binding = jsxBinding(attribute.binding, context);
	return [js.jsxAttribute("ref", js.jsxExpressionContainer(js.identifier(binding.name)))];
}

/**
 * What JSX text may hold as written: no `{ }`, which are syntax, no run of spaces, and no
 * whitespace but the plain space by any JSX implementation's definition. That is JavaScript's
 * `\s`, plus what TypeScript and oxc (`isWhiteSpaceSingleLine`) and the Qwik optimizer's SWC
 * (Unicode's `White_Space`) also trim where a line meets a line break: U+0085 and U+200B. Nor
 * `//` or `/*` where a formatter may start a line with them (the text's start, or after a
 * space): lint rules read those as comments put in JSX by mistake.
 */
const UNSAFE_JSX_TEXT = /[{}]|[^\S ]|[\u0085​]| {2}|(?:^| )\/[/*]/;

/**
 * JSX text, with `&`, `<` and `>` written as character references, when the text survives
 * every JSX transform and formatter as written: words separated by single plain spaces.
 * Anything else is a string expression (`{"a  b"}`), so the DOM text is exactly the IR's.
 * JSX treats `{ }` as syntax and trims around line breaks; formatters reflow runs of spaces
 * and may move any word to a line's edge; and the transforms disagree on the rest: Solid's
 * collapses raw tabs and Unicode spaces into one space, oxc trims a zero-width space at a
 * line's edge, and the Qwik optimizer decodes a reference (`&#9;`, `&nbsp;`) before it trims a
 * line's edges, so not even those are safe (ADR-0030).
 */
export function jsxText(value: string): AST.JSXText | AST.JSXExpressionContainer {
	if (!UNSAFE_JSX_TEXT.test(value) && value.trim() !== "") {
		const raw = value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
		return { type: "JSXText", value, raw, start: 0, end: 0 };
	}
	return js.jsxExpressionContainer(js.stringLiteral(value));
}

/**
 * A quoted attribute value, or a string expression when quoting cannot express it: JSX has no
 * escapes in quoted values but decodes character references in them, and the Qwik optimizer
 * turns a raw tab or line break in one into a space.
 */
export function jsxAttributeValue(value: string): AST.JSXAttributeValue {
	if (!/["&]/.test(value) && !/[^\S ]/.test(value)) {
		return { type: "Literal", value, raw: `"${value}"`, start: 0, end: 0 };
	}
	return js.jsxExpressionContainer(js.stringLiteral(value));
}

function unreachable(value: never): never {
	throw new Error(`Unexpected IR value: ${JSON.stringify(value)}`);
}

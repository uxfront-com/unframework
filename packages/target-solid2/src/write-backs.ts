// The controls whose model may be written back within the control's own event (ADR-0169). Solid 2
// writes a bound `value`, `checked` or `selected` again where a model ends a flush as it began, and
// its development build then warns that the person's input was lost. A control found here writes its
// first value once instead, and a helper in its `ref` shows its model (src/models.ts).
//
// `writeBacks` of `@unframework.dev/codegen` answers a wider question, for Angular and Qwik: which
// models any code may write again before the next render. It counts watchers and other later writes,
// which Solid 2 shows with no warning.
import { childrenOf, codeOf } from "@unframework.dev/ir";
import type {
	BindingId,
	Code,
	ElementNode,
	Handler,
	ModelAttribute,
	Span,
	UfComponent,
	VisitedNode,
} from "@unframework.dev/ir";

/** A form control with a `v-model`, and the nodes from the root to it, itself last. */
interface Control {
	element: ElementNode;
	model: ModelAttribute;
	/** The state or the `defineModel` it binds. */
	binding: BindingId;
	path: ReadonlyArray<VisitedNode>;
}

/** Each component's controls that are written back, by {@link spanKey}: the IR never changes. */
const found = new WeakMap<UfComponent, ReadonlySet<string>>();

/**
 * Whether a control's model may be written back within the control's own event: by its consumer,
 * where it's a `defineModel`, or by a listener on the control or around it.
 */
export function writtenBack(element: ElementNode, component: UfComponent): boolean {
	let controls = found.get(component);
	if (!controls) {
		controls = writtenBackControls(component);
		found.set(component, controls);
	}
	return controls.has(spanKey(element.span));
}

/** An element's place in the source: `forSolid` copies the nodes, so identity fails. */
function spanKey({ start, end }: Span): string {
	return `${start}:${end}`;
}

function writtenBackControls(component: UfComponent): ReadonlySet<string> {
	const controls = controlsOf(component.render);
	const models = new Set(
		component.setup.flatMap((item) => (item.kind === "Model" ? [item.binding] : [])),
	);
	const written = clientWrites(component);
	const counted = controls.filter(
		(control) =>
			models.has(control.binding) || heardWithin(control, component, written.has(control.binding)),
	);
	// Picking one radio of a model unchecks another, so all of them go together.
	const radios = new Set(
		counted.flatMap(({ model, binding }) => (model.control === "radio" ? [binding] : [])),
	);
	return new Set(
		controls
			.filter(
				(control) =>
					counted.includes(control) ||
					(control.model.control === "radio" && radios.has(control.binding)),
			)
			.map(({ element }) => spanKey(element.span)),
	);
}

/** The controls of a template that have a `v-model`. */
function controlsOf(node: VisitedNode, around: ReadonlyArray<VisitedNode> = []): Array<Control> {
	const path = [...around, node];
	const controls = childrenOf(node).flatMap((child) => controlsOf(child, path));
	if (node.kind !== "Element") {
		return controls;
	}
	const model = node.attributes.find((each): each is ModelAttribute => each.kind === "Model");
	const [ref] = model?.value.refs ?? [];
	return model && ref?.kind === "Binding"
		? [{ element: node, model, binding: ref.binding, path }, ...controls]
		: controls;
}

/**
 * Whether a listener that can run within the control's own event may write its model.
 *
 * - A DOM listener of the event the `v-model` listens to, on the control, on an element around it,
 *   or on a component around it, whose root takes it (ADR-0118). It counts where any client code
 *   writes the model (`written`): it may fire another event, with `requestSubmit()` or `blur()`,
 *   whose listener is the writer.
 * - A listener of an event that a component around the control declares, since the component may
 *   emit it from the control's event. It counts only where it writes the model itself: a `<Dialog
 *   onClose={…}>` says nothing about the fields in it.
 */
function heardWithin(
	{ model, binding, path }: Control,
	component: UfComponent,
	written: boolean,
): boolean {
	const text = model.control === "text" || model.control === "textarea";
	const event = text && !model.lazy ? "input" : "change";
	return path.some(
		(node) =>
			"attributes" in node &&
			node.attributes.some(
				(attribute) =>
					(attribute.kind === "Event" &&
						attribute.event === event &&
						!attribute.capture &&
						written) ||
					(attribute.kind === "Listener" &&
						handlerWrites(attribute.handler, component).has(binding)),
			),
	);
}

/** What the component's client code writes. */
function clientWrites(component: UfComponent): ReadonlySet<BindingId> {
	return new Set(
		codeOf(component).flatMap(({ code, context }) => (context === "client" ? writesOf(code) : [])),
	);
}

/** What a handler writes, itself and through the component's functions it reaches. */
function handlerWrites(handler: Handler, component: UfComponent): ReadonlySet<BindingId> {
	const bodyOf = (binding: BindingId): Array<Code> =>
		component.setup.flatMap((item) =>
			item.kind === "Function" && item.binding === binding ? [item.function.body] : [],
		);
	const reached = new Set(
		handler.kind === "Inline" ? [handler.function.body] : bodyOf(handler.binding),
	);
	// A set visits what is added to it on the way.
	for (const { refs } of reached) {
		for (const ref of refs) {
			for (const body of ref.kind === "Binding" ? bodyOf(ref.binding) : []) {
				reached.add(body);
			}
		}
	}
	return new Set([...reached].flatMap(writesOf));
}

/** The bindings a piece of code writes. */
function writesOf(code: Code): Array<BindingId> {
	return code.refs.flatMap((ref) => (ref.kind === "Write" ? [ref.binding] : []));
}

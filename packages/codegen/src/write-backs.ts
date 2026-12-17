// The `v-model`s whose state the component's own code can write again before the next render
// (ADR-0153). A target that compares a control's value with the one it bound last, and never with
// the control (Angular, Qwik), finds no change where the model ends where it began, so it shows
// these models again itself.
import { childrenOf, codeOf, functionsOf } from "@unframework.dev/ir";
import type {
	BindingId,
	Code,
	EventAttribute,
	Handler,
	ListenerAttribute,
	ModelAttribute,
	ModelBindingAttribute,
	UfComponent,
	VisitedNode,
} from "@unframework.dev/ir";

/** A `v-model` of a template: a native control's, or a component's `v-model:name`. */
export type AnyModelAttribute = ModelAttribute | ModelBindingAttribute;

/**
 * The events that start an action of the person's: they come after the last render, or before the
 * control writes its model, so what they write is no write back.
 */
const STARTS_ACTION =
	/^(?:(?:mouse|pointer|touch|drag).*|click|dblclick|auxclick|contextmenu|keydown|keypress|beforeinput|paste|copy|cut|drop|wheel)$/;

/** The events of {@link STARTS_ACTION} that a browser also fires right after a `change`. */
const FOLLOWS_CHANGE: ReadonlySet<string> = new Set(["click", "dblclick"]);

/** The controls the person chooses in, whose `click` may follow their `change`. */
const CHOICES: ReadonlySet<ModelAttribute["control"]> = new Set([
	"checkbox",
	"checkbox-group",
	"radio",
	"select",
	"select-multiple",
]);

/** A `v-model` or a DOM listener of a template, with the nodes around it, outermost first. */
interface Located<T> {
	attribute: T;
	/** The node that holds the attribute, last, after every node around it. */
	path: ReadonlyArray<VisitedNode>;
}

/**
 * The `v-model`s whose state the component's code may write back before the control renders again:
 * from setup code, from a listener of a component's own event, through another component's
 * `v-model:name`, or from a DOM listener. Every writer counts but a DOM listener whose event starts
 * a new action, like a Reset button's `click`.
 */
export function writeBacks(component: UfComponent): ReadonlySet<AnyModelAttribute> {
	const models: Array<Located<AnyModelAttribute>> = [];
	const listeners: Array<Located<EventAttribute>> = [];
	const emitted: Array<ListenerAttribute> = [];
	const visit = (node: VisitedNode, around: ReadonlyArray<VisitedNode>): void => {
		const path = [...around, node];
		if ("attributes" in node) {
			for (const attribute of node.attributes) {
				if (attribute.kind === "Model" || attribute.kind === "ModelBinding") {
					models.push({ attribute, path });
				} else if (attribute.kind === "Event") {
					listeners.push({ attribute, path });
				} else if (attribute.kind === "Listener") {
					emitted.push(attribute);
				}
			}
		}
		for (const child of childrenOf(node)) {
			visit(child, path);
		}
	};
	visit(component.render, []);
	if (!models.length) {
		return new Set();
	}

	const writes = new Writes(component);
	const always = writes.ofSetup();
	for (const { handler } of emitted) {
		add(always, writes.of(handler));
	}
	const heard = listeners.map(({ attribute, path }) => ({
		event: attribute.event,
		path,
		written: writes.of(attribute.handler),
	}));
	return new Set(
		models
			.filter(({ attribute: model, path }) => {
				const state = stateOf(model);
				return (
					always.has(state) ||
					models.some(
						({ attribute: other }) =>
							other !== model && other.kind === "ModelBinding" && stateOf(other) === state,
					) ||
					heard.some(
						(listener) =>
							listener.written.has(state) && mayFollow(listener.event, listener.path, model, path),
					)
				);
			})
			.map(({ attribute }) => attribute),
	);
}

/** Whether a listener of `event`, on the last node of `at`, may run once `model` has written. */
function mayFollow(
	event: string,
	at: ReadonlyArray<VisitedNode>,
	model: AnyModelAttribute,
	path: ReadonlyArray<VisitedNode>,
): boolean {
	if (!STARTS_ACTION.test(event)) {
		return true;
	}
	const around = path.includes(at.at(-1)!);
	// A component may write its model on any event, like a stepper that counts on `click`.
	if (model.kind === "ModelBinding") {
		return around;
	}
	if (!FOLLOWS_CHANGE.has(event)) {
		return false;
	}
	// Enter commits a lazy field and clicks its form's submit button in one task. An open list fires
	// `click` right after `change`, on the option, and so does a checkbox its `dblclick`.
	return (
		model.lazy === true || (CHOICES.has(model.control) && (around || at.includes(path.at(-1)!)))
	);
}

/** The state or the model a `v-model` binds. */
function stateOf(model: AnyModelAttribute): BindingId {
	const reference = model.value.refs.find((each) => each.kind === "Binding");
	if (reference?.kind !== "Binding") {
		throw new Error("A `v-model` binds no state.");
	}
	return reference.binding;
}

/** What a component's code writes, through the calls of its own functions. */
class Writes {
	readonly #component: UfComponent;
	/** The body of each setup function, by its binding. */
	readonly #bodies: ReadonlyMap<BindingId, Code>;

	constructor(component: UfComponent) {
		this.#component = component;
		this.#bodies = new Map(
			component.setup.flatMap((item) =>
				item.kind === "Function" ? [[item.binding, item.function.body] as const] : [],
			),
		);
	}

	/** What a listener writes. */
	of(handler: Handler): Set<BindingId> {
		return this.#reached(
			handler.kind === "Inline" ? [handler.function.body] : this.#bodyOf(handler.binding),
		);
	}

	/**
	 * What the setup writes on its own, or from a function it hands out: a watcher, a hook, a
	 * callback of a composable or an exposed function. So does a function that any code passes on
	 * uncalled, as `addEventListener` takes one: it may run at any time.
	 */
	ofSetup(): Set<BindingId> {
		const { setup, exposes } = this.#component;
		// A setup function runs only where something calls it, and a handler with its event.
		const own = functionsOf({ ...this.#component, setup: setup.filter(runsItself) })
			.filter(({ role }) => role !== "handler")
			.map(({ function: fn }) => fn.body);
		const passed = codeOf(this.#component).flatMap(({ code }) =>
			code.refs.flatMap((reference) =>
				reference.kind === "Binding" && !reference.call ? this.#bodyOf(reference.binding) : [],
			),
		);
		const exposed = (exposes?.functions ?? []).flatMap((binding) => this.#bodyOf(binding));
		return this.#reached([...own, ...passed, ...exposed]);
	}

	#bodyOf(binding: BindingId): Array<Code> {
		const body = this.#bodies.get(binding);
		return body ? [body] : [];
	}

	/** What code writes, itself and through every function it reaches. */
	#reached(code: ReadonlyArray<Code>): Set<BindingId> {
		const written = new Set<BindingId>();
		const reached = new Set(code);
		// A set visits what is added to it on the way.
		for (const { refs } of reached) {
			for (const reference of refs) {
				if (reference.kind === "Write") {
					written.add(reference.binding);
				} else if (reference.kind === "Binding") {
					add(reached, this.#bodyOf(reference.binding));
				}
			}
		}
		return written;
	}
}

/** Whether a setup item runs its code itself: a function waits for a call. */
function runsItself(item: UfComponent["setup"][number]): boolean {
	return item.kind !== "Function";
}

/** Adds each value to a set. */
function add<T>(set: Set<T>, values: Iterable<T>): void {
	for (const value of values) {
		set.add(value);
	}
}

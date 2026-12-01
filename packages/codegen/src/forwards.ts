// What a component passes on to its root component's own declarations (ADR-0130), as the targets
// that type a component's props read it.
import type { ComponentNode, UfComponent } from "@unframework.dev/ir";

/**
 * The props a component passes on that its root component requires and that it sets on that
 * root component, `node`, itself: optional to its consumer, which may leave them out, though the
 * root component's own props type requires them.
 */
export function requiredSetOn(component: UfComponent, node: ComponentNode): Array<string> {
	const set = new Set(
		node.attributes.flatMap((attribute) => (attribute.kind === "Prop" ? [attribute.name] : [])),
	);
	return (component.forwards?.props ?? [])
		.filter((prop) => !prop.optional && set.has(prop.name))
		.map((prop) => prop.name);
}

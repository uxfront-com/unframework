// Angular component IDs across the corpus (ADR-0142). Angular derives each component's ID from its
// selector and compiled shape, but not its template or styles, and warns NG0912 when a second
// component with the same ID loads in a page. The Angular page projects share pages across spec
// files (ADR-0092, ADR-0106), so two cases whose components collide would fail whichever test the
// warning lands in, as load order decides. The setup file (`component-ids-setup.ts`) reports each
// spec file's components through `ufComponentIds`, and a collision fails the spec file that
// brings the second one, in every run where both load in one project, whatever their pages.
import { projectHarness } from "@unframework.dev/testing/node";
import type { CommandProject, HarnessMode } from "@unframework.dev/testing/node";

/** The targets whose components carry such an ID: Angular's (`ɵcmp.id`). */
const COMPONENT_ID_TARGETS: ReadonlySet<string> = new Set(["angular"]);

/**
 * Whether a target's page projects check their component IDs: Angular's, but in a canary run. A
 * canary corrupts the output on purpose to prove a layer catches it, and a corruption that
 * changes components' shapes, like `L8-render-nothing`, can give two cases' components one ID.
 * The check would then fail the spec file before the layer it proves gets a result.
 */
export function checksComponentIds(target: string, mode: Pick<HarnessMode, "canary">): boolean {
	return COMPONENT_ID_TARGETS.has(target) && mode.canary === null;
}

/** A component a case's source exports, as the page loaded it. */
export interface LoadedComponent {
	/** The source's path relative to the cases directory, like `forms/check/Check.uf.tsx`. */
	source: string;
	/** The component class's name. */
	name: string;
	/** Its Angular component ID (`ɵcmp.id`). */
	id: string;
}

/** What `ufComponentIds` reports: the spec file's components. */
export interface ComponentIdsRequest {
	components: Array<LoadedComponent>;
}

/** Why the spec file fails, when one of its components collides with another case's. */
export interface ComponentIdsResult {
	message?: string;
}

declare module "vitest/browser" {
	interface BrowserCommands {
		/** Records the spec file's Angular component IDs, and reports a collision with another's. */
		ufComponentIds: (request: ComponentIdsRequest) => Promise<ComponentIdsResult>;
	}
}

/** The component that owns each ID, by ID. */
export type ComponentIdRegistry = Map<string, LoadedComponent>;

/**
 * Records `components` in `registry`, and returns a message for each one whose ID another
 * component already owns: another class, or one of the same name from another source. The same
 * component again, as every spec file that loads it reports it, is no collision.
 */
export function registerComponentIds(
	registry: ComponentIdRegistry,
	components: ReadonlyArray<LoadedComponent>,
): Array<string> {
	const collisions: Array<string> = [];
	for (const component of components) {
		const owner = registry.get(component.id);
		if (!owner) {
			registry.set(component.id, component);
			continue;
		}
		if (owner.source === component.source && owner.name === component.name) {
			continue;
		}
		collisions.push(
			`${component.name} (${component.source}) has the Angular component ID ${component.id}, which ${owner.name} (${owner.source}) already has. Angular warns NG0912 when both load in one page, and the page projects share pages across spec files, so whichever test runs next would fail. Rename one of the components: its selector then gives it another ID.`,
		);
	}
	return collisions;
}

const STATE = Symbol.for("unframework.integration.component-ids");

/**
 * Run id and project → the run's registry. Commands run in Vitest's main process, so every page
 * of a project shares it.
 */
function registries(): Map<string, ComponentIdRegistry> {
	const store = globalThis as { [STATE]?: Map<string, ComponentIdRegistry> };
	return (store[STATE] ??= new Map<string, ComponentIdRegistry>());
}

/** `ufComponentIds`: records the calling spec file's components in its project's registry. */
export function ufComponentIds(
	context: CommandProject,
	request: ComponentIdsRequest,
): ComponentIdsResult {
	const { harness } = projectHarness(context);
	const key = `${harness.runId}:${context.project.name}`;
	const registry = registries().get(key) ?? new Map<string, LoadedComponent>();
	registries().set(key, registry);
	const collisions = registerComponentIds(registry, request.components);
	return collisions.length ? { message: collisions.join("\n") } : {};
}

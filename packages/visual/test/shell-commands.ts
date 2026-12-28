// The preview shell's fixtures and the browser commands that serve them, as both sides of the
// shell's browser test see them: `shell-fixture.ts` implements the commands in Node.
import type { RemoteReference } from "../src/preview/load-index.ts";
import type { ShellData } from "../src/preview/shell.ts";

/**
 * The design system's catalogue, a project whose examples nest and order by metadata, two whose
 * examples have controls (ADR-0113), and a component with the controls panel's edge cases.
 */
export const SHELL_FIXTURES = [
	"design-system",
	"shell-tree",
	"example-controls",
	"example-twins",
	"panel-controls",
	"panel-groups",
] as const;
export type ShellFixture = (typeof SHELL_FIXTURES)[number];

/** What a composed page's data adds to a fixture's, for a preview with references (ADR-0180). */
export type ShellPatch = {
	/** The references by URL, which the page reads as it loads (ADR-0183). */
	references?: Array<RemoteReference>;
	frames?: Array<Omit<ShellData["frames"][number], "src">>;
};

declare module "vitest/browser" {
	interface BrowserCommands {
		/**
		 * Writes a fixture's shell page to `.output/shell/<name>.html`, with a frame per target (all
		 * seven unless `targets` names some) on a stub that answers every render, and returns the page.
		 * A `patch` gives the page references, and frames that come from them.
		 */
		ufShellFixture(
			name: ShellFixture,
			targets?: Array<string>,
			patch?: ShellPatch,
		): Promise<{ html: string }>;
		/** Emulates the system's colour scheme, as `prefers-color-scheme` reads it. */
		ufShellColorScheme(scheme: "light" | "dark"): Promise<void>;
	}
}

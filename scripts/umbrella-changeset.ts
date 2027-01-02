import { globSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Gives `@uxfront/unframework` at least a minor in every release, so its version names the release
// and its changelog page. `pnpm version-packages`, which the release workflow runs, calls it before
// `changeset version`: it writes one changeset, which that command then consumes with the others.
import { readChangesets } from "@changesets/read";

const UMBRELLA = "@uxfront/unframework";

/** The id of the changeset this script writes: its file name in `.changeset/`. */
const CHANGESET_ID = "umbrella-release";

export type Changeset = Awaited<ReturnType<typeof readChangesets>>[number];
export type Bump = Changeset["releases"][number]["type"];

/** Weakest first. */
const BUMPS: ReadonlyArray<Bump> = ["none", "patch", "minor", "major"];

export interface Manifest {
	name: string;
	version: string;
	private?: boolean;
}

function strongest(bumps: Array<Bump>): Bump {
	return BUMPS.findLast((bump) => bumps.includes(bump)) ?? "none";
}

/**
 * The changeset the umbrella needs on top of the pending ones, or undefined when they bump no
 * public package, or already bump the umbrella enough.
 */
export function umbrellaChangeset(
	pending: ReadonlyArray<Changeset>,
	manifests: ReadonlyArray<Manifest>,
): string | undefined {
	const umbrella = manifests.find(({ name }) => name === UMBRELLA);
	if (!umbrella) {
		throw new Error(`No package in packages/ is named ${UMBRELLA}.`);
	}
	const publicNames = new Set(
		manifests.filter((manifest) => !manifest.private).map(({ name }) => name),
	);
	const releases = pending
		.flatMap((changeset) => changeset.releases)
		.filter(({ name, type }) => type !== "none" && publicNames.has(name));
	if (releases.length === 0) {
		return undefined;
	}
	// At 0.x a major would release 1.0.0, which is only ever a deliberate choice.
	const followsMajors = !umbrella.version.startsWith("0.");
	const bump =
		followsMajors && strongest(releases.map(({ type }) => type)) === "major" ? "major" : "minor";
	const current = strongest(
		releases.filter(({ name }) => name === UMBRELLA).map(({ type }) => type),
	);
	if (BUMPS.indexOf(current) >= BUMPS.indexOf(bump)) {
		return undefined;
	}
	const changed = [...new Set(releases.map(({ name }) => `\`${name}\``))].sort().join(", ");
	return `---\n"${UMBRELLA}": ${bump}\n---\n\nPackages changed in this release: ${changed}.\n`;
}

/** Writes the umbrella's changeset into the repository at `root`, when it needs one. */
export async function writeUmbrellaChangeset(root: string): Promise<void> {
	const pending = await readChangesets(root);
	const manifests = globSync("packages/*/package.json", { cwd: root }).map((path): Manifest =>
		JSON.parse(readFileSync(join(root, path), "utf8")),
	);
	const changeset = umbrellaChangeset(pending, manifests);
	if (changeset !== undefined) {
		writeFileSync(join(root, ".changeset", `${CHANGESET_ID}.md`), changeset);
	}
}

if (import.meta.main) {
	await writeUmbrellaChangeset(join(import.meta.dirname, ".."));
}

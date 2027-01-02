// Every release moves `@uxfront/unframework` by at least a minor. The rule is tested on its own, then
// with the real `changeset version` on a small workspace.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { umbrellaChangeset, writeUmbrellaChangeset } from "../../../scripts/umbrella-changeset.ts";
import type { Bump } from "../../../scripts/umbrella-changeset.ts";
import { root as repository } from "./workspace.ts";

const UMBRELLA = "@uxfront/unframework";
const CLI = "@unframework.dev/cli";
const TESTING = "@unframework.dev/testing";
const PRIVATE = "@unframework.dev/draft";

let root: string;

function write(path: string, contents: string): void {
	const file = join(root, path);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, contents);
}

function writePackage(directory: string, manifest: Record<string, unknown>): void {
	write(`packages/${directory}/package.json`, JSON.stringify(manifest));
}

/** A pending changeset, from its `package: bump` lines. */
function change(id: string, releases: Record<string, string>): void {
	const lines = Object.entries(releases).map(([name, bump]) => `"${name}": ${bump}`);
	write(`.changeset/${id}.md`, `---\n${lines.join("\n")}\n---\n\nChange ${id}.\n`);
}

function changesetVersion(): void {
	execFileSync(join(repository, "node_modules/.bin/changeset"), ["version"], {
		cwd: root,
		stdio: "pipe",
	});
}

function version(directory: string): unknown {
	const manifest = readFileSync(join(root, `packages/${directory}/package.json`), "utf8");
	return (JSON.parse(manifest) as Record<string, unknown>).version;
}

function changelog(directory: string): string {
	return readFileSync(join(root, `packages/${directory}/CHANGELOG.md`), "utf8");
}

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), "uf-umbrella-"));
	execFileSync("git", ["init", "--quiet"], { cwd: root });
	write("package.json", JSON.stringify({ name: "fixture", private: true }));
	write("pnpm-workspace.yaml", 'packages:\n  - "packages/*"\n');
	write(".changeset/config.json", readFileSync(join(repository, ".changeset/config.json"), "utf8"));
	writePackage("unframework", {
		name: UMBRELLA,
		version: "0.12.5",
		dependencies: { [CLI]: "workspace:*" },
		peerDependencies: { [TESTING]: "workspace:*" },
	});
	writePackage("cli", { name: CLI, version: "0.5.7" });
	writePackage("testing", { name: TESTING, version: "0.5.0" });
});

afterEach(() => {
	rmSync(root, { recursive: true, force: true });
});

/** The bump the script adds for `name: bump` releases, each in a changeset of its own. */
function added(umbrella: string, ...releases: Array<[string, Bump]>): string | undefined {
	const changeset = umbrellaChangeset(
		releases.map(([name, type], index) => ({
			id: String(index),
			summary: "",
			releases: [{ name, type }],
		})),
		[
			{ name: UMBRELLA, version: umbrella },
			{ name: CLI, version: "0.5.7" },
			{ name: TESTING, version: "0.5.0" },
			{ name: PRIVATE, version: "0.0.0", private: true },
		],
	);
	return changeset && /^"@uxfront\/unframework": (\w+)$/m.exec(changeset)?.[1];
}

describe("the bump the script adds", () => {
	it.each<[string, Bump, string]>([
		["0.12.5", "patch", "minor"],
		["0.12.5", "minor", "minor"],
		["0.12.5", "major", "minor"],
		["1.2.3", "patch", "minor"],
		["1.2.3", "minor", "minor"],
		["1.2.3", "major", "major"],
	])("at %s, for a %s of another public package, is a %s", (umbrella, bump, expected) => {
		expect(added(umbrella, [CLI, bump])).toBe(expected);
	});

	it("follows the strongest of several changesets", () => {
		expect(added("1.2.3", [CLI, "major"], [TESTING, "patch"])).toBe("major");
	});

	it("tops up a changeset that gives the umbrella less", () => {
		expect(added("0.12.5", [UMBRELLA, "patch"])).toBe("minor");
		expect(added("1.2.3", [UMBRELLA, "minor"], [CLI, "major"])).toBe("major");
	});

	it("is none when a changeset gives the umbrella as much or more", () => {
		expect(added("0.12.5", [UMBRELLA, "minor"], [CLI, "major"])).toBeUndefined();
		expect(added("0.12.5", [UMBRELLA, "major"], [CLI, "patch"])).toBeUndefined();
		expect(added("1.2.3", [UMBRELLA, "major"], [CLI, "major"])).toBeUndefined();
	});

	it("is none when no changeset bumps a public package", () => {
		expect(added("0.12.5")).toBeUndefined();
		expect(added("0.12.5", [PRIVATE, "minor"], [CLI, "none"])).toBeUndefined();
	});
});

it("fails when no package is the umbrella", () => {
	expect(() => umbrellaChangeset([], [{ name: CLI, version: "0.5.7" }])).toThrow(UMBRELLA);
});

describe("changeset version, after the script", () => {
	it("bumps the umbrella once and leaves the other packages' versions alone", async () => {
		change("one", { [UMBRELLA]: "patch", [CLI]: "major" });
		change("two", { [CLI]: "patch" });
		await writeUmbrellaChangeset(root);
		changesetVersion();
		expect(version("unframework")).toBe("0.13.0");
		expect(version("cli")).toBe("1.0.0");
		expect(version("testing")).toBe("0.5.0");
		expect(changelog("unframework")).toContain("Change one.");
		expect(changelog("unframework")).toContain(
			`Packages changed in this release: \`${CLI}\`, \`${UMBRELLA}\`.`,
		);
	});

	it("gives the same result when the script runs twice", async () => {
		change("one", { [TESTING]: "patch" });
		await writeUmbrellaChangeset(root);
		await writeUmbrellaChangeset(root);
		changesetVersion();
		expect(version("unframework")).toBe("0.13.0");
		expect(changelog("unframework")).toContain(`Packages changed in this release: \`${TESTING}\`.`);
	});
});

it("writes nothing with no pending changeset", async () => {
	await writeUmbrellaChangeset(root);
	expect(existsSync(join(root, ".changeset/umbrella-release.md"))).toBe(false);
});

it("runs in the release workflow, before changeset version", () => {
	const workflow = readFileSync(join(repository, ".github/workflows/changesets.yml"), "utf8");
	const { scripts } = JSON.parse(readFileSync(join(repository, "package.json"), "utf8"));
	expect(workflow).toMatch(/^ {6}version-script: pnpm run version-packages$/m);
	expect(scripts["version-packages"]).toBe(
		"node scripts/umbrella-changeset.ts && changeset version",
	);
});

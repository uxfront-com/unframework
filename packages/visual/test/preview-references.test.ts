// A static preview that shows other built previews (ADR-0180): which references a build applies, a
// page composed from copied previews and from previews on other origins, a source that goes down,
// and every index and path the build refuses. The two sources are built once, for the whole file.
// The rules on indexes run on hand-written ones, served or on disk, so they build nothing.
import {
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import type { RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import type { Browser, Page } from "playwright";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import { buildPreview } from "../src/preview/build.ts";
import type { BuildPreviewOptions } from "../src/preview/build.ts";
import { preview } from "../src/preview/command.ts";
import type { PreviewIndex } from "../src/preview/preview-index.ts";
import { readPreviewIndex } from "../src/preview/preview-index.ts";
import { allowsShell } from "../src/preview/shells.ts";

const ROOT = fileURLToPath(new URL("fixtures/references", import.meta.url));
const SITES = realpathSync(mkdtempSync(join(tmpdir(), "uf-references-")));
const TYPES: Record<string, string> = {
	".html": "text/html",
	".js": "text/javascript",
	".css": "text/css",
	".json": "application/json",
};

/** A server on a free port, which it holds until `stop`. */
interface Host {
	origin: string;
	/** Answers with another handler from now on. */
	serve(handler: RequestListener): void;
	stop(): Promise<void>;
}

/** Opens a server on a free port, or fails with why it can't. */
async function openHost(handler: RequestListener): Promise<Host> {
	let current = handler;
	const server = createServer((request, response) => current(request, response));
	await new Promise<void>((done, fail) => {
		server.once("error", fail);
		server.listen(0, "127.0.0.1", done);
	});
	return {
		origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
		serve: (next) => {
			current = next;
		},
		stop: () =>
			new Promise((done) => {
				server.close(() => done());
				server.closeAllConnections();
			}),
	};
}

const hosts = new Set<Host>();

/** Opens a server for one test, closed after it. */
async function listen(handler: RequestListener): Promise<Host> {
	const host = await openHost(handler);
	hosts.add(host);
	return host;
}

/**
 * A host that is down: it drops each connection with no answer. It holds its port, since another
 * process could take a freed one and answer there.
 */
const down: RequestListener = (request) => void request.socket.destroy();

/** A static host: each file of a directory at its path, and 404 for anything else. */
const files =
	(dir: string): RequestListener =>
	(request, response) => {
		const { pathname } = new URL(request.url ?? "/", "http://host");
		const file = normalize(join(dir, pathname.endsWith("/") ? `${pathname}index.html` : pathname));
		if (!existsSync(file)) {
			response.writeHead(404).end();
			return;
		}
		response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "text/plain" });
		response.end(readFileSync(file));
	};

const EMPTY: PreviewIndex = {
	version: 1,
	shells: [],
	targets: [{ target: "react", frame: "react/frame.html" }],
	examples: [],
	components: [],
};

const example = (id: string, title: string, order?: number): PreviewIndex["examples"][number] => ({
	key: `example:${id}`,
	id,
	category: ["Examples"],
	title,
	...(order === undefined ? {} : { order }),
	controls: [],
});

/** Writes files under a new directory, and gives it. */
function directory(contents: Record<string, string>): string {
	const root = realpathSync(mkdtempSync(join(tmpdir(), "uf-reference-")));
	for (const [path, text] of Object.entries(contents)) {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), text);
	}
	return root;
}

/** A project with nothing of its own, and a hand-written preview on disk. */
const shellProject = () => directory({ "unframework.config.ts": "export default {};\n" });
const written = (index: unknown) =>
	directory({ "preview.json": JSON.stringify(index), "react/frame.html": "<p>react</p>" });

const shellData = (site: string) =>
	JSON.parse(
		/id="uf-preview-data">(.*?)<\/script>/s.exec(
			readFileSync(join(site, "index.html"), "utf8"),
		)![1]!,
	) as {
		frames: Array<Record<string, unknown>>;
		examples: Array<{ id: string; title: string }>;
		components: Array<{ id: string }>;
		references?: Array<{ name: string; message?: string }>;
	};

const status = (page: Page, target: string) =>
	page.locator(`figure[data-target="${target}"] output`);
const problems = (page: Page) => page.locator("[data-uf-references]");

let browser: Browser;
/** The page the sources let drive them. It holds its port for the whole file. */
let shell: Host;

/** Builds the fixture into `<SITES>/<name>`. */
const build = (name: string, options: Partial<BuildPreviewOptions> = {}) =>
	buildPreview({ root: ROOT, out: join(SITES, name), ...options });

beforeAll(async () => {
	shell = await openHost(down);
	process.env.UF_REFERENCES_SITES = SITES;
	process.env.UF_REFERENCES_SHELL = shell.origin;
	browser = await chromium.launch();
});

afterAll(async () => {
	delete process.env.UF_REFERENCES_SITES;
	delete process.env.UF_REFERENCES_SHELL;
	await browser?.close();
	await shell?.stop();
});

afterEach(async () => {
	await Promise.all([...hosts].map((host) => host.stop()));
	hosts.clear();
	shell.serve(down);
});

describe("which references a build applies", { timeout: 180_000 }, () => {
	it("builds a target with none of the config's, into a directory one of them names", async () => {
		for (const target of ["react", "vue"] as const) {
			const built = await build(target, { targets: [target] });
			expect(built).toMatchObject({ targets: [target], references: [], unavailable: [] });
			expect(readdirSync(join(SITES, target)).toSorted()).toEqual([
				".unframework-preview",
				"embed.html",
				"index.html",
				"preview.json",
				target,
			]);
		}
		// Again, now that both exist.
		expect((await build("react", { targets: ["react"] })).references).toEqual([]);
		expect(shellData(join(SITES, "react"))).not.toHaveProperty("references");
	});

	it("publishes an index with its targets, its entries and its shells, and no path", () => {
		const text = readFileSync(join(SITES, "vue/preview.json"), "utf8");
		const index = readPreviewIndex(text) as PreviewIndex;
		expect(index).toEqual({
			version: 1,
			shells: [shell.origin],
			targets: [{ target: "vue", frame: "vue/frame.html" }],
			examples: [
				expect.objectContaining({ id: "examples/Tags", description: "A tag at its defaults." }),
			],
			components: [expect.objectContaining({ id: "src/Tag", name: "Tag" })],
		});
		expect(text).not.toContain(ROOT);
	});

	it("builds only the page with --references-only, from the config's or from the ones given", async () => {
		expect(await build("composed", { referencesOnly: true })).toMatchObject({
			targets: [],
			references: ["react", "vue"],
		});
		expect(readdirSync(join(SITES, "composed")).toSorted()).toEqual([
			".unframework-preview",
			"embed.html",
			"index.html",
			"preview.json",
			"references",
		]);
		const given = { vue: join(SITES, "vue") };
		expect(await build("given", { referencesOnly: true, references: given })).toMatchObject({
			targets: [],
			references: ["vue"],
		});
	});

	it("builds the project's targets beside the ones given, or beside the config's", async () => {
		const given = { vue: join(SITES, "vue") };
		expect(await build("one", { targets: ["react"], references: given })).toMatchObject({
			targets: ["react"],
			references: ["vue"],
		});
		expect(shellData(join(SITES, "one")).frames).toEqual([
			{ target: "react", src: "./react/frame.html" },
			{ target: "vue", src: "./references/vue/vue/frame.html" },
		]);
		expect(await build("all", { references: given })).toMatchObject({
			targets: ["react", "vue"],
			references: ["vue"],
		});
		expect(await build("config")).toMatchObject({
			targets: ["react", "vue"],
			references: ["react", "vue"],
		});
		// Two frames of one target say which preview each comes from.
		expect(shellData(join(SITES, "config")).frames.map(({ label }) => label)).toEqual([
			undefined,
			undefined,
			"react · react",
			"vue · vue",
		]);
		// Its index has its own targets, never its references'.
		const index = readPreviewIndex(readFileSync(join(SITES, "one/preview.json"), "utf8"));
		expect((index as PreviewIndex).targets).toEqual([
			{ target: "react", frame: "react/frame.html" },
		]);
	});

	it("refuses --references-only with a target, or with no reference", async () => {
		await expect(build("no", { referencesOnly: true, targets: ["react"] })).rejects.toThrow(
			"--references-only builds none of the project's targets",
		);
		await expect(build("no", { referencesOnly: true, references: {} })).rejects.toThrow(
			"--references-only needs a reference",
		);
		expect(existsSync(join(SITES, "no"))).toBe(false);
	});
});

describe("a composed page", { timeout: 180_000 }, () => {
	it("renders copied previews from its own origin, and opens their embeds", async () => {
		const site = await listen(files(join(SITES, "composed")));
		const page = await browser.newPage();
		await page.goto(`${site.origin}/`);
		for (const target of ["react", "vue"]) {
			await expect.poll(() => status(page, target).textContent()).toBe("rendered");
		}
		await expect(problems(page).isHidden()).resolves.toBe(true);
		// A control reaches both.
		await page.locator('nav [data-entry="component:src/Tag"]').click();
		await page.getByRole("radio", { name: "warn" }).check();
		for (const target of ["react", "vue"]) {
			await page
				.frameLocator(`figure[data-target="${target}"] iframe`)
				.locator('[data-tone="warn"]')
				.waitFor();
		}
		await page.goto(`${site.origin}/embed.html?example=examples/Tags&target=vue`);
		await page.getByText("Tag").waitFor();
		expect(new URL(page.url()).pathname).toBe("/references/vue/vue/frame.html");
		await page.close();
	});

	it("renders previews on other origins that list it, and names one that goes down", async () => {
		const react = await listen(files(join(SITES, "react")));
		const vue = await listen(files(join(SITES, "vue")));
		const built = await build("by-url", {
			referencesOnly: true,
			references: { react: react.origin, vue: vue.origin },
		});
		expect(built).toMatchObject({ references: ["react", "vue"], unavailable: [] });
		expect(existsSync(join(SITES, "by-url/references"))).toBe(false);
		shell.serve(files(join(SITES, "by-url")));
		const page = await browser.newPage();
		await page.goto(`${shell.origin}/`);
		for (const target of ["react", "vue"]) {
			await expect.poll(() => status(page, target).textContent()).toBe("rendered");
		}
		await expect(problems(page).isHidden()).resolves.toBe(true);

		// The embed goes on to the reference's own, which is public, with every parameter.
		await page.goto(`${shell.origin}/embed.html?example=examples/Tags&target=vue&controls=bottom`);
		await page.getByText("Tag", { exact: true }).first().waitFor();
		expect(page.url()).toBe(`${vue.origin}/vue/frame.html?example=examples%2FTags&controls=bottom`);

		vue.serve(down);
		await page.clock.install();
		await page.goto(`${shell.origin}/`);
		await expect.poll(() => status(page, "react").textContent()).toBe("rendered");
		await expect(problems(page).isHidden()).resolves.toBe(true);
		await page.clock.fastForward(30_000);
		await expect(problems(page).textContent()).resolves.toBe(
			`The reference "vue" at ${vue.origin}/ isn't answering, so nothing shows for vue.`,
		);
		await expect(status(page, "vue").textContent()).resolves.toBe("no answer");
		await expect(status(page, "react").textContent()).resolves.toBe("rendered");
		await page.close();
	});

	it("says which origin to add when a preview doesn't list the page's, and drives nothing", async () => {
		const vue = await listen(files(join(SITES, "vue")));
		await build("unlisted", { referencesOnly: true, references: { vue: vue.origin } });
		const site = await listen(files(join(SITES, "unlisted")));
		const page = await browser.newPage();
		await page.goto(`${site.origin}/`);
		await expect(problems(page).textContent()).resolves.toBe(
			`The reference "vue" at ${vue.origin}/ doesn't let this page show it: add "${site.origin}" to preview.shells in that preview's unframework.config.ts, and build it again.`,
		);
		const frame = page.frameLocator('figure[data-target="vue"] iframe');
		await frame.getByText("This page is a frame of unframework preview").waitFor();
		await expect(status(page, "vue").textContent()).resolves.toBe("no answer");
		await page.close();
	});

	it("answers the origins its own project lists on a copied frame, never those the source does", async () => {
		// Each host's page frames the copied Vue frame, names itself its shell and asks for a render.
		const framing: RequestListener = (_request, response) => {
			response.writeHead(200, { "content-type": "text/html" });
			response.end(`<!doctype html><script>
					window.received = [];
					addEventListener("message", (event) => {
						received.push(event.data.kind);
						if (event.data.kind === "ready") {
							const render = { ...event.data, kind: "render", seq: 1, entry: "component:src/Tag", props: {} };
							event.source.postMessage(render, "*");
						}
					});
				</script><iframe></iframe>`);
		};
		const receives = async (host: Host, site: Host): Promise<Array<unknown>> => {
			const page = await browser.newPage();
			await page.goto(host.origin);
			const src = `${site.origin}/references/vue/vue/frame.html?shell=${host.origin}`;
			await page.locator("iframe").evaluate((frame, url) => {
				(frame as HTMLIFrameElement).src = url;
			}, src);
			await page
				.frameLocator("iframe")
				.getByText(/^Tag$|This page is a frame/)
				.waitFor();
			// A refused frame listens to nothing, so a render would have answered by now.
			await page.waitForTimeout(500);
			const received = await page.evaluate(
				() => (window as unknown as { received: Array<unknown> }).received,
			);
			await page.close();
			return received;
		};
		const references = { vue: join(SITES, "vue") };
		shell.serve(framing);
		expect(readFileSync(join(SITES, "vue/vue/frame.html"), "utf8")).toContain(shell.origin);

		const none = shellProject();
		await buildPreview({ root: none, out: "site", references });
		for (const file of readdirSync(join(none, "site"), { recursive: true, withFileTypes: true })) {
			if (file.isFile()) {
				const text = readFileSync(join(file.parentPath, file.name), "utf8");
				expect(text.includes(shell.origin), file.name).toBe(false);
			}
		}
		const closed = await listen(files(join(none, "site")));
		await expect(receives(shell, closed)).resolves.toEqual([]);

		const listed = await listen(framing);
		const some = directory({
			"unframework.config.ts": `export default { preview: { shells: ["${listed.origin}"] } };\n`,
		});
		await buildPreview({ root: some, out: "site", references });
		const open = await listen(files(join(some, "site")));
		await expect(receives(listed, open)).resolves.toEqual(["ready", "rendered"]);
		await expect(receives(shell, open)).resolves.toEqual([]);
	});

	it("shows the others when a reference is down as it builds, and says so on stderr", async () => {
		const vue = await listen(down);
		const stdout: Array<string> = [];
		const stderr: Array<string> = [];
		const out = join(SITES, "down");
		const code = await preview(
			[
				"build",
				"--references-only",
				`--reference=vue=${vue.origin}`,
				"--reference",
				`react=${join(SITES, "react")}`,
				"--out",
				out,
			],
			{ cwd: ROOT, stdout: (text) => stdout.push(text), stderr: (text) => stderr.push(text) },
		);
		const message = `The reference "vue" at ${vue.origin}/ couldn't be reached (UND_ERR_SOCKET) when this page was built: build this page again once it answers.`;
		expect(code).toBe(0);
		expect(stderr).toEqual([`unframework preview build: warning: ${message}\n`]);
		expect(stdout).toEqual([`unframework preview build: ${out} (references: react)\n`]);
		const site = await listen(files(out));
		const page = await browser.newPage();
		await page.goto(`${site.origin}/`);
		await expect.poll(() => status(page, "react").textContent()).toBe("rendered");
		await expect(problems(page).textContent()).resolves.toBe(message);
		await page.close();
	});
});

describe("the served preview", { timeout: 120_000 }, () => {
	it("says that only a build shows the config's references", async () => {
		const stderr: Array<string> = [];
		const io = { cwd: ROOT, stdout: () => undefined, stderr: (text: string) => stderr.push(text) };
		await expect(preview(["--target", "react"], io, Promise.resolve())).resolves.toBe(0);
		expect(stderr).toEqual([
			"unframework preview: only preview build shows the references in preview.references.\n",
		]);
	});
});

describe("copying a preview", () => {
	it("writes files where the source has links, which the site's host wouldn't have", async () => {
		const real = directory({ "frame.html": "<p>react</p>", "deep/asset.js": "1" });
		const source = directory({ "preview.json": JSON.stringify(EMPTY) });
		symlinkSync(join(real, "deep/asset.js"), join(real, "linked.js"));
		symlinkSync(real, join(source, "react"));
		const root = shellProject();
		await buildPreview({ root, out: "site", references: { linked: source } });
		const copied = join(root, "site/references/linked/react");
		for (const [path, isDirectory] of [
			["", true],
			["frame.html", false],
			["deep/asset.js", false],
			["linked.js", false],
		] as const) {
			const stats = lstatSync(join(copied, path));
			expect(stats.isSymbolicLink(), path).toBe(false);
			expect(stats.isDirectory(), path).toBe(isDirectory);
		}
	});
});

describe("joining previews", () => {
	it("lists each entry once, sorted as one project's, with what each frame lacks", async () => {
		const component = (id: string, name: string) => ({
			key: `component:${id}`,
			id,
			name,
			controls: [],
			uncontrolled: [],
		});
		const root = shellProject();
		await buildPreview({
			root,
			references: {
				one: written({
					...EMPTY,
					examples: [example("b", "Beta"), example("z", "Zeta", 1)],
					components: [component("src/a", "First")],
				}),
				two: written({
					...EMPTY,
					examples: [example("a", "Alpha"), example("b", "Other")],
					components: [component("src/a-b", "AB"), component("src/a", "Second")],
				}),
			},
		});
		const site = join(root, ".unframework/preview");
		const data = shellData(site);
		expect(data.examples.map(({ title }) => title)).toEqual(["Zeta", "Alpha", "Beta"]);
		// By file name, as one project's: `src/a-b.uf.tsx` comes before `src/a.uf.tsx`.
		expect(data.components).toMatchObject([
			{ id: "src/a-b", name: "AB" },
			{ id: "src/a", name: "First" },
		]);
		expect(data.frames).toEqual([
			{
				target: "react",
				src: "./references/one/react/frame.html",
				label: "react · one",
				entries: ["example:b", "example:z", "component:src/a"],
			},
			{
				target: "react",
				src: "./references/two/react/frame.html",
				label: "react · two",
				entries: ["example:a", "example:b", "component:src/a-b", "component:src/a"],
			},
		]);
		// The embed of an example only the second has opens there.
		const server = await listen(files(site));
		const page = await browser.newPage();
		await page.goto(`${server.origin}/embed.html?example=a&target=react`);
		await expect.poll(() => new URL(page.url()).pathname).toBe("/references/two/react/frame.html");
		await page.close();
	});
});

describe("a reference that can't be used", () => {
	const composed = { ...EMPTY, targets: [] };
	const indexes: Array<[string, string, string]> = [
		["HTML", "<!doctype html><title>Sign in</title>", "has no valid preview.json"],
		["no version", JSON.stringify({ ...EMPTY, version: undefined }), "has no valid preview.json"],
		["a null", "null", "has no valid preview.json"],
		[
			"a newer version",
			JSON.stringify({ version: 2 }),
			"it is newer, so update Unframework in this project",
		],
		[
			"an older version",
			JSON.stringify({ version: 0 }),
			"it is older, so build that preview again",
		],
		["no target", JSON.stringify(composed), "has no target of its own, only references"],
		...[
			"https://evil.example/frame.html",
			"//evil.example/frame.html",
			"../frame.html",
			"react/../../frame.html",
			"react/frame.html?shell=x",
			"react/other.html",
			"frame.html",
		].map((frame): [string, string, string] => [
			`the frame ${frame}`,
			JSON.stringify({ ...EMPTY, targets: [{ target: "react", frame }] }),
			"has no valid preview.json",
		]),
		...[
			{ shells: "*" },
			{ examples: {} },
			{ examples: [{ ...example("a", "A"), key: "component:a" }] },
			{ examples: [{ ...example("a", "A"), order: "1" }] },
			{ examples: [{ ...example("a", "A"), controls: [{}] }] },
			{ components: [{ key: "component:a", id: "a", name: 1, controls: [], uncontrolled: [] }] },
			{
				components: [
					{
						key: "component:a",
						id: "a",
						name: "A",
						controls: [{ name: "p", optional: true, kind: "select", initial: "x" }],
						uncontrolled: [],
					},
				],
			},
		].map((part): [string, string, string] => [
			JSON.stringify(part).slice(0, 60),
			JSON.stringify({ ...EMPTY, ...part }),
			"has no valid preview.json",
		]),
	];

	it.each(indexes)("refuses an index with %s, by path and by URL", async (_name, text, problem) => {
		const root = shellProject();
		const path = directory({ "preview.json": text, "react/frame.html": "" });
		const out = join(root, "out");
		await expect(buildPreview({ root, out, references: { bad: path } })).rejects.toThrow(
			`The reference "bad" at ${path} ${problem === "has no valid preview.json" ? problem : ""}`,
		);
		await expect(buildPreview({ root, out, references: { bad: path } })).rejects.toThrow(problem);
		expect(existsSync(out)).toBe(false);

		// By URL, the others still show.
		const host = await listen((_request, response) => response.end(text));
		const good = written({ ...EMPTY, examples: [example("a", "A")] });
		const built = await buildPreview({ root, out, references: { bad: host.origin, good } });
		expect(built.references).toEqual(["good"]);
		expect(built.unavailable).toMatchObject([{ name: "bad", url: `${host.origin}/` }]);
		expect(built.unavailable[0]!.message).toContain(problem);
		expect(shellData(out).references).toEqual(built.unavailable);
	});

	it("says what a host answered, and fails when nothing is left to show", async () => {
		const root = shellProject();
		const missing = await listen((_request, response) => response.writeHead(404).end());
		const broken = await listen((_request, response) => response.writeHead(503).end());
		const building = buildPreview({
			root,
			references: { missing: missing.origin, broken: broken.origin },
		});
		await expect(building).rejects.toThrow(/Nothing to preview: no reference can be used/);
		await expect(building).rejects.toThrow(/"missing" at \S+ has no valid preview\.json/);
		await expect(building).rejects.toThrow(/"broken" at \S+ answered 503/);
		expect(existsSync(join(root, ".unframework"))).toBe(false);
	});

	it("gives up on a host that never ends its answer", { timeout: 30_000 }, async () => {
		const host = await listen((_request, response) => void response.write('{"version":1'));
		await expect(
			buildPreview({ root: shellProject(), references: { slow: host.origin } }),
		).rejects.toThrow(/"slow" at \S+ didn't answer within 10 seconds/);
	});

	it("frames a redirected reference where the redirect led", async () => {
		const index = JSON.stringify({ ...EMPTY, examples: [example("a", "A")] });
		const real = await listen((_request, response) => response.end(index));
		const old = await listen((request, response) =>
			response.writeHead(302, { location: `${real.origin}/new${request.url}` }).end(),
		);
		const root = shellProject();
		await buildPreview({ root, references: { moved: old.origin } });
		expect(shellData(join(root, ".unframework/preview")).frames).toMatchObject([
			{ src: `${real.origin}/new/react/frame.html` },
		]);
	});

	it("refuses a path that's missing, incomplete, or shares a directory with --out", async () => {
		const root = shellProject();
		const index = JSON.stringify(EMPTY);
		await expect(buildPreview({ root, references: { gone: "../nowhere-at-all" } })).rejects.toThrow(
			"doesn't exist: build that preview first",
		);
		await expect(
			buildPreview({ root, references: { half: directory({ "preview.json": index }) } }),
		).rejects.toThrow("lacks react/frame.html");
		const site = directory({
			".unframework-preview": "",
			"preview.json": index,
			"react/frame.html": "",
			"inside/preview.json": index,
			"inside/react/frame.html": "",
		});
		const link = join(root, "link");
		symlinkSync(site, link);
		for (const [out, path] of [
			[site, join(site, "inside")],
			[site, site],
			[join(site, "inside/new/site"), site],
			[site, join(link, "inside")],
			[link, site],
		] as const) {
			await expect(
				buildPreview({ root, out, references: { near: path } }),
				`${out} and ${path}`,
			).rejects.toThrow("overlap");
		}
		expect(existsSync(join(site, "inside/react/frame.html"))).toBe(true);
	});

	it("refuses a bad name or URL, and a target asked for in a project with nothing", async () => {
		const root = shellProject();
		for (const [name, value, problem] of [
			["../up", "x", "--reference ../up is not a reference's name"],
			["vue", "ftp://example.com", "--reference vue must be an `http:` or `https:` URL"],
		] as const) {
			await expect(buildPreview({ root, references: { [name]: value } })).rejects.toThrow(problem);
		}
		await expect(
			buildPreview({ root, targets: ["react"], references: { a: written(EMPTY) } }),
		).rejects.toThrow("Nothing to preview under");
	});
});

describe("allowsShell", () => {
	it("takes an exact origin or a subdomain of a wildcard, and nothing that isn't an origin", () => {
		const shells = ["https://preview.example.com", "https://*.example.org"];
		for (const origin of [
			"https://preview.example.com",
			"https://a.example.org",
			"https://a.b.example.org",
		]) {
			expect(allowsShell(shells, origin), origin).toBe(true);
		}
		for (const origin of [
			"",
			"null",
			"http://preview.example.com",
			"https://preview.example.com:8443",
			"https://preview.example.com/",
			"https://example.org",
			"http://a.example.org",
			"https://a.example.org:8443",
			"https://evilexample.org",
			"https://a.example.org.evil.com",
			"https://evil.com/.example.org",
			"https://evil.com?.example.org",
			"https://evil.com#.example.org",
			"https://x@a.example.org",
		]) {
			expect(allowsShell(shells, origin), origin).toBe(false);
		}
		expect(allowsShell([], "https://preview.example.com")).toBe(false);
	});
});

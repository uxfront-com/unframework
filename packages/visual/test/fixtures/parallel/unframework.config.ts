// A project whose own plugin says when each target's build starts and ends, and in which process, in
// the file `UF_PARALLEL_LOG` names (ADR-0182). `UF_PARALLEL_MODE` makes the Vue build misbehave once
// React's has started: it fails, is killed, or ends with no answer, while React's never ends.
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const loadedWith = process.env.NODE_ENV;

// Read on each use: the test's process loads this file once, for every build in it.
const log = () => process.env.UF_PARALLEL_LOG!;
const recorded = () => (existsSync(log()) ? readFileSync(log(), "utf8") : "");
const record = (event: string, target: string) =>
	appendFileSync(log(), `${event} ${target} ${process.pid} ${loadedWith}\n`);
const wait = (ms: number) =>
	new Promise<void>((done) => {
		setTimeout(done, ms);
	});

export default {
	targets: ["react", "vue", "svelte"],
	// Vue's compiler stack needs TypeScript 6, which the workspace keeps in its toolchain.
	package: { resolveFrom: { vue: "../../../../../tests/toolchains/vue" } },
	get preview() {
		const limit = process.env.UF_PARALLEL_CONCURRENCY;
		return limit ? { concurrency: Number(limit) } : {};
	},
	vite: ({ target }: { target: string }) => ({
		plugins: [
			{
				name: "uf-parallel",
				async buildStart() {
					const mode = process.env.UF_PARALLEL_MODE;
					record("start", target);
					if (mode === "print") {
						console.log("one\n\ntwo é");
						console.error("to stderr");
						process.stdout.write("no line break");
						// A plugin's own message is not the worker's answer.
						process.send?.({ hello: target });
					} else if (mode && target === "react") {
						await wait(600_000);
					} else if (mode && target === "vue") {
						while (!recorded().includes("start react")) {
							await wait(20);
						}
						if (mode === "throw") {
							throw new Error("the probe broke\nin two lines");
						}
						if (mode === "kill") {
							process.kill(process.pid, "SIGKILL");
						}
						process.exit(0);
					}
				},
				closeBundle() {
					record("end", target);
				},
			},
		],
	}),
};

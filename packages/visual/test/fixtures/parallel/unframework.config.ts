// A project whose own plugin says when each target's build starts and ends, and in which process, in
// the file `UF_PARALLEL_LOG` names (ADR-0182). `UF_PARALLEL_MODE` makes the builds misbehave:
// - `throw`, `kill`, `exit` and `helper`: once React's has started, Vue's fails, is killed, ends with
//   no answer, or fails while a process that React's plugin started holds React's output. React's
//   never ends.
// - `wait`: none ends, and each process records its own exit.
// - `exit-code` and `crash`: Vue's is built, then its plugin sets an exit code, or throws once the
//   process has answered.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const loadedWith = process.env.NODE_ENV;

// Read on each use: the test's process loads this file once, for every build in it.
const log = () => process.env.UF_PARALLEL_LOG!;
const recorded = () => (existsSync(log()) ? readFileSync(log(), "utf8") : "");
const record = (event: string, target: string, pid = process.pid) =>
	appendFileSync(log(), `${event} ${target} ${pid} ${loadedWith}\n`);
const wait = (ms: number) =>
	new Promise<void>((done) => {
		setTimeout(done, ms);
	});
const FOREVER = 600_000;
const FAILS = new Set(["throw", "kill", "exit", "helper"]);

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
					} else if (mode === "wait") {
						process.once("exit", () => record("exit", target));
						await wait(FOREVER);
					} else if (FAILS.has(mode!) && target === "react") {
						if (mode === "helper") {
							const helper = spawn(process.execPath, ["-e", `setTimeout(() => {}, ${FOREVER})`], {
								stdio: "inherit",
							});
							record("helper", target, helper.pid);
						}
						await wait(FOREVER);
					} else if (FAILS.has(mode!) && target === "vue") {
						while (!recorded().includes(mode === "helper" ? "helper react" : "start react")) {
							await wait(20);
						}
						if (mode === "throw" || mode === "helper") {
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
					const mode = process.env.UF_PARALLEL_MODE;
					if (mode === "exit-code" && target === "vue") {
						process.exitCode = 1;
					}
					if (mode === "crash" && target === "vue") {
						// Emitted once the process has nothing left to do, so after its answer.
						process.once("beforeExit", () => {
							throw new Error("the probe crashed");
						});
					}
				},
			},
		],
	}),
};

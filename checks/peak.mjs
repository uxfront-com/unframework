// peak.mjs <project dir> <site> [preview build options]: seconds and peak memory of one build, its whole process tree
// sampled 3 times a second. PSS on Linux, which counts a shared page once. RSS elsewhere, which counts it in each process
import { execFileSync, spawn } from "node:child_process";
import { openSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
const [dir, site, ...args] = process.argv.slice(2);
const out = resolve(site), log = openSync(`${out}.log`, "w"), start = Date.now();
const bin = "node_modules/@uxfront/unframework/bin/unframework.js";
const child = spawn(process.execPath, [bin, "preview", "build", "--out", out, ...args], { cwd: dir, stdio: ["ignore", log, log] });
const memory = (pid, rss) => {
	if (process.platform !== "linux") return rss;
	try { return Number(/^Pss:\s+(\d+)/m.exec(readFileSync(`/proc/${pid}/smaps_rollup`, "utf8"))[1]); } catch { return 0; }
};
let peak = 0, most = 0;
const poll = setInterval(() => {
	const rows = execFileSync("ps", ["-axo", "pid=,ppid=,rss="], { encoding: "utf8" }).trim().split("\n").map((row) => row.trim().split(/\s+/).map(Number));
	const tree = new Set([child.pid]);
	for (let size = 0; size !== tree.size; ) { size = tree.size; for (const [pid, parent] of rows) if (tree.has(parent)) tree.add(pid); }
	peak = Math.max(peak, rows.filter(([pid]) => tree.has(pid)).reduce((sum, [pid, , rss]) => sum + memory(pid, rss), 0));
	most = Math.max(most, tree.size);
}, 333);
child.on("exit", (code, signal) => { clearInterval(poll); console.log(`${args.join(" ") || "default"}: exit ${code ?? signal} ${((Date.now() - start) / 1000).toFixed(1)}s, peak ${(peak / 1048576).toFixed(2)} GB, ${most} processes`); });

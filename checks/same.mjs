// same.mjs <site> <site>: whether two built sites hold the same examples, targets, pages and code. Content hashes
// are masked, and so are the install folder's name and the id Qwik makes from it, and rules compare in any order, since Styleframe's utility order changes between two equal builds
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
const [a, b] = process.argv.slice(2);
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const mask = (s) => s.replace(/(Host_component|listenerQrl)_\w{11}/g, "$1_ID").replace(/\.pnpm\/[^/]+\//g, ".pnpm/DIR/").replace(/-[\w-]{8}(?=\.(?:js|css|json|svg|woff2?|png)\b)/g, "-HASH");
const embed = (d) => JSON.parse(/id="uf-embed-data">(.*?)<\/script>/s.exec(readFileSync(join(d, "embed.html"), "utf8"))[1]);
const read = (d) => { const m = new Map(); for (const f of walk(d)) { const k = mask(relative(d, f)); m.set(k, [...(m.get(k) ?? []), mask(readFileSync(f, "utf8")).split("}").sort().join("}")].sort()); } return m; };
for (const d of [a, b]) { const { examples, frames } = embed(d); console.log(`${examples.length} examples, ${frames.length} targets, ${frames.filter((f) => existsSync(join(d, f.src))).length} frame pages`); }
console.log(`embed.html ${readFileSync(join(a, "embed.html"), "utf8") === readFileSync(join(b, "embed.html"), "utf8") ? "identical" : "differs"}`);
const [x, y] = [read(a), read(b)];
const bad = [...new Set([...x.keys(), ...y.keys()])].filter((k) => JSON.stringify(x.get(k)) !== JSON.stringify(y.get(k)));
console.log(`${[...x.values()].flat().length} and ${[...y.values()].flat().length} files, ${bad.length} differ: ${bad.join(", ")}`);

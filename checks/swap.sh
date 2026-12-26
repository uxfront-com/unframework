#!/usr/bin/env bash
# swap.sh <unframework checkout> <inkline checkout>: installs the first's built packages in the second
set -euo pipefail
uf=$(cd "$1" && pwd); ink=$(cd "$2" && pwd); out=$(mktemp -d)
(cd "$uf" && pnpm exec turbo run build --filter='./packages/*' >/dev/null 2>&1 && pnpm -r --filter './packages/*' pack --pack-destination "$out" >/dev/null)
node - "$uf" "$ink" "$out" <<'N'
const fs = require("node:fs"), path = require("node:path");
const [uf, ink, out] = process.argv.slice(2);
const lines = fs.readdirSync(path.join(uf, "packages")).flatMap((dir) => {
	const file = path.join(uf, "packages", dir, "package.json");
	if (!fs.existsSync(file)) return [];
	const { name, version } = JSON.parse(fs.readFileSync(file, "utf8"));
	const tarball = path.join(out, `${name.replace("@", "").replace("/", "-")}-${version}.tgz`);
	return fs.existsSync(tarball) ? [`  "${name}": "file:${tarball}"`] : [];
});
const yaml = path.join(ink, "pnpm-workspace.yaml");
fs.writeFileSync(yaml, fs.readFileSync(yaml, "utf8").replace(/^overrides:\n/m, `overrides:\n${lines.join("\n")}\n`));
console.log(`${lines.length} packages swapped`);
N
(cd "$ink" && pnpm install --no-frozen-lockfile)

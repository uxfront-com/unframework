// The ways TypeScript 7 can fail to read a target's files through a content mapper (ADR-0173), for
// the tests of the targets that have one: each as a toolchain directory with that fault, and the
// error a type check must report for it.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAPPER = "broken-mapper";

/** A mapper that answers every request but the transform of a file. */
const FAILS_ON_A_FILE = `
let buffer = Buffer.alloc(0);
process.stdin.on("data", (chunk) => {
	buffer = Buffer.concat([buffer, chunk]);
	for (;;) {
		const header = /^Content-Length: (\\d+)[^]*?\\r\\n\\r\\n/i.exec(buffer.toString("latin1"));
		const end = header ? header[0].length + Number(header[1]) : Infinity;
		if (buffer.length < end) return;
		const { id, method } = JSON.parse(buffer.subarray(header[0].length, end).toString());
		buffer = buffer.subarray(end);
		if (id === undefined) continue;
		const answer =
			method === "transform"
				? { error: { code: -32603, message: "no transform" } }
				: { result: method === "initialize" ? { positionEncoding: "utf-16", diagnosticSource: "broken" } : {} };
		const body = JSON.stringify({ jsonrpc: "2.0", id, ...answer });
		process.stdout.write("Content-Length: " + Buffer.byteLength(body) + "\\r\\n\\r\\n" + body);
	}
});
`;

export interface MapperFault {
	fault: string;
	/** The error the type check must report. */
	code: string;
	/** Whether the tsconfig names a mapper. */
	configured: boolean;
	/** The installed mapper's program, for a mapper that is installed. */
	program?: string;
}

export const MAPPER_FAULTS: ReadonlyArray<MapperFault> = [
	{ fault: "is not installed", code: "TS18075", configured: true },
	{ fault: "crashes", code: "TS18099", configured: true, program: "process.exit(3);" },
	{ fault: "is not configured", code: "TS6054", configured: false },
	{ fault: "fails on a file", code: "TS18069", configured: true, program: FAILS_ON_A_FILE },
];

/**
 * Runs `check` with a toolchain directory that has `fault` in its mapper for `extension` files. It
 * sits inside the real `toolchainDir` and extends its tsconfig, so all else is as installed there.
 */
export async function withBrokenMapper<T>(
	toolchainDir: string,
	extension: string,
	{ configured, program }: MapperFault,
	check: (brokenToolchainDir: string) => Promise<T>,
): Promise<T> {
	mkdirSync(join(toolchainDir, ".uf-tmp"), { recursive: true });
	const directory = mkdtempSync(join(toolchainDir, ".uf-tmp", "broken-mapper-"));
	try {
		const contentMappers = configured ? [{ package: MAPPER, extensions: [extension] }] : [];
		writeFileSync(
			join(directory, "tsconfig.json"),
			JSON.stringify({ extends: "../../tsconfig.json", contentMappers }),
		);
		if (program !== undefined) {
			const installed = join(directory, "node_modules", MAPPER);
			mkdirSync(installed, { recursive: true });
			const contentMapper = { exec: ["node", "mapper.cjs"], compilerOptions: [] };
			writeFileSync(
				join(installed, "package.json"),
				JSON.stringify({ name: MAPPER, version: "1.0.0", typescript: { contentMapper } }),
			);
			writeFileSync(join(installed, "mapper.cjs"), program);
		}
		return await check(directory);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
}

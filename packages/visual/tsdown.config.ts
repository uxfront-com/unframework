import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
	entry: [
		"src/index.ts",
		"src/browser.ts",
		"src/cli.ts",
		"src/preview/frame.ts",
		// Started by URL from parallel.ts, so nothing imports it for the build to follow.
		"src/preview/target-worker.ts",
	],
	unbundle: true,
	platform: "node",
	dts: true,
	// `.js` and `.d.ts`, which publishConfig.exports name.
	fixedExtension: false,
});

export default config;

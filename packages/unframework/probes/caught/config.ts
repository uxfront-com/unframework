// What `defineConfig` catches as a project writes its `unframework.config.ts` (plan §8.1).
import { defineConfig } from "@uxfront/unframework/config";

export const unknownTarget = defineConfig({
	// @ts-expect-error TS2820 `reac` is not a built-in target
	targets: ["reac"],
});

export const pluginList = defineConfig({
	// @ts-expect-error TS2322 every server takes a fresh set of plugins, so the config comes from a function
	vite: [{ name: "engine" }],
});

export const pluginEntry = defineConfig({
	// @ts-expect-error TS2322 a plugin has a name
	vite: () => ({ plugins: [42] }),
});

export const referenceList = defineConfig({
	// @ts-expect-error TS2322 each reference has a name
	preview: { references: ["../vue-preview"] },
});

export const oneShell = defineConfig({
	// @ts-expect-error TS2322 the shells are a list of origins
	preview: { shells: "https://preview.example.com" },
});

export const concurrencyText = defineConfig({
	// @ts-expect-error TS2322 the concurrency is a number
	preview: { concurrency: "2" },
});

export const unknownFonts = defineConfig({
	// @ts-expect-error TS2322 the fonts are a list of family names
	liveFonts: "any",
});

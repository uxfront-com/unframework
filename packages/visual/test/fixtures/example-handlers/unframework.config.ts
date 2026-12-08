// The example handlers' fixture: every target with a client runtime, each compiler stack resolved
// from the workspace's toolchains, as the example controls' fixture does. Astro's static frame
// runs no client code, so it has no handler to run.
export default {
	targets: ["react", "vue", "svelte", "solid", "solid@2", "angular", "qwik"],
	package: {
		resolveFrom: {
			angular: "../../../../../tests/toolchains/angular",
			vue: "../../../../../tests/toolchains/vue",
			svelte: "../../../../../tests/toolchains/svelte",
			solid2: "../../../../../tests/toolchains/solid2",
		},
	},
};

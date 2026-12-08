// A project on every target whose examples start a checkbox mixed, a state only client code sets
// (`indeterminate` has no attribute): one declares `@requires interactivity`, one declares
// nothing and one misspells the capability, so only the first is excused on Astro.
export default {
	targets: ["react", "vue", "svelte", "solid", "angular", "qwik", "astro"],
	// Angular's compiler stack runs on TypeScript 6, which the workspace keeps in its toolchain.
	package: { resolveFrom: { angular: "../../../../../tests/toolchains/angular" } },
};

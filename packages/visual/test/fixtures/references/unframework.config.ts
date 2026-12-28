// A project whose own previews are composed (ADR-0180): its config references what each of its
// targets builds, and lets another origin's page drive them. The test gives both, since they hold a
// temporary directory and a port.
const { UF_REFERENCES_SITES: sites = ".", UF_REFERENCES_SHELL: shell } = process.env;

export default {
	targets: ["react", "vue"],
	// Vue's compiler stack needs TypeScript 6, which the workspace keeps in its toolchain.
	package: { resolveFrom: { vue: "../../../../../tests/toolchains/vue" } },
	preview: {
		references: { react: `${sites}/react`, vue: `${sites}/vue` },
		...(shell ? { shells: [shell] } : {}),
	},
};

// `import.meta.env.DEV`, the development check a `if (isDev)` block compiles to (ADR-0117). An app
// has it from `astro/client`, which would also make the checker read Astro's own components; this
// project declares the one member instead, and never in the output.
interface ImportMeta {
	readonly env: { readonly DEV: boolean };
}

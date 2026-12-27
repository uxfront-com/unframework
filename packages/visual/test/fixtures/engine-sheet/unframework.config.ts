// A project on Astro whose two examples import a styling engine's stylesheet, which says how many
// times the engine's plugin loaded it (ADR-0064).
const SHEET_ID = "\0virtual:engine.css";

function enginePlugin() {
	let loads = 0;
	return {
		name: "engine",
		resolveId: (id: string) => (id === "virtual:engine.css" ? SHEET_ID : null),
		load: (id: string) => (id === SHEET_ID ? `.engine { order: ${++loads} }` : null),
	};
}

export default {
	targets: ["astro"],
	vite: () => ({ plugins: [enginePlugin()] }),
};

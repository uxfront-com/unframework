// How a page joins the previews it shows (ADR-0180): each source's entries by key, in the order of
// one project's, and a frame for each source's target. The build joins the sources it has, and a
// page with a reference by URL joins again as each index arrives (ADR-0183). Browser-safe, with no
// imports at run time: a page carries `composeKit` through `toString()`, so it reads nothing from
// outside its body.
import type { Example } from "../examples.ts";
import type { ShellData } from "./shell.ts";

/** One preview whose entries and frames are known: the project's own, or a reference's. */
export interface PreviewSource extends Pick<ShellData, "examples" | "components"> {
	/** The reference's name. The project's own preview has none. */
	name?: string;
	frames: Array<Omit<ShellData["frames"][number], "label" | "entries">>;
	/** Set when its frames show examples as written, so its controls drive nothing (ADR-0183). */
	limited?: true;
}

/** The join and the two orders it sorts by. */
export interface ComposeKit {
	/**
	 * The examples' order (ADR-0110): by `order`, those without one last, then by title, then by id,
	 * which is unique.
	 */
	compareExamples: (
		a: Pick<Example, "id" | "title" | "order">,
		b: Pick<Example, "id" | "title" | "order">,
	) => number;
	/**
	 * The components' order: their files' paths, which end in their suffix, so `a-b.uf.tsx` comes
	 * before `a.uf.tsx`.
	 */
	compareComponents: (a: { id: string }, b: { id: string }) => number;
	/**
	 * The sources beside each other: their entries joined by key and sorted, the first source of an
	 * entry giving its title and the first that can drive it giving its controls, and every frame,
	 * in the sources' order.
	 */
	compose: (sources: ReadonlyArray<PreviewSource>) => ShellData;
}

/** Makes the join and its orders, in Node and in a page alike. */
export function composeKit(): ComposeKit {
	/** Code-unit order, the same on every machine (P8), unlike a locale's. */
	const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
	const fileOf = (id: string) => `${id}.uf.tsx`;

	const compareExamples: ComposeKit["compareExamples"] = (a, b) => {
		const order = (a.order ?? Infinity) - (b.order ?? Infinity);
		if (order) {
			return order;
		}
		return byCodeUnit(a.title, b.title) || byCodeUnit(a.id, b.id);
	};
	const compareComponents: ComposeKit["compareComponents"] = (a, b) =>
		byCodeUnit(fileOf(a.id), fileOf(b.id));

	/** The entries of every source, the first with each key. */
	const joined = <T extends { key: string }>(
		lists: ReadonlyArray<ReadonlyArray<T>>,
	): Map<string, T> => {
		const entries = new Map<string, T>();
		for (const entry of lists.flat()) {
			if (!entries.has(entry.key)) {
				entries.set(entry.key, entry);
			}
		}
		return entries;
	};

	const compose: ComposeKit["compose"] = (sources) => {
		const driven = joined(sources.filter((each) => !each.limited).map((each) => each.examples));
		const examples = [...joined(sources.map((each) => each.examples)).values()]
			.map((each) => ({ ...each, controls: driven.get(each.key)?.controls ?? [] }))
			.toSorted(compareExamples);
		const components = [...joined(sources.map((each) => each.components)).values()].toSorted(
			compareComponents,
		);
		const count = examples.length + components.length;
		const targets = sources.flatMap((each) => each.frames.map(({ target }) => target));
		const isShared = (target: string) => targets.indexOf(target) !== targets.lastIndexOf(target);
		return {
			frames: sources.flatMap(({ name, frames, ...source }) => {
				const keys = [
					...new Set([...source.examples, ...source.components].map((entry) => entry.key)),
				];
				return frames.map((frame) => ({
					...frame,
					...(name !== undefined && isShared(frame.target)
						? { label: `${frame.target} · ${name}` }
						: {}),
					...(keys.length === count ? {} : { entries: keys }),
				}));
			}),
			examples,
			components,
		};
	};
	return { compareExamples, compareComponents, compose };
}

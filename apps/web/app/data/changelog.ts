/** How the changelog writes an entry's day, as in 21 November 2026. */
export const CHANGELOG_LOCALE = "en-GB";

/** What an entry links to after its notes: where to read more, then its release on GitHub. */
export function changelogLinks({
	version,
	release,
	link,
}: {
	version: string;
	release: string;
	link?: { label: string; to: string };
}): Array<{
	label: string;
	to: string;
	icon: string;
}> {
	return [
		...(link ? [{ ...link, icon: "i-lucide-book-open" }] : []),
		// The label names the version, so each release's link on /changelog has a name of its own.
		{
			label: `Read the ${version} release on GitHub`,
			to: release,
			icon: "i-simple-icons-github",
		},
	];
}

// Which pages, besides its own origin's, may drive a static preview's frames (ADR-0180). Browser-safe,
// with no imports: the frame imports it, and the shell writes it into its script with `toString()`,
// so it reads nothing from outside its body.

/**
 * Whether `origin` is on a preview's `shells` list: named exactly, or under an entry's leading
 * `*.`, as in `https://*.example.com`, which holds every subdomain and not `example.com` itself.
 * The origin may come from a URL anyone wrote, so text that is no origin is on no list.
 */
export function allowsShell(shells: ReadonlyArray<string>, origin: string): boolean {
	if (!URL.canParse(origin) || new URL(origin).origin !== origin) {
		return false;
	}
	return shells.some((entry) => {
		const [scheme, domain] = entry.split("://*") as [string, string | undefined];
		return domain === undefined
			? entry === origin
			: origin.startsWith(`${scheme}://`) && origin.endsWith(domain);
	});
}

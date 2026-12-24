// Closes a project's browser once its last spec file ends (ADR-0176). Vitest keeps it, with its
// pages, until the whole run ends, so a run of seven targets held seven Chromiums. The corpus does
// it with a patch of Vitest (ADR-0135), which a project that installs this package never gets.
import type { Plugin } from "vite";
import type { BrowserProviderOption, Reporter, TestProject } from "vitest/node";

/** The plugin's name, which a test finds it by. */
export const CLOSE_FINISHED_BROWSER = "uf-testing:close-finished-browser";

/** How often a finished project is asked whether its pages are idle. */
const IDLE_POLL = 50;

/** The pages Vitest opened in each project's browser, by session id. */
const opened = new WeakMap<TestProject, Set<string>>();

/** The provider, which also records the pages it opens, for {@link closeFinishedBrowser}. */
export function recordPages(provider: BrowserProviderOption): BrowserProviderOption {
	return {
		...provider,
		providerFactory(project) {
			const created = provider.providerFactory(project);
			const sessions = new Set<string>();
			opened.set(project, sessions);
			const openPage = created.openPage.bind(created);
			created.openPage = (sessionId, url, options) => {
				sessions.add(sessionId);
				return openPage(sessionId, url, options);
			};
			return created;
		},
	};
}

/**
 * Whether every page of a project's browser is open and idle. A module's end is reported before
 * its page is cleaned up, and a page may still be opening then: a browser closed at that moment
 * would fail the run. Vitest keeps its idle pages in `_browserReadySessions`, which is internal,
 * so `close-browser.test.ts` fails when a Vitest update moves it. Without it no browser closes
 * early.
 */
function isIdle(project: TestProject): boolean {
	const ready = (project as { _browserReadySessions?: ReadonlySet<string> })._browserReadySessions;
	const sessions = opened.get(project);
	return !!ready && !!sessions?.size && [...sessions].every((id) => ready.has(id));
}

/** The reporter that closes one project's browser when the project's last module has ended. */
export function browserCloser(project: TestProject): Reporter {
	let left = 0;
	let ended = false;
	let timer: NodeJS.Timeout | undefined;
	let closing: Promise<void> | undefined;
	const close = async (): Promise<void> => {
		try {
			await project.browser?.provider?.close();
		} catch (error) {
			project.vitest.logger.error(`[uf] Failed to close the browser of "${project.name}".`, error);
		}
	};
	const closeWhenIdle = (): void => {
		if (ended) {
			return;
		}
		if (isIdle(project)) {
			closing = close();
			return;
		}
		timer = setTimeout(closeWhenIdle, IDLE_POLL);
	};
	return {
		onTestRunStart(specifications) {
			left = specifications.filter((each) => each.project === project).length;
		},
		onTestModuleEnd(module) {
			if (module.project !== project) {
				return;
			}
			left -= 1;
			if (left === 0) {
				// Never awaited here: the page is idle only once Vitest has reported its module.
				closeWhenIdle();
			}
		},
		// Vitest closes what is still open, so nothing waits for a page that never went idle.
		async onTestRunEnd() {
			ended = true;
			clearTimeout(timer);
			await closing;
		},
	};
}

/**
 * Closes the project's browser when its tests are done. A watch run keeps it for the next one, and
 * someone may still look at a headed browser. It is a plugin of the project, not a reporter of the
 * configuration, so `unframework visual`, which takes the projects alone, and a caller's
 * `--reporter` keep it.
 */
export function closeFinishedBrowser(): Plugin {
	return {
		name: CLOSE_FINISHED_BROWSER,
		configureVitest({ vitest, project }) {
			if (!vitest.config.watch && project.config.browser.headless) {
				vitest.config.reporters.push(browserCloser(project));
			}
		},
	};
}

// One target's build, in the process `parallel.ts` starts for it (ADR-0182). It gets one message,
// builds the target as `buildPreview` does with a concurrency of 1, and answers with one.
import { projectConfig } from "./index.ts";
import type { TargetReply, TargetRequest } from "./parallel.ts";
import { buildTargets } from "./target-build.ts";

// The build that started this process is gone, so nothing waits for its target.
process.on("disconnect", () => process.exit());

process.once("message", (request) => void answer(request as TargetRequest));

async function answer(request: TargetRequest): Promise<void> {
	const { root, out, target, catalogue, toolchainDirs } = request;
	const reply: TargetReply = { ufPreviewTarget: {} };
	try {
		const config = await projectConfig(root);
		await buildTargets(root, out, config, [target], catalogue, toolchainDirs);
	} catch (error) {
		reply.ufPreviewTarget.failure = error instanceof Error ? error.message : String(error);
	}
	// The answer says how the build went, as the command's own exit code does over a plugin's.
	process.exitCode = 0;
	// The process then ends on its own, with its last output written.
	process.send!(reply, () => process.channel?.unref());
}

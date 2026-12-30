// Its props are right, and their type comes from another file: only the console error may be reported.
import { onMounted } from "@uxfront/unframework";

import Badge from "../src/Badge.uf.tsx";

export default function NoisyBadge() {
	onMounted(() => {
		console.error("noisy badge example");
	});
	return <Badge color="error" size="xs" label="3" />;
}

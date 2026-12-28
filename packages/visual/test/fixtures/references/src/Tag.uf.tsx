export default function Tag({ tone = "info" }: { tone?: "info" | "warn" }) {
	return <span data-tone={tone}>Tag</span>;
}

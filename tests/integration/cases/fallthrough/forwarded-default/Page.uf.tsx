import Forward from "./Forward.uf.tsx";
import ObjectForward from "./ObjectForward.uf.tsx";

export default function Page() {
	return (
		<div>
			<Forward id="forwarded" data-extra="yes">
				Run
			</Forward>
			<ObjectForward id="object" data-extra="yes">
				Go
			</ObjectForward>
			<Forward id="empty" data-extra="yes" />
		</div>
	);
}

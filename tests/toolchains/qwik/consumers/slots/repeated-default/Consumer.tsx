import { component$ } from "@qwik.dev/core";

import OnceAction from "../../../../../integration/cases/slots/repeated-default/__output__/qwik/OnceAction";
import RowList from "../../../../../integration/cases/slots/repeated-default/__output__/qwik/RowList";

export const Consumer = component$(() => {
	return (
		<>
			<RowList label="Produce" items={["Apples", "Pears"]} default$={() => <em>fresh</em>} />
			<OnceAction label="Single" default$={() => "Press once"} />
		</>
	);
});

import { component$ } from "@qwik.dev/core";

import RowList from "../../../../../integration/cases/slots/repeated-default/__output__/qwik/RowList";

export const MisuseSlot = component$(() => {
	// @uf-expect TS2322 RowList.slot:default
	return <RowList label="Produce" items={["Apples"]} default$={(row: string) => <em>{row}</em>} />;
});

import Checkbox from "../src/Checkbox.uf.tsx";

/** The same mixed checkbox, with no `@requires`: Astro still draws it unchecked, and fails. */
export default function MixedUndeclared() {
	return <Checkbox />;
}

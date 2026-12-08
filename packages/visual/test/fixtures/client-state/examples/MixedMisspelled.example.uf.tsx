import Checkbox from "../src/Checkbox.uf.tsx";

/**
 * The same mixed checkbox, with a capability that doesn't exist: UF7012, and Astro still fails.
 *
 * @requires interactive
 */
export default function MixedMisspelled() {
	return <Checkbox />;
}

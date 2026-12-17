import { modelText } from "./_unframework/modelText";
import { showModel } from "./_unframework/showModel";
import { useRefusal } from "./useRefusal";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useComputed$,
  useConstant,
  useSignal,
  useTask$,
  useVisibleTask$,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const promo = useSignal("");
  const alias = useSignal("");
  const street = useSignal("");
  const city = useSignal("");
  const topics = useSignal<string[]>(["news"]);
  const { refusals } = useRefusal(
    useComputed$(() => promo.value),
    $((typed) => {
      if (typed !== "SPRING") {
        promo.value = "";
      }
    }),
  );

  const refuseAlias = useConstant(() =>
    $(() => {
      alias.value = "";
    }),
  );

  useVisibleTask$(
    () => {
      document.addEventListener("input", refuseAlias);
    },
    { strategy: "document-ready" },
  );

  useVisibleTask$(
    ({ cleanup }) => {
      cleanup(() => {
        document.removeEventListener("input", refuseAlias);
      });
    },
    { strategy: "document-ready" },
  );

  const promoControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(promoControl.value, track(promo));
  });
  const aliasControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(aliasControl.value, track(alias));
  });
  const streetControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(streetControl.value, track(street), { lazy: true });
  });
  const topicsControl = useSignal<HTMLSelectElement>();
  useTask$(({ track }) => {
    showModel(topicsControl.value, track(topics));
  });

  const currentPromo = promo.value;
  const currentAlias = alias.value;
  const currentStreet = street.value;
  const streetInput = useSignal<HTMLInputElement>();
  const currentCity = city.value;
  const currentTopics = topics.value;

  return (
    <section aria-label="Signup" class={className} style={style} {...attributes}>
      <input
        type="text"
        aria-label="Promo"
        value={currentPromo}
        onInput$={(_, element) => {
          promoControl.value = element;
          return (promo.value = element.value);
        }}
      />
      <input
        type="text"
        aria-label="Alias"
        value={currentAlias}
        onInput$={(_, element) => {
          aliasControl.value = element;
          return (alias.value = element.value);
        }}
      />
      <input
        type="text"
        aria-label="Street"
        ref={streetInput}
        value={modelText.shown(streetInput.value, currentStreet, { lazy: true })}
        onChange$={(_, element) => {
          streetControl.value = element;
          return (street.value = modelText.read(element, { lazy: true }));
        }}
      />
      <input
        type="text"
        aria-label="City"
        value={currentCity}
        onInput$={(_, element) => (city.value = element.value)}
        onFocus$={() => {
          street.value = "";
        }}
      />
      <select
        multiple
        aria-label="Topics"
        onChange$={(_, element) => {
          topicsControl.value = element;
          return (topics.value = selectedValues(element));
        }}
        onClick$={() => {
          topics.value = ["news"];
        }}
      >
        <option selected={currentTopics.includes("news")} value="news">
          News
        </option>
        <option selected={currentTopics.includes("offers")} value="offers">
          Offers
        </option>
      </select>
      <output>
        [{promo.value}] [{alias.value}] [{street.value}] [{city.value}] [{topics.value.join(", ")}]
      </output>
      <p>Refusals: {refusals.value}</p>
    </section>
  );
});

/** The values of a multiple select's selected options, as Vue's `vModelSelect` writes them. */
function selectedValues(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions, (option) => option.value);
}

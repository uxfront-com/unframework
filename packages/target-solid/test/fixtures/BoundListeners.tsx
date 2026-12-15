import {
  type ComponentProps,
  type JSX,
  createRenderEffect,
  createSignal,
  onCleanup,
  splitProps,
  untrack,
} from "solid-js";

export interface BoundListenersEvents {
  onHeard?: (line: string) => void;
}

const YEARLY = "yearly";

export default function BoundListeners(
  props: BoundListenersEvents &
    Omit<ComponentProps<"form">, "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["onHeard"]);

  let field: HTMLInputElement | null = null;
  const [city, setCity] = createSignal("");
  const [street, setStreet] = createSignal("");
  const [amount, setAmount] = createSignal(1);
  const [drinks, setDrinks] = createSignal<string[]>([]);
  const [sizes, setSizes] = createSignal<string[]>([]);
  const [agreed, setAgreed] = createSignal(false);
  const [plan, setPlan] = createSignal("monthly");

  return (
    <form {...others}>
      <input
        aria-label="City"
        value={untrack(city)}
        ref={(element) => {
          modelText(city, setCity, { lazy: true })(element);
          element.addEventListener("change", () => props.onHeard?.(`city ${city()}`));
        }}
      />
      <input
        ref={(element) => {
          field = element;
          onCleanup(() => {
            field = null;
          });
          modelText(street, setStreet, { lazy: true })(element);
          element.addEventListener("change", () =>
            props.onHeard?.(`street ${street()} ${field?.value}`),
          );
        }}
        aria-label="Street"
        value={untrack(street)}
      />
      <input
        aria-label="Amount"
        value={untrack(amount)}
        ref={(element) => {
          modelText(amount, setAmount, { number: true })(element);
          element.addEventListener("change", (event) => {
            const input = event.currentTarget as HTMLInputElement;
            props.onHeard?.(`amount ${amount()} ${input.value}`);
          });
        }}
      />
      <input
        type="checkbox"
        aria-label="Tea"
        value="tea"
        checked={drinks().includes("tea")}
        onChange={(event_2) => {
          setDrinks(toggle_1(drinks(), "tea", event_2.currentTarget.checked));
          const event = "drinks";
          const toggle = drinks().join("+");
          props.onHeard?.(`${event} ${toggle}`);
        }}
      />
      <select
        multiple
        aria-label="Sizes"
        onChange={(event) => {
          setSizes(selectedValues(event.currentTarget));
          props.onHeard?.(`sizes ${sizes().join("+")}`);
        }}
      >
        <option value="s" selected={sizes().includes("s")}>
          Small
        </option>
        <option value="l" selected={sizes().includes("l")}>
          Large
        </option>
      </select>
      <input
        type="checkbox"
        aria-label="Agree"
        checked={agreed()}
        onChange={(event) => {
          setAgreed(event.currentTarget.checked);
          props.onHeard?.(`agreed ${agreed()}`);
        }}
        ref={(element) =>
          element.addEventListener("change", () => props.onHeard?.(`capture ${agreed()}`), {
            capture: true,
          })
        }
      />
      <input
        type="radio"
        aria-label="Yearly"
        value={YEARLY}
        checked={plan() === YEARLY}
        onChange={() => {
          setPlan(YEARLY);
          (() => {
            const YEARLY = "shadowed";
            props.onHeard?.(`plan ${plan()} ${YEARLY}`);
          })();
        }}
      />
    </form>
  );
}

/** Binds a text field to a signal as Vue's `vModelText` does: see its modifiers. */
function modelText<T extends string | number | null | undefined>(
  value: () => T,
  setValue: (value: T) => void,
  modifiers: { trim?: boolean; lazy?: boolean; number?: boolean },
): (field: HTMLInputElement | HTMLTextAreaElement) => void {
  const cast = (text: string): string | number => {
    const number = Number.parseFloat(text);
    return Number.isNaN(number) ? text : number;
  };
  return (field) => {
    field.addEventListener(modifiers.lazy ? "change" : "input", () => {
      const text = modifiers.trim ? field.value.trim() : field.value;
      setValue((modifiers.number ? cast(text) : text) as T);
    });
    if (modifiers.trim || modifiers.number) {
      field.addEventListener("change", () => {
        const text = modifiers.trim ? field.value.trim() : field.value;
        field.value = String(modifiers.number ? cast(text) : text);
      });
    }
    createRenderEffect(() => {
      const next = value() ?? "";
      const shown = modifiers.number && !/^0\d/.test(field.value) ? cast(field.value) : field.value;
      if (shown === next) return;
      const typing = document.activeElement === field && field.type !== "range";
      if (typing && modifiers.trim && field.value.trim() === next) return;
      field.value = String(next);
    });
  };
}

/** The values with `value` added when `checked`, and removed otherwise. */
function toggle_1<T>(values: readonly T[], value: T, checked: boolean): T[] {
  return checked ? [...values, value] : values.filter((each) => each !== value);
}

/** The values of a `<select multiple>`'s selected options, in their order. */
function selectedValues(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions, (option) => option.value);
}

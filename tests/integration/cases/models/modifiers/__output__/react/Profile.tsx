import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type ProfileAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

export default function Profile({ className, style, ...attributes }: ProfileAttributes) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("Lisbon");
  const [weight, setWeight] = useState<number | string>(0);
  const [cityField, setCityDraft] = useModelDraft(city);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setCity((event.currentTarget as HTMLInputElement).value);
        setCityDraft(null);
      }),
  );

  const nameField = useModelText(name, setName, { trim: true });
  const weightField = useModelText(weight, setWeight, { number: true });

  return (
    <form aria-label="Profile" className={className} style={style} {...attributes}>
      <label>
        Name <input {...nameField} />
      </label>
      <label>
        City <input {...cityField} ref={inputListeners} />
      </label>
      <label>
        Weight <input {...weightField} />
      </label>
      <output>
        [{name}] from {city}, {Number(weight) + 1}
      </output>
    </form>
  );
}

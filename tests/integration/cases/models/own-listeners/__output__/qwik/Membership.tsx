import Filters from "./Filters";
import Pledge from "./Pledge";
import Reminder from "./Reminder";
import { modelText } from "./_unframework/modelText";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const agree = useSignal(false);
  const plan = useSignal("monthly");
  const size = useSignal("s");
  const name = useSignal("");
  const notes = useSignal("");
  const seats = useSignal(1);
  const code = useSignal("");
  const alerts = useSignal(false);
  const log = useSignal<string[]>([]);

  const record = $((line: string) => {
    log.value = [...log.value, line];
  });

  const named = $(async (event: Event, element: Element) => {
    const field = element as HTMLInputElement;
    await record(`name ${name.value} ${field.value}`);
  });

  const currentAgree = agree.value;
  const currentPlan = plan.value;
  const currentSize = size.value;
  const currentName = name.value;
  const currentNotes = notes.value;
  const currentSeats = seats.value;
  const seatsInput = useSignal<HTMLInputElement>();
  const currentCode = code.value;
  const codeInput = useSignal<HTMLInputElement>();
  const currentAlerts = alerts.value;

  return (
    <section aria-label="Membership" class={className} style={style} {...attributes}>
      <label>
        <input
          type="checkbox"
          checked={currentAgree}
          onChange$={[
            $((_, element) => (agree.value = element.checked)),
            $(() => record(`agree ${agree.value}`)),
          ]}
        />
        Agree
      </label>
      <label>
        <input
          type="radio"
          name="plan"
          value="monthly"
          checked={currentPlan === "monthly"}
          onChange$={() => (plan.value = "monthly")}
        />
        Monthly
      </label>
      <label>
        <input
          type="radio"
          name="plan"
          value="yearly"
          onChange$={[$(() => (plan.value = "yearly")), $(() => record(`plan ${plan.value}`))]}
          checked={currentPlan === "yearly"}
        />
        Yearly
      </label>
      <label>
        Size
        <select
          onChange$={[
            $((_, element) => (size.value = element.value)),
            $(() => record(`size ${size.value}`)),
          ]}
        >
          <option selected={currentSize === "s"} value="s">
            Small
          </option>
          <option selected={currentSize === "l"} value="l">
            Large
          </option>
        </select>
      </label>
      <label>
        Name
        <input
          type="text"
          value={currentName}
          onInput$={[$((_, element) => (name.value = element.value)), named]}
        />
      </label>
      <label>
        Notes
        <textarea
          value={currentNotes}
          onInput$={[
            $((_, element) => (notes.value = element.value)),
            $(async () => {
              if (notes.value === "") return;
              await record(`notes ${notes.value}`);
            }),
          ]}
        />
      </label>
      <label>
        Seats
        <input
          type="text"
          ref={seatsInput}
          value={modelText.shown(seatsInput.value, currentSeats, { number: true })}
          onInput$={[
            $((_, element) => (seats.value = modelText.read(element, { number: true }))),
            $(() => record(`seats ${typeof seats.value} ${seats.value}`)),
          ]}
        />
      </label>
      <label>
        Code
        <input
          type="text"
          ref={codeInput}
          value={modelText.shown(codeInput.value, currentCode, { trim: true })}
          onInput$={[
            $((_, element) => (code.value = modelText.read(element, { trim: true }))),
            $(() => record(`code [${code.value}]`)),
          ]}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={currentAlerts}
          onChange$={[
            $((_, element) => (alerts.value = element.checked)),
            $(async () => {
              await record(`alerts ${alerts.value}`);
              await Promise.resolve();
            }),
          ]}
        />
        Alerts
      </label>
      <Pledge onHeard$={record} onChange$={() => record("consumer")} />
      <Reminder onHeard$={record} onChange$={() => record("reminded")} />
      <Filters onHeard$={record} />
      <output>
        {String(agree.value)}, {plan.value}, {size.value}, {name.value}, {notes.value},{" "}
        {seats.value}, {code.value}, {String(alerts.value)}
      </output>
      <ol aria-label="Log">
        {log.value.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
});

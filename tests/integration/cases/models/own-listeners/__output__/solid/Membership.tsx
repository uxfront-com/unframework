import Filters from "./Filters";
import Pledge from "./Pledge";
import Reminder from "./Reminder";
import { KeyedFor } from "./_unframework/KeyedFor";
import { modelText } from "./_unframework/modelText";
import { selectOptions } from "./_unframework/selectOptions";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";
import { isServer } from "solid-js/web";

export default function Membership(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [agree, setAgree] = createSignal(false);
  const [plan, setPlan] = createSignal("monthly");
  const [size, setSize] = createSignal("s");
  const [name, setName] = createSignal("");
  const [notes, setNotes] = createSignal("");
  const [seats, setSeats] = createSignal<number | string>(1);
  const [code, setCode] = createSignal("");
  const [alerts, setAlerts] = createSignal(false);
  const [log, setLog] = createSignal<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  function named(event: Event) {
    const field = event.currentTarget as HTMLInputElement;
    record(`name ${name()} ${field.value}`);
  }

  return (
    <section aria-label="Membership" {...props}>
      <label>
        <input
          type="checkbox"
          checked={agree()}
          onChange={(event) => {
            setAgree(event.currentTarget.checked);
            record(`agree ${agree()}`);
          }}
        />
        Agree
      </label>
      <label>
        <input
          type="radio"
          name="plan"
          value="monthly"
          checked={plan() === "monthly"}
          onChange={() => setPlan("monthly")}
        />
        Monthly
      </label>
      <label>
        <input
          type="radio"
          name="plan"
          value="yearly"
          checked={plan() === "yearly"}
          onChange={() => {
            setPlan("yearly");
            record(`plan ${plan()}`);
          }}
        />
        Yearly
      </label>
      <label>
        Size
        <select
          onChange={(event) => {
            setSize(event.currentTarget.value);
            record(`size ${size()}`);
          }}
          ref={(select) => selectOptions(select, size)}
        >
          <option value="s" selected={size() === "s"}>
            Small
          </option>
          <option value="l" selected={size() === "l"}>
            Large
          </option>
        </select>
      </label>
      <label>
        Name
        <input
          type="text"
          value={name()}
          onInput={(event) => {
            setName(event.currentTarget.value);
            named(event);
          }}
        />
      </label>
      <label>
        Notes
        <textarea
          value={isServer ? undefined : notes()}
          children={isServer ? notes() : undefined}
          onInput={(event) => {
            setNotes(event.currentTarget.value);
            if (notes() === "") return;
            record(`notes ${notes()}`);
          }}
          ref={textCaret}
        />
      </label>
      <label>
        Seats
        <input
          type="text"
          value={untrack(seats)}
          ref={modelText(seats, setSeats, { number: true })}
          onInput={() => record(`seats ${typeof seats()} ${seats()}`)}
        />
      </label>
      <label>
        Code
        <input
          type="text"
          value={untrack(code)}
          ref={modelText(code, setCode, { trim: true })}
          onInput={() => record(`code [${code()}]`)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={alerts()}
          onChange={async (event) => {
            setAlerts(event.currentTarget.checked);
            record(`alerts ${alerts()}`);
            await Promise.resolve();
          }}
        />
        Alerts
      </label>
      <Pledge onHeard={record} onChange={() => record("consumer")} />
      <Reminder onHeard={record} onChange={() => record("reminded")} />
      <Filters onHeard={record} />
      <output>
        {String(agree())}, {plan()}, {size()}, {name()}, {notes()}, {seats()}, {code()},{" "}
        {String(alerts())}
      </output>
      <ol aria-label="Log">
        <KeyedFor each={log()} by={(line, index) => index}>
          {(line) => <li>{line.value}</li>}
        </KeyedFor>
      </ol>
    </section>
  );
}

/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function textCaret(field: HTMLTextAreaElement) {
  const text = field.value;
  field.value = "";
  field.value = text;
}

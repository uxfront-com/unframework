import Filters from "./Filters";
import Pledge from "./Pledge";
import Reminder from "./Reminder";
import { listen } from "./_unframework/listen";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, type SyntheticEvent, useRef, useState } from "react";

export type MembershipAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Membership({ className, style, ...attributes }: MembershipAttributes) {
  const [agree, setAgree] = useState(false);
  const agreeRef = useRef(agree);
  const [plan, setPlan] = useState("monthly");
  const planRef = useRef(plan);
  const [size, setSize] = useState("s");
  const sizeRef = useRef(size);
  const [name, setName] = useState("");
  const nameRef = useRef(name);
  const [notes, setNotes] = useState("");
  const notesRef = useRef(notes);
  const [seats, setSeats] = useState<number | string>(1);
  const seatsRef = useRef(seats);
  const [code, setCode] = useState("");
  const codeRef = useRef(code);
  const [alerts, setAlerts] = useState(false);
  const alertsRef = useRef(alerts);
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);

  function record(line: string) {
    logRef.current = [...logRef.current, line];
    setLog(logRef.current);
  }

  function named(event: SyntheticEvent) {
    const field = event.currentTarget as HTMLInputElement;
    record(`name ${nameRef.current} ${field.value}`);
  }

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", () => record(`agree ${agreeRef.current}`)),
  );

  const [planListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", () => record(`plan ${planRef.current}`)),
  );

  const [inputListeners_1] = useState(
    () => (element: Element | null) =>
      listen(element, "change", async () => {
        record(`alerts ${alertsRef.current}`);
        await Promise.resolve();
      }),
  );

  const [pledgeListeners] = useState(
    () => (element: Element | null) => listen(element, "change", () => record("consumer")),
  );

  const [reminderListeners] = useState(
    () => (element: Element | null) => listen(element, "change", () => record("reminded")),
  );

  const [textareaCaret] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
  });

  const seatsField = useModelText(
    seats,
    (value) => {
      seatsRef.current = value;
      setSeats(seatsRef.current);
    },
    { number: true },
  );
  const codeField = useModelText(
    code,
    (value) => {
      codeRef.current = value;
      setCode(codeRef.current);
    },
    { trim: true },
  );

  return (
    <section aria-label="Membership" className={className} style={style} {...attributes}>
      <label>
        <input
          type="checkbox"
          checked={agree}
          onChange={(event) => {
            agreeRef.current = event.target.checked;
            setAgree(agreeRef.current);
          }}
          ref={inputListeners}
        />
        Agree
      </label>
      <label>
        <input
          type="radio"
          name="plan"
          value="monthly"
          checked={plan === "monthly"}
          onChange={() => {
            planRef.current = "monthly";
            setPlan(planRef.current);
          }}
        />
        Monthly
      </label>
      <label>
        <input
          type="radio"
          name="plan"
          value="yearly"
          ref={planListeners}
          checked={plan === "yearly"}
          onChange={() => {
            planRef.current = "yearly";
            setPlan(planRef.current);
          }}
        />
        Yearly
      </label>
      <label>
        Size
        <select
          value={size}
          onChange={(event) => {
            sizeRef.current = event.target.value;
            setSize(sizeRef.current);
            record(`size ${sizeRef.current}`);
          }}
        >
          <option value="s">Small</option>
          <option value="l">Large</option>
        </select>
      </label>
      <label>
        Name
        <input
          type="text"
          value={name}
          onInput={(event) => {
            nameRef.current = event.currentTarget.value;
            setName(nameRef.current);
            named(event);
          }}
        />
      </label>
      <label>
        Notes
        <textarea
          value={notes}
          ref={textareaCaret}
          onInput={(event) => {
            notesRef.current = event.currentTarget.value;
            setNotes(notesRef.current);
            if (notesRef.current === "") return;
            record(`notes ${notesRef.current}`);
          }}
        />
      </label>
      <label>
        Seats
        <input
          type="text"
          value={seatsField.value}
          onFocus={seatsField.onFocus}
          onBlur={seatsField.onBlur}
          onInput={(event) => {
            seatsField.onInput(event);
            record(`seats ${typeof seatsRef.current} ${seatsRef.current}`);
          }}
        />
      </label>
      <label>
        Code
        <input
          type="text"
          value={codeField.value}
          onFocus={codeField.onFocus}
          onBlur={codeField.onBlur}
          onInput={(event) => {
            codeField.onInput(event);
            record(`code [${codeRef.current}]`);
          }}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={alerts}
          onChange={(event) => {
            alertsRef.current = event.target.checked;
            setAlerts(alertsRef.current);
          }}
          ref={inputListeners_1}
        />
        Alerts
      </label>
      <Pledge onHeard={record} ref={pledgeListeners} />
      <Reminder onHeard={record} ref={reminderListeners} />
      <Filters onHeard={record} />
      <output>
        {String(agree)}, {plan}, {size}, {name}, {notes}, {seats}, {code}, {String(alerts)}
      </output>
      <ol aria-label="Log">
        {log.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
}

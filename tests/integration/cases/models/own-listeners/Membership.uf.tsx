import { ref } from "@uxfront/unframework";

import Filters from "./Filters.uf.tsx";
import Pledge from "./Pledge.uf.tsx";
import Reminder from "./Reminder.uf.tsx";

// Each control has a `v-model` and a listener of its own of the event the `v-model` listens to.
// The write comes first, so every listener reads the new value, wherever it is written.
export default function Membership() {
  const agree = ref(false);
  const plan = ref("monthly");
  const size = ref("s");
  const name = ref("");
  const notes = ref("");
  const seats = ref<number | string>(1);
  const code = ref("");
  const alerts = ref(false);
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  function named(event: Event) {
    const field = event.currentTarget as HTMLInputElement;
    record(`name ${name.value} ${field.value}`);
  }

  return (
    <section aria-label="Membership">
      <label>
        <input
          type="checkbox"
          v-model={agree.value}
          onChange={() => record(`agree ${agree.value}`)}
        />
        Agree
      </label>
      <label>
        <input type="radio" name="plan" value="monthly" v-model={plan.value} />
        Monthly
      </label>
      <label>
        <input
          type="radio"
          name="plan"
          value="yearly"
          onChange={() => record(`plan ${plan.value}`)}
          v-model={plan.value}
        />
        Yearly
      </label>
      <label>
        Size
        <select v-model={size.value} onChange={() => record(`size ${size.value}`)}>
          <option value="s">Small</option>
          <option value="l">Large</option>
        </select>
      </label>
      <label>
        Name
        <input type="text" v-model={name.value} onInput={named} />
      </label>
      <label>
        Notes
        <textarea
          v-model={notes.value}
          onInput={() => {
            if (notes.value === "") return;
            record(`notes ${notes.value}`);
          }}
        />
      </label>
      <label>
        Seats
        <input
          type="text"
          v-model_number={seats.value}
          onInput={() => record(`seats ${typeof seats.value} ${seats.value}`)}
        />
      </label>
      <label>
        Code
        <input type="text" v-model_trim={code.value} onInput={() => record(`code [${code.value}]`)} />
      </label>
      <label>
        <input
          type="checkbox"
          v-model={alerts.value}
          onChange={async () => {
            record(`alerts ${alerts.value}`);
            await Promise.resolve();
          }}
        />
        Alerts
      </label>
      <Pledge onHeard={record} onChange={() => record("consumer")} />
      <Reminder onHeard={record} onChange={() => record("reminded")} />
      <Filters onHeard={record} />
      <output>
        {String(agree.value)}, {plan.value}, {size.value}, {name.value}, {notes.value}, {seats.value},{" "}
        {code.value}, {String(alerts.value)}
      </output>
      <ol aria-label="Log">
        {log.value.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
}

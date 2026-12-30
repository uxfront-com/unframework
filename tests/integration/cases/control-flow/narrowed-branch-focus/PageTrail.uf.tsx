import TrailButton from "./TrailButton.uf.tsx";

export type Stop = { kind: "gap"; key: string } | { kind: "page"; key: string; page: number };

export interface PageTrailProps {
  lead: Stop;
  stops: Stop[];
  current: number;
}

// Each branch reads the stop its test narrowed, and holds a condition that tests the stop's page
// and reads nothing of it in its operands: in a component's prop, in an element's class and in
// its text, first as written and then in each row of a list.
export default function PageTrail({ lead, stops, current }: PageTrailProps) {
  return (
    <nav class="page-trail" aria-label="Pages">
      {lead.kind === "gap" ? (
        <span>…</span>
      ) : (
        <TrailButton page={lead.page} active={lead.page === current ? "true" : "false"} />
      )}
      {lead.kind === "gap" ? (
        <span>…</span>
      ) : (
        <button type="button" class={lead.page === current ? "on" : "off"}>
          {`Go to ${lead.page}`}
        </button>
      )}
      {lead.kind === "gap" ? (
        <span>…</span>
      ) : (
        <button type="button">
          <b>{lead.page === current ? "here" : "there"}</b>
          {` at ${lead.page}`}
        </button>
      )}
      <ul>
        {stops.map((stop) => (
          <li key={stop.key}>
            {stop.kind === "gap" ? (
              <span>…</span>
            ) : (
              <TrailButton page={stop.page} active={stop.page === current ? "true" : "false"} />
            )}
            {stop.kind === "gap" ? (
              <span>…</span>
            ) : (
              <button type="button" class={stop.page === current ? "on" : "off"}>
                {`Go to ${stop.page}`}
              </button>
            )}
            {stop.kind === "gap" ? (
              <span>…</span>
            ) : (
              <button type="button">
                <b>{stop.page === current ? "here" : "there"}</b>
                {` at ${stop.page}`}
              </button>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

import TrailButton from "./TrailButton";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export type Stop = { kind: "gap"; key: string } | { kind: "page"; key: string; page: number };

export interface PageTrailProps {
  lead: Stop;
  stops: Stop[];
  current: number;
}

export default component$<
  PageTrailProps &
    Omit<PropsOf<"nav">, "lead" | "stops" | "current" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ lead, stops, current, class: className, style, ...attributes }) => {
  return (
    <nav class={["page-trail", className]} aria-label="Pages" style={style} {...attributes}>
      <>
        {lead.kind === "gap" ? (
          <span>…</span>
        ) : (
          <TrailButton page={lead.page} active={lead.page === current ? "true" : "false"} />
        )}
      </>
      <>
        {lead.kind === "gap" ? (
          <span>…</span>
        ) : (
          <button
            type="button"
            class={lead.page === current ? "on" : "off"}
          >{`Go to ${lead.page}`}</button>
        )}
      </>
      <>
        {lead.kind === "gap" ? (
          <span>…</span>
        ) : (
          <button type="button">
            <b>{lead.page === current ? "here" : "there"}</b>
            {` at ${lead.page}`}
          </button>
        )}
      </>
      <ul>
        {stops.map((stop) => (
          <li key={stop.key}>
            <>
              {stop.kind === "gap" ? (
                <span>…</span>
              ) : (
                <TrailButton page={stop.page} active={stop.page === current ? "true" : "false"} />
              )}
            </>
            <>
              {stop.kind === "gap" ? (
                <span>…</span>
              ) : (
                <button
                  type="button"
                  class={stop.page === current ? "on" : "off"}
                >{`Go to ${stop.page}`}</button>
              )}
            </>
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
});

import TrailButton from "./TrailButton";
import { KeyedFor } from "./_unframework/KeyedFor";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Match, Switch, omit } from "solid-js";

export type Stop = { kind: "gap"; key: string } | { kind: "page"; key: string; page: number };

export interface PageTrailProps {
  lead: Stop;
  stops: Stop[];
  current: number;
}

export default function PageTrail(
  props: PageTrailProps &
    Omit<ComponentProps<"nav">, "lead" | "stops" | "current" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "lead", "stops", "current", "class");

  return (
    <nav
      class={props.class ? `page-trail ${props.class}` : "page-trail"}
      aria-label="Pages"
      {...others}
    >
      <Switch>
        <Match when={props.lead.kind === "gap"}>
          <span>…</span>
        </Match>
        <Match keyed when={props.lead.kind === "gap" ? undefined : { lead: props.lead }}>
          {({ lead }) => (
            <TrailButton page={lead.page} active={lead.page === props.current ? "true" : "false"} />
          )}
        </Match>
      </Switch>
      <Switch>
        <Match when={props.lead.kind === "gap"}>
          <span>…</span>
        </Match>
        <Match keyed when={props.lead.kind === "gap" ? undefined : { lead: props.lead }}>
          {({ lead }) => (
            <button
              type="button"
              class={lead.page === props.current ? "on" : "off"}
            >{`Go to ${lead.page}`}</button>
          )}
        </Match>
      </Switch>
      <Switch>
        <Match when={props.lead.kind === "gap"}>
          <span>…</span>
        </Match>
        <Match keyed when={props.lead.kind === "gap" ? undefined : { lead: props.lead }}>
          {({ lead }) => (
            <button type="button">
              <b>{lead.page === props.current ? "here" : "there"}</b>
              {` at ${lead.page}`}
            </button>
          )}
        </Match>
      </Switch>
      <ul>
        <KeyedFor each={props.stops} by={(stop) => stop.key}>
          {(stop) => (
            <li>
              <Switch>
                <Match when={stop.value.kind === "gap"}>
                  <span>…</span>
                </Match>
                <Match keyed when={stop.value.kind === "gap" ? undefined : { stop_1: stop.value }}>
                  {({ stop_1 }) => (
                    <TrailButton
                      page={stop_1.page}
                      active={stop_1.page === props.current ? "true" : "false"}
                    />
                  )}
                </Match>
              </Switch>
              <Switch>
                <Match when={stop.value.kind === "gap"}>
                  <span>…</span>
                </Match>
                <Match keyed when={stop.value.kind === "gap" ? undefined : { stop_2: stop.value }}>
                  {({ stop_2 }) => (
                    <button
                      type="button"
                      class={stop_2.page === props.current ? "on" : "off"}
                    >{`Go to ${stop_2.page}`}</button>
                  )}
                </Match>
              </Switch>
              <Switch>
                <Match when={stop.value.kind === "gap"}>
                  <span>…</span>
                </Match>
                <Match keyed when={stop.value.kind === "gap" ? undefined : { stop_3: stop.value }}>
                  {({ stop_3 }) => (
                    <button type="button">
                      <b>{stop_3.page === props.current ? "here" : "there"}</b>
                      {` at ${stop_3.page}`}
                    </button>
                  )}
                </Match>
              </Switch>
            </li>
          )}
        </KeyedFor>
      </ul>
    </nav>
  );
}

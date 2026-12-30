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
        <Match when={props.lead.kind === "gap" ? undefined : { lead: props.lead }}>
          {(narrowed) => (
            <TrailButton
              page={narrowed().lead.page}
              active={narrowed().lead.page === props.current ? "true" : "false"}
            />
          )}
        </Match>
      </Switch>
      <Switch>
        <Match when={props.lead.kind === "gap"}>
          <span>…</span>
        </Match>
        <Match when={props.lead.kind === "gap" ? undefined : { lead: props.lead }}>
          {(narrowed) => (
            <button
              type="button"
              class={narrowed().lead.page === props.current ? "on" : "off"}
            >{`Go to ${narrowed().lead.page}`}</button>
          )}
        </Match>
      </Switch>
      <Switch>
        <Match when={props.lead.kind === "gap"}>
          <span>…</span>
        </Match>
        <Match when={props.lead.kind === "gap" ? undefined : { lead: props.lead }}>
          {(narrowed) => (
            <button type="button">
              <b>{narrowed().lead.page === props.current ? "here" : "there"}</b>
              {` at ${narrowed().lead.page}`}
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
                <Match when={stop.value.kind === "gap" ? undefined : { stop: stop.value }}>
                  {(narrowed) => (
                    <TrailButton
                      page={narrowed().stop.page}
                      active={narrowed().stop.page === props.current ? "true" : "false"}
                    />
                  )}
                </Match>
              </Switch>
              <Switch>
                <Match when={stop.value.kind === "gap"}>
                  <span>…</span>
                </Match>
                <Match when={stop.value.kind === "gap" ? undefined : { stop: stop.value }}>
                  {(narrowed) => (
                    <button
                      type="button"
                      class={narrowed().stop.page === props.current ? "on" : "off"}
                    >{`Go to ${narrowed().stop.page}`}</button>
                  )}
                </Match>
              </Switch>
              <Switch>
                <Match when={stop.value.kind === "gap"}>
                  <span>…</span>
                </Match>
                <Match when={stop.value.kind === "gap" ? undefined : { stop: stop.value }}>
                  {(narrowed) => (
                    <button type="button">
                      <b>{narrowed().stop.page === props.current ? "here" : "there"}</b>
                      {` at ${narrowed().stop.page}`}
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

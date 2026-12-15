import LateField from "./LateField";
import LateRoot from "./LateRoot";
import Opener from "./Opener";
import Panel from "./Panel";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface PopoverMenuProps {
  mode?: "auto" | "manual";
  target?: string;
  action?: "toggle" | "show" | "hide";
}

export default function PopoverMenu(
  props: PopoverMenuProps &
    Omit<ComponentProps<"div">, "mode" | "target" | "action" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "mode", "target", "action", "class");

  return (
    <div class={props.class ? `menus ${props.class}` : "menus"} {...others}>
      <button type="button" popovertarget="tips" popovertargetaction="toggle">
        Tips
      </button>
      <div id="tips" popover="auto">
        Press Escape to close.
      </div>
      <input
        type="button"
        value="Open"
        popovertarget={props.target}
        popovertargetaction={props.action}
      />
      <button type="button" popovertarget={props.target} popovertargetaction={props.action}>
        Bound
      </button>
      <input type="button" value="Static" popovertarget="tips" popovertargetaction="toggle" />
      <input popovertarget={props.target} aria-label="bare" />
      <Opener label="Passed" popovertarget={props.target} popovertargetaction="show" />
      <Opener label="Panel" popover={props.mode} />
      <div popover="manual">Bare</div>
      <Panel label="Rest" id="rest" title="From the consumer" />
      <Panel label="Manual" popover="manual" />
      <LateRoot name="Late" link={true} id="late" title="From the consumer" />
      <LateField id="field" aria-label="Late field" />
      <div id="news" popover={props.mode}>
        News
      </div>
    </div>
  );
}

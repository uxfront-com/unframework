import LateField from "./LateField";
import LateRoot from "./LateRoot";
import Opener from "./Opener";
import Panel from "./Panel";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export interface PopoverMenuProps {
  mode?: "auto" | "manual";
  target?: string;
  action?: "toggle" | "show" | "hide";
}

export type PopoverMenuAttributes = Omit<
  ComponentPropsWithRef<"div">,
  "mode" | "target" | "action" | "children"
>;

export default function PopoverMenu({
  mode,
  target,
  action,
  className,
  style,
  ...attributes
}: PopoverMenuProps & PopoverMenuAttributes) {
  return (
    <div className={cx("menus", className)} style={style} {...attributes}>
      <button type="button" popoverTarget="tips" popoverTargetAction="toggle">
        Tips
      </button>
      <div id="tips" popover="auto">
        Press Escape to close.
      </div>
      <input type="button" value="Open" popoverTarget={target} popoverTargetAction={action} />
      <button type="button" popoverTarget={target} popoverTargetAction={action}>
        Bound
      </button>
      <input type="button" value="Static" popoverTarget="tips" popoverTargetAction="toggle" />
      <input popoverTarget={target} aria-label="bare" />
      <Opener label="Passed" popoverTarget={target} popoverTargetAction="show" />
      <Opener label="Panel" popover={mode} />
      <div popover="manual">Bare</div>
      <Panel label="Rest" id="rest" title="From the consumer" />
      <Panel label="Manual" popover="manual" />
      <LateRoot name="Late" link={true} id="late" title="From the consumer" />
      <LateField id="field" aria-label="Late field" />
      <div id="news" popover={mode}>
        News
      </div>
    </div>
  );
}

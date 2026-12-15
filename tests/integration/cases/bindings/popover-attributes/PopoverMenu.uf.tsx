import LateField from "./LateField.uf.tsx";
import LateRoot from "./LateRoot.uf.tsx";
import Opener from "./Opener.uf.tsx";
import Panel from "./Panel.uf.tsx";

export interface PopoverMenuProps {
  mode?: "auto" | "manual";
  target?: string;
  action?: "toggle" | "show" | "hide";
}

export default function PopoverMenu({ mode, target, action }: PopoverMenuProps) {
  return (
    <div class="menus">
      <button type="button" popovertarget="tips" popovertargetaction="toggle">
        Tips
      </button>
      <div id="tips" popover="auto">
        Press Escape to close.
      </div>
      <input type="button" value="Open" popovertarget={target} popovertargetaction={action} />
      <button type="button" popovertarget={target} popovertargetaction={action}>
        Bound
      </button>
      <input type="button" value="Static" popovertarget="tips" popovertargetaction="toggle" />
      <input popovertarget={target} aria-label="bare" />
      <Opener label="Passed" popovertarget={target} popovertargetaction="show" />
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

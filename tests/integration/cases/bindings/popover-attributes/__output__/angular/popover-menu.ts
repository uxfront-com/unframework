import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import LateField from "./late-field";
import LateRoot from "./late-root";
import Opener from "./opener";
import Panel from "./panel";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

export interface PopoverMenuProps {
  mode?: "auto" | "manual";
  target?: string;
  action?: "toggle" | "show" | "hide";
}

@Component({
  selector: "uf-popover-menu",
  imports: [Opener, Panel, LateRoot, LateField, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let mode = this.mode();
    @let target = this.target();
    @let action = this.action();
    <div
      class="menus"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <button type="button" popovertarget="tips" popovertargetaction="toggle">Tips</button>
      <div id="tips" popover="auto">Press Escape to close.</div>
      <input
        type="button"
        value="Open"
        [attr.popovertarget]="target"
        [attr.popovertargetaction]="action"
      />
      <button
        type="button"
        [attr.popovertarget]="target"
        [attr.popovertargetaction]="action"
      >Bound</button>
      <input type="button" value="Static" popovertarget="tips" popovertargetaction="toggle" />
      <input [attr.popovertarget]="target" aria-label="bare" />
      <uf-opener
        [label]="'Passed'"
        [ufAttributes]="{ popovertarget: target, popovertargetaction: 'show' }"
      />
      <uf-opener [label]="'Panel'" [ufAttributes]="{ popover: mode }" />
      <div popover="manual">Bare</div>
      <uf-panel [label]="'Rest'" [ufAttributes]="{ id: 'rest', title: 'From the consumer' }" />
      <uf-panel [label]="'Manual'" [ufAttributes]="{ popover: 'manual' }" />
      <uf-late-root
        [name]="'Late'"
        [link]="true"
        [ufAttributes]="{ id: 'late', title: 'From the consumer' }"
      />
      <uf-late-field [ufAttributes]="{ id: 'field', 'aria-label': 'Late field' }" />
      <div id="news" [attr.popover]="mode">News</div>
    </div>
  `,
})
export default class PopoverMenu {
  readonly mode = input<"auto" | "manual">();
  readonly target = input<string>();
  readonly action = input<"toggle" | "show" | "hide">();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

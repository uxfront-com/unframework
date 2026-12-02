import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Accent from "./accent";
import type { Tone } from "./tone";
import Wrap from "./wrap";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-panel",
  imports: [Accent, Wrap, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let override = this.override();
    @let log = this.log();
    <section
      aria-label="Panel"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-accent
        [text]="'Four'"
        [tone]="override"
        (pressed)="onPressed()"
        (ufClick)="onClick($event)"
      />
      <uf-accent [text]="'Five'" />
      <uf-wrap [text]="'Six'" />
      <uf-wrap
        [text]="'Seven'"
        [tone]="override"
        (pressed)="onPressed_1()"
        (ufClick)="onClick_1($event)"
      />
      <button type="button" (click)="onSoften()">Soften</button>
      <p>Log: {{ log }}</p>
    </section>
  `,
})
export default class Panel {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly override = signal<Tone | undefined>(undefined);
  protected readonly log = signal("");

  protected onPressed() {
    this.log.set(this.log() + "pressed ");
  }

  protected onClick(count: number) {
    this.log.set(this.log() + String(count));
  }

  protected onPressed_1() {
    this.log.set(this.log() + "pressed ");
  }

  protected onClick_1(count: number) {
    this.log.set(this.log() + String(count));
  }

  protected onSoften() {
    this.override.set("soft");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

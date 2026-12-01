import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Launch from "./launch";
import Primary from "./primary";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-toolbar",
  imports: [Primary, Launch, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let one = this.one();
    @let two = this.two();
    @let got = this.got();
    <div
      role="toolbar"
      aria-label="Actions"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-primary [text]="'One'" [tone]="'loud'" [(value)]="this.one" (ufClick)="onClick($event)" />
      <uf-launch
        [text]="'Two'"
        [tone]="'loud'"
        [(value)]="this.two"
        (ufClick)="onClick_1($event)"
      />
      <uf-primary [text]="'Three'" />
      <p>Got {{ got }}, one {{ one }}, two {{ two }}</p>
      <button type="button" (click)="reset()">Reset</button>
    </div>
  `,
})
export default class Toolbar {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly one = signal("ready");
  protected readonly two = signal("ready");
  protected readonly got = signal(0);

  protected reset() {
    this.one.set("reset");
    this.two.set("reset");
  }

  protected onClick(count: number) {
    this.got.set(count);
  }

  protected onClick_1(count: number) {
    this.got.set(count + 1);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

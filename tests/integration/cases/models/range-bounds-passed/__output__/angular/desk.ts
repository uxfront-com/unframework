import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Channel from "./channel";
import Fader from "./fader";
import LazyFader from "./lazy-fader";
import ModelChannel from "./model-channel";
import ModelFader from "./model-fader";
import RestFirst from "./rest-first";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-desk",
  imports: [
    Fader,
    LazyFader,
    Channel,
    RestFirst,
    ModelFader,
    ModelChannel,
    ScopeAttributes,
    Fallthrough,
  ],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let top = this.top();
    @let low = this.low();
    @let fine = this.fine();
    @let bus = this.bus();
    @let aux = this.aux();
    @let rows = this.rows();
    <form
      aria-label="Desk"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-fader [start]="150" [ufAttributes]="{ 'aria-label': 'Max, root', max: top }" />
      <uf-fader [start]="-20" [ufAttributes]="{ 'aria-label': 'Min, root', min: low }" />
      <uf-fader [start]="2.5" [ufAttributes]="{ 'aria-label': 'Step, root', step: fine }" />
      <uf-fader [start]="150" [ufAttributes]="{ 'aria-label': 'Static max, root', max: '200' }" />
      <uf-lazy-fader [start]="150" [ufAttributes]="{ 'aria-label': 'Lazy, root', max: top }" />
      <uf-channel [name]="'Max, rest'" [start]="150" [ufAttributes]="{ max: top }" />
      <uf-channel [name]="'Min, rest'" [start]="-20" [ufAttributes]="{ min: low }" />
      <uf-channel [name]="'Step, rest'" [start]="2.5" [ufAttributes]="{ step: fine }" />
      <uf-rest-first [name]="'Max, rest first'" [start]="150" [ufAttributes]="{ max: top }" />
      @for (row of rows; track row.id) {
        <uf-fader [start]="150" [ufAttributes]="{ 'aria-label': 'Row, root', max: row.top + 1 }" />
      }
      <uf-model-fader
        [(value)]="this.bus"
        [ufAttributes]="{ 'aria-label': 'Model, root', max: top }"
      />
      <uf-model-channel [name]="'Model, rest'" [(value)]="this.aux" [ufAttributes]="{ max: top }" />
      <output>{{ bus }}&ngsp;{{ aux }}</output>
    </form>
  `,
})
export default class Desk {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLFormElement>>("ufElement");
  protected readonly top = signal(200);
  protected readonly low = signal(-50);
  protected readonly fine = signal(0.5);
  protected readonly bus = signal(150);
  protected readonly aux = signal(150);
  protected readonly rows = signal([{ id: 1, top: 199 }]);
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

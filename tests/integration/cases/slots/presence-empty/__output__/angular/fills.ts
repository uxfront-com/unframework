import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Memo, { MemoDefault } from "./memo";
import Relay, { RelayDefault } from "./relay";
import Titled, { TitledDefault } from "./titled";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-fills",
  imports: [
    Memo,
    Relay,
    Titled,
    MemoDefault,
    RelayDefault,
    TitledDefault,
    ScopeAttributes,
    Fallthrough,
  ],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let on = this.on();
    <div
      class="fills"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-memo [label]="'None'" />
      <uf-memo [label]="'Space'" />
      <uf-memo [label]="'Null'" />
      <uf-memo [label]="'Undefined'" />
      <uf-memo [label]="'Fragment'" />
      <uf-memo [label]="'Returns null'" />
      <uf-memo [label]="'Ternary'">
        <ng-template ufMemoDefault>
          @if (on) {
            <p>Ternary on</p>
          }
        </ng-template>
      </uf-memo>
      <uf-memo [label]="'And'">
        <ng-template ufMemoDefault>
          @if (on) {
            <p>And on</p>
          }
        </ng-template>
      </uf-memo>
      <uf-memo [label]="'Text'">
        <ng-template ufMemoDefault>{{ on ? "Text on" : "" }}</ng-template>
      </uf-memo>
      <uf-relay [label]="'Relay filled'">
        <ng-template ufRelayDefault>
          <p>Relayed body</p>
        </ng-template>
      </uf-relay>
      <uf-relay [label]="'Relay empty'" />
      <uf-titled [label]="'Titled filled'">
        <ng-template ufTitledDefault>
          <h3>Relayed title</h3>
        </ng-template>
      </uf-titled>
      <uf-titled [label]="'Titled empty'" />
      <button type="button" (click)="onTurnOn()">Turn on</button>
    </div>
  `,
})
export default class Fills {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly on = signal(false);

  protected onTurnOn() {
    this.on.set(true);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

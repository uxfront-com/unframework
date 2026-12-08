import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Check from "./check";
import Choice from "./choice";
import Toggle from "./toggle";
import {
  Component,
  ElementRef,
  computed,
  inject,
  input as input_1,
  signal,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-settings",
  imports: [Toggle, Check, Choice, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let log = this.log();
    <section
      aria-label="Settings"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <form aria-label="Notifications" (change)="record('form change')">
        @for (channel of channels; track channel) {
          <uf-toggle
            [label]="channel"
            [ufListeners]="{ input: ($event) => input(channel, $event), change: ($event) => change(channel, $event) }"
          />
        }
        <uf-toggle
          [label]="'Muted'"
          [ufListeners]="{ click: ($event) => onClick($event), change: ($event) => change('muted', $event) }"
        />
      </form>
      <uf-check
        #agree
        [label]="'Agree'"
        (toggled)="onToggled()"
        [ufListeners]="{ input: ($event) => input('agree', $event), change: ($event) => change('agree', $event) }"
      />
      <div role="radiogroup" aria-label="Size">
        @for (size of sizes; track size) {
          <uf-choice
            [value]="size"
            (pick)="onPick($event)"
            [ufListeners]="{ change: ($event) => change('size', $event) }"
          />
        }
      </div>
      <ol aria-label="Log">
        @for (entry of log; track index; let index = $index) {
          <li>{{ entry }}</li>
        }
      </ol>
    </section>
  `,
})
export default class Settings {
  readonly class = input_1<string>();
  readonly style = input_1<Record<string, string | null | undefined>>();
  readonly ufAttributes = input_1<Record<string, unknown>>();
  readonly ufListeners = input_1<Listeners>();
  private readonly agreeComponent = viewChild("agree", { read: Check });
  private readonly agree = computed<ElementRef<HTMLInputElement> | undefined>(() =>
    this.agreeComponent()?.ufElement(),
  );
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly channels = ["email", "sms"];
  protected readonly sizes = ["S", "M"];
  protected readonly log = signal<string[]>([]);

  protected record(line: string) {
    this.log.set([...this.log(), line]);
  }

  protected input(name: string, event: Event) {
    this.record(`${name}: input on ${(event.currentTarget as Element).localName}`);
  }

  protected change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    this.record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }

  protected onClick(event: PointerEvent) {
    event.preventDefault();
  }

  protected onToggled() {
    this.record(`agree toggled, ref on ${this.agree()?.nativeElement.localName}`);
  }

  protected onPick(value: string) {
    this.record(`pick ${value}`);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

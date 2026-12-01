import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Base from "./base";
import type { Tone } from "./tone";
import {
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-accent",
  imports: [Base, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let text = this.text();
    @let mood = this.mood();
    @let tone = this.tone() ?? this.ufPassed()?.tone;
    <uf-base
      [text]="text"
      [tone]="tone ? tone.value : mood"
      (ufClick)="pressed.emit(); ufClick.emit($event)"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [(value)]="this.value"
      [ufScope]="this.host"
      #ufElement
    />
  `,
})
export default class Accent {
  readonly text = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly pressed = output<void>();
  readonly tone = input<
    { value: ReturnType<Base["tone"]> | undefined } | undefined,
    ReturnType<Base["tone"]> | undefined
  >(undefined, { transform: (value) => ({ value }) });
  readonly ufPassed = input<{ tone?: { value: ReturnType<Base["tone"]> | undefined } }>();
  readonly value = model<ReturnType<Base["value"]>>("idle");
  readonly ufClick = output<Parameters<Base["ufClick"]["emit"]>[0]>();
  private readonly rootComponent = viewChild("ufElement", { read: Base });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly mood = signal<Tone>("loud");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

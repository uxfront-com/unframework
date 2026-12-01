import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Accent from "./accent";
import {
  Component,
  ElementRef,
  computed,
  inject,
  input,
  model,
  output,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-wrap",
  imports: [Accent, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let text = this.text();
    @let tone = this.tone() ?? this.ufPassed()?.tone;
    <uf-accent
      [text]="text"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufPassed]="{ tone: tone }"
      [(value)]="this.value"
      (pressed)="pressed.emit()"
      (ufClick)="ufClick.emit($event)"
      [ufScope]="this.host"
      #ufElement
    />
  `,
})
export default class Wrap {
  readonly text = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly tone = input<
    { value: NonNullable<ReturnType<Accent["tone"]>>["value"] } | undefined,
    NonNullable<ReturnType<Accent["tone"]>>["value"]
  >(undefined, { transform: (value) => ({ value }) });
  readonly ufPassed = input<{
    tone?: { value: NonNullable<ReturnType<Accent["tone"]>>["value"] };
  }>();
  readonly value = model<ReturnType<Accent["value"]>>("idle");
  readonly pressed = output<Parameters<Accent["pressed"]["emit"]>[0]>();
  readonly ufClick = output<Parameters<Accent["ufClick"]["emit"]>[0]>();
  private readonly rootComponent = viewChild("ufElement", { read: Accent });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

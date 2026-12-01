import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Primary from "./primary";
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
  selector: "uf-launch",
  imports: [Primary, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let text = this.text();
    <uf-primary
      [text]="text"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [tone]="this.tone()"
      [(value)]="this.value"
      (ufClick)="ufClick.emit($event)"
      [ufScope]="this.host"
      #ufElement
    />
  `,
})
export default class Launch {
  readonly text = input.required<string>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly tone = input<ReturnType<Primary["tone"]> | undefined>();
  readonly value = model<ReturnType<Primary["value"]>>("idle");
  readonly ufClick = output<Parameters<Primary["ufClick"]["emit"]>[0]>();
  private readonly rootComponent = viewChild("ufElement", { read: Primary });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

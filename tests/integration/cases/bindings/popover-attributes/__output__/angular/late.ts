import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { later } from "./later";
import {
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  PendingTasks,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-late",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @if (resolved()) {
      @let link = this.link();
      @switch (link ? "a" : "button") {
        @case ("a") {
          <a
            [class]="this.class()"
            [style]="this.style()"
            [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
            [ufScope]="this.host"
            #ufElement
          >{{ text }}</a>
        } @case ("button") {
          <button
            [class]="this.class()"
            [style]="this.style()"
            [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
            [ufScope]="this.host"
            #ufElement
          >{{ text }}</button>
        }
      }
    }
  `,
})
export default class Late implements OnInit {
  readonly name = input.required<string>();
  readonly link = input<boolean>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLAnchorElement | HTMLButtonElement>>("ufElement");
  private readonly pendingTasks = inject(PendingTasks);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly resolved = signal(false);
  protected text!: Awaited<ReturnType<typeof this.initialText>>;

  ngOnInit(): void {
    this.pendingTasks.run(async () => {
      this.text = await this.initialText();

      // Destroyed while it waited: the rest of the setup never runs.
      if (this.destroyRef.destroyed) return;

      this.resolved.set(true);
    });
  }

  private initialText() {
    return later(this.name());
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

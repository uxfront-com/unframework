import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { loadShade } from "./api";
import {
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  type OnInit,
  PendingTasks,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";

export const ShadeKey = new InjectionToken<string>("uf.shade");

@Component({
  selector: "uf-swatch",
  imports: [ScopeAttributes, Fallthrough],
  providers: [{ provide: ShadeKey, useFactory: () => inject(Swatch).name() }],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @if (resolved()) {
      <section
        [attr.aria-label]="'aria-label' in (this.ufAttributes() ?? {}) ? this.ufAttributes()?.['aria-label'] : shade"
        [class]="this.class()"
        [style]="this.style()"
        [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
        [ufScope]="this.host"
        #ufElement
      >
        <ng-content />
      </section>
    }
  `,
})
export default class Swatch implements OnInit {
  readonly name = input.required<string>();
  readonly ticks = input.required<number>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  private readonly pendingTasks = inject(PendingTasks);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly resolved = signal(false);
  protected shade!: Awaited<ReturnType<typeof this.initialShade>>;

  ngOnInit(): void {
    this.pendingTasks.run(async () => {
      this.shade = await this.initialShade();

      // Destroyed while it waited: the rest of the setup never runs.
      if (this.destroyRef.destroyed) return;

      this.resolved.set(true);
    });
  }

  private initialShade() {
    return loadShade(this.name(), this.ticks());
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

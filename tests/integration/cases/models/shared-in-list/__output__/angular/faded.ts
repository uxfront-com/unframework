import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import OneRowSlot, { OneRowSlotDefault } from "./one-row-slot";
import TwiceSlot, { TwiceSlotDefault } from "./twice-slot";
import {
  type AnimationCallbackEvent,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  type OnInit,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";

/** A transition's conditional: the branch it shows, and whether it has rendered once. */
@Directive({ selector: "ng-container[ufTransitionRegion]" })
export class TransitionRegion {
  readonly ufTransitionRegion = input.required<number>();
  ready = false;

  constructor() {
    afterNextRender(() => {
      this.ready = true;
    });
  }
}

/** Runs Vue's transition classes of `ufTransition` on its element as it enters and leaves. */
@Directive({ selector: "[ufTransition]", exportAs: "ufTransition" })
export class Transition implements OnInit {
  readonly ufTransition = input.required<string>();
  readonly ufTransitionAppear = input(false);
  readonly ufTransitionBranch = input<number>();
  private readonly region = inject(TransitionRegion, { optional: true });
  private readonly element: Element = inject<ElementRef<Element>>(ElementRef).nativeElement;
  private entering = false;
  private stopEnter: (() => void) | undefined;

  constructor() {
    afterNextRender({
      write: () => {
        if (this.entering) this.stopEnter = this.run("enter");
      },
    });
    inject(DestroyRef).onDestroy(() => this.stopEnter?.());
  }

  ngOnInit(): void {
    // Only an element with a branch of its own reads the region: one of a transition without a
    // conditional finds the region of a transition around it, which says nothing of its own.
    this.entering =
      (this.ufTransitionBranch() !== undefined && Boolean(this.region?.ready)) ||
      this.ufTransitionAppear();
  }

  /**
   * `(animate.leave)`: runs the leave when the region shows another branch than the element's,
   * and lets the element go at once when it still shows it: something around it removed it.
   */
  leave(event: AnimationCallbackEvent): void {
    this.stopEnter?.();
    if (!this.region || this.region.ufTransitionRegion() === this.ufTransitionBranch()) {
      event.animationComplete();
      return;
    }
    this.run("leave", () => event.animationComplete());
  }

  private run(phase: "enter" | "leave", done?: () => void): () => void {
    const { element } = this;
    const from = `${this.ufTransition()}-${phase}-from`;
    const active = `${this.ufTransition()}-${phase}-active`;
    const to = `${this.ufTransition()}-${phase}-to`;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      element.removeEventListener("transitionend", end);
      element.removeEventListener("animationend", end);
      element.classList.remove(from, active, to);
    };
    const end = (event?: Event) => {
      if (event && event.target !== element) return;
      stop();
      done?.();
    };
    element.classList.add(from, active);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        element.classList.remove(from);
        element.classList.add(to);
        const style = getComputedStyle(element);
        const longest = (delays: string, durations: string) => {
          const each = (list: string) =>
            list.split(", ").map((time) => Number(time.slice(0, -1)) * 1000);
          const delay = each(delays);
          return Math.max(
            0,
            ...each(durations).map(
              (duration, index) => duration + (delay[index % delay.length] ?? 0),
            ),
          );
        };
        const time = Math.max(
          longest(style.transitionDelay, style.transitionDuration),
          longest(style.animationDelay, style.animationDuration),
        );
        if (!time) {
          end();
          return;
        }
        element.addEventListener("transitionend", end);
        element.addEventListener("animationend", end);
        timer = setTimeout(end, time + 1);
      });
    });
    return stop;
  }
}

@Component({
  selector: "uf-faded",
  imports: [
    OneRowSlot,
    TwiceSlot,
    OneRowSlotDefault,
    TwiceSlotDefault,
    ScopeAttributes,
    Fallthrough,
    NumberText,
    Transition,
  ],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let one = this.one();
    @let both = this.both();
    @let bare = this.bare();
    @let held = this.held();
    <section
      aria-label="Faded"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-one-row-slot [label]="'Row'">
        <ng-template ufOneRowSlotDefault>
          <input
            [ufTransition]="'fade'"
            type="number"
            aria-label="One"
            #oneField
            [ufNumberText]="modelText(oneField, this.one(), { number: true })"
            (input)="writeModelText(this.one, oneField, { number: true })"
          />
        </ng-template>
      </uf-one-row-slot>
      <uf-twice-slot [label]="'Twice'">
        <ng-template ufTwiceSlotDefault>
          <input
            [ufTransition]="'fade'"
            type="number"
            aria-label="Both"
            #bothField
            [ufNumberText]="modelText(bothField, this.both(), { number: true })"
            (input)="writeModelText(this.both, bothField, { number: true })"
          />
        </ng-template>
      </uf-twice-slot>
      <uf-twice-slot [label]="'Bare'">
        <ng-template ufTwiceSlotDefault>
          <input
            [ufTransition]="'fade'"
            type="number"
            aria-label="Bare"
            #bareField
            [ufNumberText]="modelText(bareField, this.bare(), { number: true })"
            (input)="writeModelText(this.bare, bareField, { number: true })"
          />
        </ng-template>
      </uf-twice-slot>
      <button type="button" (click)="onFocus()">Focus</button>
      <button type="button" (click)="onCheck()">Check</button>
      <output>[{{ one }}] [{{ both }}] [{{ bare }}] {{ held }}</output>
    </section>
  `,
})
export default class Faded {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  private readonly oneField = viewChild<ElementRef<HTMLInputElement>>("oneField");
  private readonly bothField = viewChild<ElementRef<HTMLInputElement>>("bothField");
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly one = signal<number | string>(1);
  protected readonly both = signal<number | string>(1);
  protected readonly bare = signal<number | string>(1);
  protected readonly held = signal("");
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  protected onFocus() {
    this.oneField()?.nativeElement.focus();
  }

  protected onCheck() {
    this.held.set(this.bothField()?.nativeElement.tagName ?? "");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

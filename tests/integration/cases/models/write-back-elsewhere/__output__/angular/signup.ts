import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { injectShowModel } from "./_unframework/injectShowModel";
import { useRefusal } from "./use-refusal";
import { isPlatformBrowser, isPlatformServer } from "@angular/common";
import {
  Component,
  ElementRef,
  Injector,
  type OnDestroy,
  PLATFORM_ID,
  afterNextRender,
  inject,
  input,
  runInInjectionContext,
  signal,
  viewChild,
} from "@angular/core";

/** A multiple select's selected values, as Vue's `vModelSelect` writes them (ADR-0054). */
function selectedValues(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions, (option) => option.value);
}

@Component({
  selector: "uf-signup",
  imports: [ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let promo = this.promo();
    @let alias = this.alias();
    @let street = this.street();
    @let city = this.city();
    @let topics = this.topics();
    @let refusals = this.refusal.refusals();
    <section
      aria-label="Signup"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <input
        type="text"
        aria-label="Promo"
        #promoField
        [value]="this.promo()"
        (input)="this.promo.set(promoField.value); showModel(promoField, this.promo)"
      />
      <input
        type="text"
        aria-label="Alias"
        #aliasField
        [value]="this.alias()"
        (input)="this.alias.set(aliasField.value); showModel(aliasField, this.alias)"
      />
      <input
        type="text"
        aria-label="Street"
        #streetField
        [value]="this.street()"
        (change)="this.street.set(streetField.value); showModel(streetField, this.street)"
      />
      <input
        type="text"
        aria-label="City"
        #cityField
        [value]="this.city()"
        (input)="this.city.set(cityField.value)"
        (focus)="onCityFocus()"
      />
      <select
        multiple
        aria-label="Topics"
        #topicsField
        (change)="this.topics.set(selectedValues(topicsField)); showModel(topicsField, this.topics)"
        (click)="onTopics()"
      >
        <option
          value="news"
          [defaultSelected]="onServer && this.topics().includes('news')" [selected]="this.topics().includes('news')"
        >News</option>
        <option
          value="offers"
          [defaultSelected]="onServer && this.topics().includes('offers')" [selected]="this.topics().includes('offers')"
        >Offers</option>
      </select>
      <output>[{{ promo }}] [{{ alias }}] [{{ street }}] [{{ city }}] [{{ topics.join(", ") }}]</output>
      <p>Refusals: {{ refusals }}</p>
    </section>
  `,
})
export default class Signup implements OnDestroy {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  private readonly injector = inject(Injector);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly refuseAlias = () => {
    this.alias.set("");
  };
  protected readonly promo = signal("");
  protected readonly alias = signal("");
  protected readonly street = signal("");
  protected readonly city = signal("");
  protected readonly topics = signal<string[]>(["news"]);
  private readonly refusalInjector = Injector.create({ providers: [], parent: this.injector });
  protected readonly refusal = runInInjectionContext(this.refusalInjector, () =>
    useRefusal(
      () => this.promo(),
      (typed) => {
        if (typed !== "SPRING") {
          this.promo.set("");
        }
      },
    ),
  );
  protected readonly onServer = isPlatformServer(inject(PLATFORM_ID));
  protected readonly showModel = injectShowModel();
  protected readonly selectedValues = selectedValues;

  constructor() {
    afterNextRender(() => {
      document.addEventListener("input", this.refuseAlias);
    });
  }

  ngOnDestroy(): void {
    this.refusalInjector.destroy();
    if (isPlatformBrowser(this.platformId)) {
      document.removeEventListener("input", this.refuseAlias);
    }
  }

  protected onCityFocus() {
    this.street.set("");
  }

  protected onTopics() {
    this.topics.set(["news"]);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

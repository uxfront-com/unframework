import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Field from "./field";
import Minimal from "./minimal";
import PrimaryToggle from "./primary-toggle";
import Toggle from "./toggle";
import { Component, ElementRef, computed, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-settings",
  imports: [Minimal, Toggle, PrimaryToggle, Field, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let focuses = this.focuses();
    <form
      aria-label="Settings"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <p id="settings-hint">Applies at once.</p>
      <uf-minimal
        #minimal
        [size]="'sm'"
        [class]="'wide'"
        [style]="{ 'margin-top': '4px' }"
        [ufAttributes]="{ id: 'minimal', 'aria-label': 'Minimal', 'aria-describedby': 'settings-hint', 'data-test': 'minimal' }"
        [ufListeners]="{ focus: () => onMinimalFocus() }"
      />
      <uf-toggle
        #toggle
        [size]="'sm'"
        [label]="'Toggle'"
        [class]="'wide'"
        [style]="{ 'margin-top': '4px' }"
        [ufAttributes]="{ id: 'toggle', 'aria-describedby': 'settings-hint', 'data-test': 'toggle' }"
        [ufListeners]="{ focus: () => onFocus() }"
      />
      <uf-primary-toggle
        #primary
        [label]="'Primary'"
        [class]="'wide'"
        [style]="{ 'margin-top': '4px' }"
        [ufAttributes]="{ id: 'primary', 'aria-describedby': 'settings-hint', 'data-test': 'primary' }"
        [ufListeners]="{ focus: () => onFocus_1() }"
      />
      <uf-field
        [label]="'Name'"
        [class]="'wide'"
        [style]="{ 'margin-top': '4px' }"
        [ufAttributes]="{ id: 'name', 'aria-describedby': 'settings-hint', 'data-test': 'name' }"
        [ufListeners]="{ focus: () => onFocus_2() }"
      />
      <p>Focuses: {{ focuses }}</p>
      <button type="button" (click)="onFocusMinimal()">Focus minimal</button>
      <button type="button" (click)="onFocusToggle()">Focus toggle</button>
      <button type="button" (click)="onFocusPrimary()">Focus primary</button>
    </form>
  `,
})
export default class Settings {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  private readonly minimalComponent = viewChild("minimal", { read: Minimal });
  private readonly minimal = computed<ElementRef<HTMLInputElement> | undefined>(() =>
    this.minimalComponent()?.ufElement(),
  );
  private readonly toggleComponent = viewChild("toggle", { read: Toggle });
  private readonly toggle = computed<ElementRef<HTMLInputElement> | undefined>(() =>
    this.toggleComponent()?.ufElement(),
  );
  private readonly primaryComponent = viewChild("primary", { read: PrimaryToggle });
  private readonly primary = computed<ElementRef<HTMLInputElement> | undefined>(() =>
    this.primaryComponent()?.ufElement(),
  );
  readonly ufElement = viewChild<ElementRef<HTMLFormElement>>("ufElement");
  protected readonly focuses = signal(0);

  protected onMinimalFocus() {
    this.focuses.update((focuses) => focuses + 1);
  }

  protected onFocus() {
    this.focuses.update((focuses) => focuses + 1);
  }

  protected onFocus_1() {
    this.focuses.update((focuses) => focuses + 1);
  }

  protected onFocus_2() {
    this.focuses.update((focuses) => focuses + 1);
  }

  protected onFocusMinimal() {
    this.minimal()?.nativeElement.focus();
  }

  protected onFocusToggle() {
    this.toggle()?.nativeElement.focus();
  }

  protected onFocusPrimary() {
    this.primary()?.nativeElement.focus();
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

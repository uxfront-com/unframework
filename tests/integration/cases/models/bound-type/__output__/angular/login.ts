import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Field from "./field";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-login",
  imports: [Field, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let secret = this.secret();
    @let type = this.type();
    <form
      aria-label="Sign in"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-field [label]="'Password'" [type]="type" [(value)]="this.secret" />
      <button
        type="button"
        (mousedown)="keepFocus($event)"
        (click)="toggle()"
      >{{ type === "password" ? "Show password" : "Hide password" }}</button>
      <output>{{ secret }}</output>
    </form>
  `,
})
export default class Login {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLFormElement>>("ufElement");
  protected readonly secret = signal("");
  protected readonly type = signal<"password" | "text">("password");

  protected keepFocus(event: MouseEvent) {
    event.preventDefault();
  }

  protected toggle() {
    this.type.set(this.type() === "password" ? "text" : "password");
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

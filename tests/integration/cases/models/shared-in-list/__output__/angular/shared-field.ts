import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Faded from "./faded";
import Grid from "./grid";
import Notes from "./notes";
import Owned from "./owned";
import Rows from "./rows";
import Slots from "./slots";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

export interface SharedFieldProps {
  part: "rows" | "notes" | "grid" | "slots" | "owned" | "faded";
}

@Component({
  selector: "uf-shared-field",
  imports: [Rows, Notes, Grid, Slots, Owned, Faded, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let part = this.part();
    <main
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @if (part === "rows") {
        <uf-rows />
      }
      @if (part === "notes") {
        <uf-notes />
      }
      @if (part === "grid") {
        <uf-grid />
      }
      @if (part === "slots") {
        <uf-slots />
      }
      @if (part === "owned") {
        <uf-owned />
      }
      @if (part === "faded") {
        <uf-faded />
      }
    </main>
  `,
})
export default class SharedField {
  readonly part = input.required<"rows" | "notes" | "grid" | "slots" | "owned" | "faded">();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

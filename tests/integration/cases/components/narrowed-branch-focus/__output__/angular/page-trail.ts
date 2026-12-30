import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import TrailButton from "./trail-button";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

export type Stop = { kind: "gap"; key: string } | { kind: "page"; key: string; page: number };

export interface PageTrailProps {
  lead: Stop;
  stops: Stop[];
  current: number;
}

@Component({
  selector: "uf-page-trail",
  imports: [TrailButton, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let lead = this.lead();
    @let stops = this.stops();
    @let current = this.current();
    <nav
      class="page-trail"
      aria-label="Pages"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      @if (lead.kind === "gap") {
        <span>…</span>
      } @else {
        <uf-trail-button [page]="lead.page" [active]="lead.page === current ? 'true' : 'false'" />
      }
      @if (lead.kind === "gap") {
        <span>…</span>
      } @else {
        <button
          type="button"
          [class]="lead.page === current ? 'on' : 'off'"
        >{{ "Go to " + lead.page }}</button>
      }
      @if (lead.kind === "gap") {
        <span>…</span>
      } @else {
        <button
          type="button"
        ><b>{{ lead.page === current ? "here" : "there" }}</b>{{ " at " + lead.page }}</button>
      }
      <ul>
        @for (stop of stops; track stop.key) {
          <li>
            @if (stop.kind === "gap") {
              <span>…</span>
            } @else {
              <uf-trail-button
                [page]="stop.page"
                [active]="stop.page === current ? 'true' : 'false'"
              />
            }
            @if (stop.kind === "gap") {
              <span>…</span>
            } @else {
              <button
                type="button"
                [class]="stop.page === current ? 'on' : 'off'"
              >{{ "Go to " + stop.page }}</button>
            }
            @if (stop.kind === "gap") {
              <span>…</span>
            } @else {
              <button
                type="button"
              ><b>{{ stop.page === current ? "here" : "there" }}</b>{{ " at " + stop.page }}</button>
            }
          </li>
        }
      </ul>
    </nav>
  `,
})
export default class PageTrail {
  readonly lead = input.required<Stop>();
  readonly stops = input.required<Stop[]>();
  readonly current = input.required<number>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

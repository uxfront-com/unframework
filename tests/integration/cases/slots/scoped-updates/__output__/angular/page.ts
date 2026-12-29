import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Roster, { RosterMember } from "./roster";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

@Component({
  selector: "uf-page",
  imports: [Roster, RosterMember, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let last = this.last();
    <section
      class="page"
      aria-label="Page"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-roster>
        <ng-template
          ufRosterMember
          let-member="member"
          let-note="note"
          let-index="index"
          let-kind="kind"
        >
          <span
            [attr.data-name]="'member-' + member.id"
            [attr.data-kind]="kind"
            [attr.title]="member.name"
          >{{ index + 1 }}. {{ member.name }}&ngsp;@if (note) {<em>{{ note.toUpperCase() }}</em>} @else {<i>No note</i>}<input
            type="text"
            [attr.aria-label]="'Reply to ' + member.id"
          /><button type="button" (click)="pick(member.name)">Pick {{ member.id }}</button></span>
        </ng-template>
      </uf-roster>
      <output>{{ last }}</output>
    </section>
  `,
})
export default class Page {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly last = signal("none");

  protected pick(name: string) {
    this.last.set(name);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

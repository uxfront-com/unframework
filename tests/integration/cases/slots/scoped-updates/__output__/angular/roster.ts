import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  Directive,
  ElementRef,
  TemplateRef,
  contentChild,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";

interface Member {
  id: string;
  name: string;
  note: string | null;
}

/** What a template of `Roster`'s `member` slot reads: the slot's props. */
export type RosterMemberContext = {
  member: Member;
  note: string | null;
  index: number;
  kind: "a" | "b";
};

/** A template of `Roster`'s `member` slot, its `let-` variables typed (ADR-0056). */
@Directive({ selector: "ng-template[ufRosterMember]" })
export class RosterMember {
  static ngTemplateContextGuard(
    _directive: RosterMember,
    _context: unknown,
  ): _context is RosterMemberContext & { $implicit: RosterMemberContext } {
    return true;
  }
}

@Component({
  selector: "uf-roster",
  imports: [NgTemplateOutlet, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let members = this.members();
    <form
      class="roster"
      aria-label="Roster"
      (submit)="update($event)"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <ul aria-label="Members">
        @for (member of members; track member.id; let index = $index) {
          <li>
            @if (this.memberTemplate(); as template) {
              <ng-container
                [ngTemplateOutlet]="template"
                [ngTemplateOutletInjector]="'outlet'"
                [ngTemplateOutletContext]="{ $implicit: { member: member, note: member.note, index: index, kind: member.note ? 'a' : 'b' }, member: member, note: member.note, index: index, kind: member.note ? 'a' : 'b' }"
              />
            }
          </li>
        }
      </ul>
      <button type="submit">Update member</button>
    </form>
    <ng-content select="[ufRosterMember]" />
  `,
})
export default class Roster {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  protected readonly memberTemplate = contentChild(RosterMember, { read: TemplateRef });
  readonly ufElement = viewChild<ElementRef<HTMLFormElement>>("ufElement");
  protected readonly members = signal<Array<Member>>([
    { id: "x", name: "Xray", note: null },
    { id: "y", name: "Yankee", note: "Away" },
  ]);

  protected update(event: SubmitEvent) {
    event.preventDefault();
    this.members.set(
      this.members().map((member) =>
        member.id === "x" ? { id: "x", name: "Xenon", note: "Back" } : member,
      ),
    );
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

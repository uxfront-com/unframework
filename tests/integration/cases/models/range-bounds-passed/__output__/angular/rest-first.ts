import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { NumberText } from "./_unframework/NumberText";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import { modelText } from "./_unframework/modelText";
import { writeModelText } from "./_unframework/writeModelText";
import {
  Component,
  ElementRef,
  type OnInit,
  inject,
  input,
  linkedSignal,
  untracked,
  viewChild,
} from "@angular/core";

@Component({
  selector: "uf-rest-first",
  imports: [ScopeAttributes, Fallthrough, NumberText],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let name = this.name();
    <label
      [ufScope]="this.host"
      #ufElement
    >{{ name }}&ngsp;<input
      type="range"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      #levelField
      [ufNumberText]="modelText(levelField, this.level(), { number: true })"
      (input)="writeModelText(this.level, levelField, { number: true })"
      [class]="this.class()"
      [style]="this.style()"
    /></label>
  `,
})
export default class RestFirst implements OnInit {
  readonly name = input.required<string>();
  readonly start = input.required<number>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLLabelElement>>("ufElement");
  protected readonly level = linkedSignal(() => untracked(() => this.start()));
  protected readonly modelText = modelText;
  protected readonly writeModelText = writeModelText;

  ngOnInit(): void {
    // Read once the inputs are set: these keep the values they start with.
    this.level();
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

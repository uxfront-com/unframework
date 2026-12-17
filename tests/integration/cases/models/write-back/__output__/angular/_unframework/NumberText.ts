import {
  Directive,
  ElementRef,
  type OnChanges,
  Renderer2,
  type SimpleChanges,
  inject,
  input,
} from "@angular/core";

/**
 * Shows a number field its model's text, where the field's own differs: a half-typed `-` reads
 * as `""`, and setting that again would wipe it (ADR-0152).
 */
@Directive({ selector: "[ufNumberText]" })
export class NumberText implements OnChanges {
  readonly ufNumberText = input.required<string>();
  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);

  ngOnChanges({ ufNumberText: change }: SimpleChanges): void {
    const field = this.element.nativeElement;
    const text = this.ufNumberText();
    if (change?.firstChange || field.value !== text)
      this.renderer.setProperty(field, "value", text);
  }
}

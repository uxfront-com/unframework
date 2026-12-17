import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import Level from "./level";
import { Component, ElementRef, computed, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-outline",
  imports: [Level, ScopeAttributes],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'", "[attr.title]": "null" },
  preserveWhitespaces: false,
  template: `
    @let title = this.title() ?? this.ufPassed()?.title;
    <uf-level
      [title]="title ? title.value : 'Book'"
      [class]="this.class()"
      [style]="this.style()"
      [ufAttributes]="this.ufAttributes()"
      [ufListeners]="this.ufListeners()"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-level [title]="'Part'">
        <uf-level [title]="'Chapter'" />
      </uf-level>
      <uf-level [title]="'Appendix'" />
    </uf-level>
  `,
})
export default class Outline {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly title = input<
    { value: ReturnType<Level["title"]> } | undefined,
    ReturnType<Level["title"]>
  >(undefined, { transform: (value) => ({ value }) });
  readonly ufPassed = input<{ title?: { value: ReturnType<Level["title"]> } }>();
  private readonly rootComponent = viewChild("ufElement", { read: Level });
  readonly ufElement = computed(() => this.rootComponent()?.ufElement());
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

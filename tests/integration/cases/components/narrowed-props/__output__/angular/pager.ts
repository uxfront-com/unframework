import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import PageButton from "./page-button";
import PageLink from "./page-link";
import QuietLink from "./quiet-link";
import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";

const pageHref = (href: string, page: string): string => href.replace("{page}", page);

@Component({
  selector: "uf-pager",
  imports: [PageButton, QuietLink, PageLink, ScopeAttributes, Fallthrough],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    @let href = this.href();
    @let quiet = this.quiet();
    @let rows = this.rows();
    @let copied = this.copied();
    <nav
      aria-label="Pages"
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <output>{{ copied }}</output>
      @if (href !== undefined) {
        <uf-page-button [label]="'copy'" (pick)="copy(href)" />
      }
      @if (href !== undefined) {
        <uf-page-button [label]="'first'">
          <small>{{ pageHref(href, "1") }}</small>
        </uf-page-button>
      }
      @if (href !== undefined) {
        @switch (quiet ? "QuietLink" : "PageLink") {
          @case ("QuietLink") {
            <uf-quiet-link [label]="'last'" [href]="'#last'">
              <small>{{ pageHref(href, "9") }}</small>
            </uf-quiet-link>
          } @case ("PageLink") {
            <uf-page-link [label]="'last'" [href]="'#last'">
              <small>{{ pageHref(href, "9") }}</small>
            </uf-page-link>
          }
        }
      }
      @if (href !== undefined) {
        @switch (quiet ? "em" : "strong") {
          @case ("em") {
            <em>{{ pageHref(href, "tag") }}</em>
          } @case ("strong") {
            <strong>{{ pageHref(href, "tag") }}</strong>
          }
        }
      }
      @if (href === undefined) {
        <uf-page-button [label]="'a'" />
      } @else {
        <uf-page-link [label]="'a'" [href]="pageHref(href, 'a')" />
      }
      @if (href !== undefined) {
        <uf-page-link [label]="'b'" [href]="pageHref(href, 'b')" />
      } @else {
        <uf-page-button [label]="'b'" />
      }
      @if (href === undefined) {
        <uf-page-button [label]="'c'" />
      } @else {
        <span>
          <uf-page-link [label]="'c'" [href]="pageHref(href, 'c')" />
        </span>
      }
      @if (href !== undefined) {
        <span>
          <uf-page-link [label]="'d'" [href]="pageHref(href, 'd')" />
        </span>
      } @else {
        <uf-page-button [label]="'d'" />
      }
      @if (href === undefined) {
        <uf-page-button [label]="'e'" />
      } @else {
        @switch (quiet ? "QuietLink" : "PageLink") {
          @case ("QuietLink") {
            <uf-quiet-link [label]="'e'" [href]="pageHref(href, 'e')" />
          } @case ("PageLink") {
            <uf-page-link [label]="'e'" [href]="pageHref(href, 'e')" />
          }
        }
      }
      @if (href !== undefined) {
        @switch (quiet ? "QuietLink" : "PageLink") {
          @case ("QuietLink") {
            <uf-quiet-link [label]="'f'" [href]="pageHref(href, 'f')" />
          } @case ("PageLink") {
            <uf-page-link [label]="'f'" [href]="pageHref(href, 'f')" />
          }
        }
      } @else {
        <uf-page-button [label]="'f'" />
      }
      @if (href === undefined) {
        <uf-page-button [label]="'g'" />
      } @else {
        <span>
          @switch (quiet ? "QuietLink" : "PageLink") {
            @case ("QuietLink") {
              <uf-quiet-link [label]="'g'" [href]="pageHref(href, 'g')" />
            } @case ("PageLink") {
              <uf-page-link [label]="'g'" [href]="pageHref(href, 'g')" />
            }
          }
        </span>
      }
      @if (href !== undefined) {
        <span>
          @switch (quiet ? "QuietLink" : "PageLink") {
            @case ("QuietLink") {
              <uf-quiet-link [label]="'h'" [href]="pageHref(href, 'h')" />
            } @case ("PageLink") {
              <uf-page-link [label]="'h'" [href]="pageHref(href, 'h')" />
            }
          }
        </span>
      } @else {
        <uf-page-button [label]="'h'" />
      }
      <ul>
        @for (row of rows; track row) {
          <li>
            @if (href === undefined) {
              <uf-page-button [label]="row + 'a'" />
            } @else {
              <uf-page-link [label]="row + 'a'" [href]="pageHref(href, row + 'a')" />
            }
            @if (href !== undefined) {
              <uf-page-link [label]="row + 'b'" [href]="pageHref(href, row + 'b')" />
            } @else {
              <uf-page-button [label]="row + 'b'" />
            }
            @if (href === undefined) {
              <uf-page-button [label]="row + 'c'" />
            } @else {
              <span>
                <uf-page-link [label]="row + 'c'" [href]="pageHref(href, row + 'c')" />
              </span>
            }
            @if (href !== undefined) {
              <span>
                <uf-page-link [label]="row + 'd'" [href]="pageHref(href, row + 'd')" />
              </span>
            } @else {
              <uf-page-button [label]="row + 'd'" />
            }
            @if (href === undefined) {
              <uf-page-button [label]="row + 'e'" />
            } @else {
              @switch (quiet ? "QuietLink" : "PageLink") {
                @case ("QuietLink") {
                  <uf-quiet-link [label]="row + 'e'" [href]="pageHref(href, row + 'e')" />
                } @case ("PageLink") {
                  <uf-page-link [label]="row + 'e'" [href]="pageHref(href, row + 'e')" />
                }
              }
            }
            @if (href !== undefined) {
              @switch (quiet ? "QuietLink" : "PageLink") {
                @case ("QuietLink") {
                  <uf-quiet-link [label]="row + 'f'" [href]="pageHref(href, row + 'f')" />
                } @case ("PageLink") {
                  <uf-page-link [label]="row + 'f'" [href]="pageHref(href, row + 'f')" />
                }
              }
            } @else {
              <uf-page-button [label]="row + 'f'" />
            }
            @if (href === undefined) {
              <uf-page-button [label]="row + 'g'" />
            } @else {
              <span>
                @switch (quiet ? "QuietLink" : "PageLink") {
                  @case ("QuietLink") {
                    <uf-quiet-link [label]="row + 'g'" [href]="pageHref(href, row + 'g')" />
                  } @case ("PageLink") {
                    <uf-page-link [label]="row + 'g'" [href]="pageHref(href, row + 'g')" />
                  }
                }
              </span>
            }
            @if (href !== undefined) {
              <span>
                @switch (quiet ? "QuietLink" : "PageLink") {
                  @case ("QuietLink") {
                    <uf-quiet-link [label]="row + 'h'" [href]="pageHref(href, row + 'h')" />
                  } @case ("PageLink") {
                    <uf-page-link [label]="row + 'h'" [href]="pageHref(href, row + 'h')" />
                  }
                }
              </span>
            } @else {
              <uf-page-button [label]="row + 'h'" />
            }
          </li>
        }
      </ul>
    </nav>
  `,
})
export default class Pager {
  readonly href = input<string>();
  readonly quiet = input.required<boolean>();
  readonly rows = input.required<string[]>();
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLElement>>("ufElement");
  protected readonly copied = signal("");
  protected readonly pageHref = pageHref;

  protected copy(value: string) {
    this.copied.set(value);
  }
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

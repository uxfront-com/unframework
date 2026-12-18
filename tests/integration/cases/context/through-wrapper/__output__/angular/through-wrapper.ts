import { Fallthrough } from "./_unframework/Fallthrough";
import type { Listeners } from "./_unframework/Listeners";
import { ScopeAttributes } from "./_unframework/ScopeAttributes";
import BoxedWrapper, { BoxedWrapperDefault } from "./boxed-wrapper";
import ForwardingWrapper, { ForwardingWrapperDefault } from "./forwarding-wrapper";
import NameProvider from "./name-provider";
import NameReader from "./name-reader";
import NameWrapper, { NameWrapperDefault } from "./name-wrapper";
import OuterWrapper, { OuterWrapperDefault } from "./outer-wrapper";
import TitledWrapper, { TitledWrapperTitle } from "./titled-wrapper";
import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

@Component({
  selector: "uf-through-wrapper",
  imports: [
    NameProvider,
    NameReader,
    NameWrapper,
    ForwardingWrapper,
    BoxedWrapper,
    TitledWrapper,
    OuterWrapper,
    NameWrapperDefault,
    ForwardingWrapperDefault,
    BoxedWrapperDefault,
    TitledWrapperTitle,
    OuterWrapperDefault,
    ScopeAttributes,
    Fallthrough,
  ],
  host: { "[attr.class]": "null", "[attr.style]": "'display: contents;'" },
  preserveWhitespaces: false,
  template: `
    <div
      [class]="this.class()"
      [style]="this.style()"
      [ufFallthrough]="{ attributes: this.ufAttributes(), listeners: this.ufListeners() }"
      [ufScope]="this.host"
      #ufElement
    >
      <uf-name-provider [name]="'direct'">
        <uf-name-reader />
      </uf-name-provider>
      <uf-name-wrapper [name]="'wrapped'">
        <ng-template ufNameWrapperDefault>
          <uf-name-reader />
        </ng-template>
      </uf-name-wrapper>
      <uf-forwarding-wrapper [name]="'forwarded'">
        <ng-template ufForwardingWrapperDefault>
          <uf-name-reader />
        </ng-template>
      </uf-forwarding-wrapper>
      <uf-boxed-wrapper [name]="'boxed'">
        <ng-template ufBoxedWrapperDefault>
          <uf-name-reader />
        </ng-template>
      </uf-boxed-wrapper>
      <uf-titled-wrapper [name]="'titled'">
        <ng-template ufTitledWrapperTitle>
          <uf-name-reader />
        </ng-template>
      </uf-titled-wrapper>
      <uf-outer-wrapper [name]="'outer'">
        <ng-template ufOuterWrapperDefault>
          <uf-name-reader />
        </ng-template>
      </uf-outer-wrapper>
      <uf-name-provider [name]="'shadowed'">
        <uf-name-wrapper [name]="'shadowing'">
          <ng-template ufNameWrapperDefault>
            <uf-name-reader />
          </ng-template>
        </uf-name-wrapper>
      </uf-name-provider>
      <uf-name-wrapper [name]="'unread'" />
      <uf-name-reader />
    </div>
  `,
})
export default class ThroughWrapper {
  readonly class = input<string>();
  readonly style = input<Record<string, string | null | undefined>>();
  readonly ufAttributes = input<Record<string, unknown>>();
  readonly ufListeners = input<Listeners>();
  readonly ufElement = viewChild<ElementRef<HTMLDivElement>>("ufElement");
  protected readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
}

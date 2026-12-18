import BoxedWrapper from "./BoxedWrapper";
import ForwardingWrapper from "./ForwardingWrapper";
import NameProvider from "./NameProvider";
import NameReader from "./NameReader";
import NameWrapper from "./NameWrapper";
import OuterWrapper from "./OuterWrapper";
import TitledWrapper from "./TitledWrapper";
import type { ComponentPropsWithRef } from "react";

export type ThroughWrapperAttributes = Omit<ComponentPropsWithRef<"div">, "children">;

export default function ThroughWrapper({
  className,
  style,
  ...attributes
}: ThroughWrapperAttributes) {
  return (
    <div className={className} style={style} {...attributes}>
      <NameProvider name="direct">
        <NameReader />
      </NameProvider>
      <NameWrapper name="wrapped">
        <NameReader />
      </NameWrapper>
      <ForwardingWrapper name="forwarded">
        <NameReader />
      </ForwardingWrapper>
      <BoxedWrapper name="boxed">
        <NameReader />
      </BoxedWrapper>
      <TitledWrapper name="titled" title={<NameReader />} />
      <OuterWrapper name="outer">
        <NameReader />
      </OuterWrapper>
      <NameProvider name="shadowed">
        <NameWrapper name="shadowing">
          <NameReader />
        </NameWrapper>
      </NameProvider>
      <NameWrapper name="unread" />
      <NameReader />
    </div>
  );
}

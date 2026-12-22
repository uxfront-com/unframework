import BoxedWrapper from "./BoxedWrapper";
import ForwardingWrapper from "./ForwardingWrapper";
import NameProvider from "./NameProvider";
import NameReader from "./NameReader";
import NameWrapper from "./NameWrapper";
import OuterWrapper from "./OuterWrapper";
import TitledWrapper from "./TitledWrapper";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function ThroughWrapper(
  props: Omit<ComponentProps<"div">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  return (
    <div {...props}>
      <NameProvider name="direct">
        <NameReader />
      </NameProvider>
      <NameWrapper name="wrapped">
        <NameReader />
      </NameWrapper>
      <ForwardingWrapper name="forwarded">{[<NameReader />]}</ForwardingWrapper>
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

import BoxedWrapper from "./BoxedWrapper";
import ForwardingWrapper from "./ForwardingWrapper";
import NameProvider from "./NameProvider";
import NameReader from "./NameReader";
import NameWrapper from "./NameWrapper";
import OuterWrapper from "./OuterWrapper";
import TitledWrapper from "./TitledWrapper";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"div">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <div class={className} style={style} {...attributes}>
      <NameProvider name="direct">
        <NameReader />
      </NameProvider>
      <NameWrapper name="wrapped">
        <NameReader />
      </NameWrapper>
      <ForwardingWrapper name="forwarded" default$={() => <NameReader />} />
      <BoxedWrapper name="boxed">
        <NameReader />
      </BoxedWrapper>
      <TitledWrapper name="titled" title$={() => <NameReader />} />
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
});

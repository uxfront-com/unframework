import BoxedWrapper from "./BoxedWrapper.uf.tsx";
import ForwardingWrapper from "./ForwardingWrapper.uf.tsx";
import NameProvider from "./NameProvider.uf.tsx";
import NameReader from "./NameReader.uf.tsx";
import NameWrapper from "./NameWrapper.uf.tsx";
import OuterWrapper from "./OuterWrapper.uf.tsx";
import TitledWrapper from "./TitledWrapper.uf.tsx";

export default function ThroughWrapper() {
  return (
    <div>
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
      <TitledWrapper name="titled">{{ title: () => <NameReader /> }}</TitledWrapper>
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

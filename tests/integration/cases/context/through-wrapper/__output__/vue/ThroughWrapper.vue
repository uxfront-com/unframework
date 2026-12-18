<script setup lang="ts">
import BoxedWrapper from "./BoxedWrapper.vue";
import ForwardingWrapper from "./ForwardingWrapper.vue";
import NameProvider from "./NameProvider.vue";
import NameReader from "./NameReader.vue";
import NameWrapper from "./NameWrapper.vue";
import OuterWrapper from "./OuterWrapper.vue";
import TitledWrapper from "./TitledWrapper.vue";
</script>

<template>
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
    <TitledWrapper name="titled">
      <template #title>
        <NameReader />
      </template>
    </TitledWrapper>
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
</template>

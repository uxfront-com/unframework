<script setup lang="ts">
import LateField from "./LateField.vue";
import LateRoot from "./LateRoot.vue";
import Opener from "./Opener.vue";
import Panel from "./Panel.vue";

export interface PopoverMenuProps {
  mode?: "auto" | "manual";
  target?: string;
  action?: "toggle" | "show" | "hide";
}

const {
  mode = undefined,
  target = undefined,
  action = undefined,
} = defineProps<PopoverMenuProps>();
</script>

<template>
  <div class="menus">
    <button
      type="button"
      v-bind="{ popovertarget: 'tips', popovertargetaction: 'toggle' }"
    >Tips</button>
    <div id="tips" v-bind="{ popover: 'auto' }">Press Escape to close.</div>
    <input
      type="button"
      value="Open"
      v-bind="{ popovertarget: target, popovertargetaction: action }"
    />
    <button
      type="button"
      v-bind="{ popovertarget: target, popovertargetaction: action }"
    >Bound</button>
    <input
      type="button"
      value="Static"
      v-bind="{ popovertarget: 'tips', popovertargetaction: 'toggle' }"
    />
    <input v-bind="{ popovertarget: target }" aria-label="bare" />
    <Opener label="Passed" v-bind="{ popovertarget: target, popovertargetaction: 'show' }" />
    <Opener label="Panel" v-bind="{ popover: mode }" />
    <div v-bind="Object({ popover: 'manual' })">Bare</div>
    <Panel id="rest" label="Rest" title="From the consumer" />
    <Panel label="Manual" v-bind="{ popover: 'manual' }" />
    <LateRoot id="late" name="Late" :link="true" title="From the consumer" />
    <LateField id="field" aria-label="Late field" />
    <div id="news" v-bind="{ popover: mode }">News</div>
  </div>
</template>

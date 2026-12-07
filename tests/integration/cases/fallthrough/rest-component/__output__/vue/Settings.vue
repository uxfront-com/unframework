<script setup lang="ts">
import Field from "./Field.vue";
import Minimal from "./Minimal.vue";
import PrimaryToggle from "./PrimaryToggle.vue";
import Toggle from "./Toggle.vue";
import { computed, ref, useTemplateRef } from "vue";

const focuses = ref(0);

const minimalComponent = useTemplateRef<{ ufElement: HTMLInputElement | null }>("minimalComponent");
const minimal = computed(() => minimalComponent.value?.ufElement ?? null);

const toggleComponent = useTemplateRef<{ ufElement: HTMLInputElement | null }>("toggleComponent");
const toggle = computed(() => toggleComponent.value?.ufElement ?? null);

const primaryComponent = useTemplateRef<{ ufElement: HTMLInputElement | null }>("primaryComponent");
const primary = computed(() => primaryComponent.value?.ufElement ?? null);
</script>

<template>
  <form aria-label="Settings">
    <p id="settings-hint">Applies at once.</p>
    <Minimal
      id="minimal"
      ref="minimalComponent"
      size="sm"
      aria-label="Minimal"
      aria-describedby="settings-hint"
      data-test="minimal"
      class="wide"
      style="margin-top: 4px"
      @focus="() => focuses++"
    />
    <Toggle
      id="toggle"
      ref="toggleComponent"
      size="sm"
      label="Toggle"
      aria-describedby="settings-hint"
      data-test="toggle"
      class="wide"
      style="margin-top: 4px"
      @focus="() => focuses++"
    />
    <PrimaryToggle
      id="primary"
      ref="primaryComponent"
      label="Primary"
      aria-describedby="settings-hint"
      data-test="primary"
      class="wide"
      style="margin-top: 4px"
      @focus="() => focuses++"
    />
    <Field
      id="name"
      label="Name"
      aria-describedby="settings-hint"
      data-test="name"
      class="wide"
      style="margin-top: 4px"
      @focus="() => focuses++"
    />
    <p>Focuses: {{ focuses }}</p>
    <button type="button" @click="minimal?.focus()">Focus minimal</button>
    <button type="button" @click="toggle?.focus()">Focus toggle</button>
    <button type="button" @click="primary?.focus()">Focus primary</button>
  </form>
</template>

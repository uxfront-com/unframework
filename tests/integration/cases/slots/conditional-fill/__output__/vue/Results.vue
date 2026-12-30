<script setup lang="ts">
import Listing from "./Listing.vue";

const { searching, emptyLabel } = defineProps<{ searching: boolean; emptyLabel: string }>();
defineSlots<{ empty?(): unknown }>();
</script>

<template>
  <div class="results">
    <Listing label="Else">
      <template #empty>
        <p v-if="searching">None</p>
        <template v-else>
          <slot name="empty">{{ emptyLabel }}</slot>
        </template>
      </template>
    </Listing>
    <Listing label="Then">
      <template #empty>
        <template v-if="!searching">
          <slot name="empty">{{ emptyLabel }}</slot>
        </template>
        <p v-else>None</p>
      </template>
    </Listing>
    <Listing label="And">
      <template #empty>
        <template v-if="!searching">
          <slot name="empty">{{ emptyLabel }}</slot>
        </template>
      </template>
    </Listing>
    <Listing label="Element">
      <template #empty>
        <p v-if="searching">None</p>
        <em v-else>
          <slot name="empty">{{ emptyLabel }}</slot>
        </em>
      </template>
    </Listing>
    <Listing label="Nested">
      <template #empty>
        <template v-if="!searching">
          <p v-if="emptyLabel === ''">Blank</p>
          <template v-else>
            <slot name="empty">{{ emptyLabel }}</slot>
          </template>
        </template>
        <p v-else>None</p>
      </template>
    </Listing>
  </div>
</template>

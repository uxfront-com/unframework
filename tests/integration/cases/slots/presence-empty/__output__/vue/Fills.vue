<script setup lang="ts">
import Captioned from "./Captioned.vue";
import Memo from "./Memo.vue";
import Relay from "./Relay.vue";
import Titled from "./Titled.vue";
import Whisper from "./Whisper.vue";
import { computed, ref } from "vue";

const on = ref(false);
const items = computed(() => (on.value ? ["List on"] : []));
</script>

<template>
  <div class="fills">
    <Memo label="None" />
    <Memo label="Space" />
    <Memo label="Null" />
    <Memo label="Undefined" />
    <Memo label="Fragment" />
    <Memo label="Returns null" />
    <Memo label="Ternary">
      <p v-if="on">Ternary on</p>
    </Memo>
    <Memo label="And">
      <p v-if="on">And on</p>
    </Memo>
    <Memo label="Text">{{ on ? "Text on" : "" }}</Memo>
    <Memo label="List">
      <p v-for="item in items" :key="item">{{ item }}</p>
    </Memo>
    <Memo label="Child">
      <Whisper :show="on" />
    </Memo>
    <Relay label="Relay filled">
      <p>Relayed body</p>
    </Relay>
    <Relay label="Relay empty" />
    <Titled label="Titled filled">
      <h3>Relayed title</h3>
    </Titled>
    <Titled label="Titled empty" />
    <Captioned label="Captioned filled">
      <template #caption>
        <p>Caption</p>
      </template>
    </Captioned>
    <Captioned label="Captioned empty" />
    <button type="button" @click="on = true">Turn on</button>
  </div>
</template>

<script setup lang="ts">
import Memo from "./Memo.vue";
import Relay from "./Relay.vue";
import Titled from "./Titled.vue";
import { ref } from "vue";

const on = ref(false);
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
    <Relay label="Relay filled">
      <p>Relayed body</p>
    </Relay>
    <Relay label="Relay empty" />
    <Titled label="Titled filled">
      <h3>Relayed title</h3>
    </Titled>
    <Titled label="Titled empty" />
    <button type="button" @click="on = true">Turn on</button>
  </div>
</template>

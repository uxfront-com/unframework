<script setup lang="ts">
import PageButton from "./PageButton.vue";
import PageLink from "./PageLink.vue";
import QuietLink from "./QuietLink.vue";
import { ref } from "vue";

const pageHref = (href: string, page: string): string => href.replace("{page}", page);

const {
  href = undefined,
  quiet,
  rows,
} = defineProps<{ href?: string; quiet: boolean; rows: string[] }>();

const copied = ref("");

function copy(value: string) {
  copied.value = value;
}
</script>

<template>
  <nav aria-label="Pages">
    <output>{{ copied }}</output>
    <PageButton v-if="href !== undefined" label="copy" @pick="() => copy(href)" />
    <PageButton v-if="href !== undefined" label="first">
      <small>{{ pageHref(href, "1") }}</small>
    </PageButton>
    <template v-if="href !== undefined">
      <component :is="quiet ? QuietLink : PageLink" label="last" href="#last">
        <small>{{ pageHref(href, "9") }}</small>
      </component>
    </template>
    <template v-if="href !== undefined">
      <component :is="quiet ? 'em' : 'strong'">{{ pageHref(href, "tag") }}</component>
    </template>
    <PageButton v-if="href === undefined" label="a" />
    <PageLink v-else label="a" :href="pageHref(href, 'a')" />
    <PageLink v-if="href !== undefined" label="b" :href="pageHref(href, 'b')" />
    <PageButton v-else label="b" />
    <PageButton v-if="href === undefined" label="c" />
    <span v-else>
      <PageLink label="c" :href="pageHref(href, 'c')" />
    </span>
    <span v-if="href !== undefined">
      <PageLink label="d" :href="pageHref(href, 'd')" />
    </span>
    <PageButton v-else label="d" />
    <PageButton v-if="href === undefined" label="e" />
    <template v-else>
      <component :is="quiet ? QuietLink : PageLink" label="e" :href="pageHref(href, 'e')" />
    </template>
    <template v-if="href !== undefined">
      <component :is="quiet ? QuietLink : PageLink" label="f" :href="pageHref(href, 'f')" />
    </template>
    <PageButton v-else label="f" />
    <PageButton v-if="href === undefined" label="g" />
    <span v-else>
      <component :is="quiet ? QuietLink : PageLink" label="g" :href="pageHref(href, 'g')" />
    </span>
    <span v-if="href !== undefined">
      <component :is="quiet ? QuietLink : PageLink" label="h" :href="pageHref(href, 'h')" />
    </span>
    <PageButton v-else label="h" />
    <ul>
      <li v-for="row in rows" :key="row">
        <PageButton v-if="href === undefined" :label="`${row}a`" />
        <PageLink v-else :label="`${row}a`" :href="pageHref(href, `${row}a`)" />
        <PageLink v-if="href !== undefined" :label="`${row}b`" :href="pageHref(href, `${row}b`)" />
        <PageButton v-else :label="`${row}b`" />
        <PageButton v-if="href === undefined" :label="`${row}c`" />
        <span v-else>
          <PageLink :label="`${row}c`" :href="pageHref(href, `${row}c`)" />
        </span>
        <span v-if="href !== undefined">
          <PageLink :label="`${row}d`" :href="pageHref(href, `${row}d`)" />
        </span>
        <PageButton v-else :label="`${row}d`" />
        <PageButton v-if="href === undefined" :label="`${row}e`" />
        <template v-else>
          <component
            :is="quiet ? QuietLink : PageLink"
            :label="`${row}e`"
            :href="pageHref(href, `${row}e`)"
          />
        </template>
        <template v-if="href !== undefined">
          <component
            :is="quiet ? QuietLink : PageLink"
            :label="`${row}f`"
            :href="pageHref(href, `${row}f`)"
          />
        </template>
        <PageButton v-else :label="`${row}f`" />
        <PageButton v-if="href === undefined" :label="`${row}g`" />
        <span v-else>
          <component
            :is="quiet ? QuietLink : PageLink"
            :label="`${row}g`"
            :href="pageHref(href, `${row}g`)"
          />
        </span>
        <span v-if="href !== undefined">
          <component
            :is="quiet ? QuietLink : PageLink"
            :label="`${row}h`"
            :href="pageHref(href, `${row}h`)"
          />
        </span>
        <PageButton v-else :label="`${row}h`" />
      </li>
    </ul>
  </nav>
</template>

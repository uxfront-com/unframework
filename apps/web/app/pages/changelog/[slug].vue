<script setup lang="ts">
import { CHANGELOG_LOCALE, changelogLinks } from "~/data/changelog";
import { CHANGELOG_URL } from "~/data/site";

// One entry, from content/changelog/<slug>.md. /changelog links to each one, and
// the prerender crawler follows those links.
const route = useRoute();
const path = `${CHANGELOG_URL}/${route.params.slug}`;

const { data: entry } = await useAsyncData(path, () =>
	queryCollection("changelog").path(path).first(),
);

if (!entry.value) {
	throw createError({ statusCode: 404, statusMessage: "Page not found", fatal: true });
}

useSeo({
	title: entry.value.title,
	description: entry.value.description,
	publishedAt: entry.value.date,
});
defineOgImage("Docs.takumi", {
	headline: "Changelog",
	title: entry.value.title,
	description: entry.value.description,
});
</script>

<template>
	<ChangelogPage v-if="entry" :back="{ label: 'Back to the changelog', to: CHANGELOG_URL }">
		<ChangelogEntry
			:entry="entry"
			:badge="entry.version"
			:locale="CHANGELOG_LOCALE"
			:links="changelogLinks(entry)"
		/>
	</ChangelogPage>
</template>

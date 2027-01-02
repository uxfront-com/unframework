<script setup lang="ts">
import { CHANGELOG_LOCALE, changelogLinks } from "~/data/changelog";

// Every entry, newest first, with its notes in full. The page is prerendered, so
// search engines, in-page search and readers without JavaScript all see them.
const { data: entries } = await useAsyncData("changelog", () =>
	queryCollection("changelog").order("date", "DESC").all(),
);

const title = "Changelog";
const description =
	"What each release of Unframework brings, from new language features to new tooling, and what it means for the components you compile.";

useSeo({ title, description, type: "website" });
defineOgImage("Docs.takumi", { headline: "Unframework", title, description });
</script>

<template>
	<ChangelogPage :title="title" :description="description">
		<ChangelogEntry
			v-for="entry in entries"
			:key="entry.path"
			:entry="entry"
			:badge="entry.version"
			:locale="CHANGELOG_LOCALE"
			:links="changelogLinks(entry)"
			listed
		/>
	</ChangelogPage>
</template>

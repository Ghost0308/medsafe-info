<script setup lang="ts">
import type { CleanSection } from '~/utils/labelText';
import { TONE_TAG, type SectionDef } from '~/utils/sections';

const props = defineProps<{
	def: SectionDef;
	clean: CleanSection;
	words: number;
	open: boolean;
	find: string;
	matches: number;
}>();
const emit = defineEmits<{ toggle: [] }>();

const root = ref<HTMLElement | null>(null);
const headingId = computed(() => `sec-${props.def.key}-title`);
const bodyId = computed(() => `sec-${props.def.key}-body`);
// A one-paragraph section has nothing more to show.
const collapsible = computed(() => props.clean.paragraphs.length > 1);
const shown = computed(() =>
	props.open || !collapsible.value ? props.clean.paragraphs : props.clean.paragraphs.slice(0, 1)
);

function toggle() {
	const closing = props.open;
	emit('toggle');
	// After hiding a long section, bring its heading back into view so you don't lose your place.
	if (closing) nextTick(() => root.value?.scrollIntoView({ block: 'nearest' }));
}
</script>

<template>
	<section
		:id="`sec-${def.key}`"
		ref="root"
		class="sect"
		:class="`tone-${def.tone}`"
		:aria-labelledby="headingId"
	>
		<div class="sect-head">
			<h3 :id="headingId">{{ def.title }}</h3>
			<span v-if="def.tone !== 'info'" class="sticker" :class="def.tone">{{ TONE_TAG[def.tone] }}</span>
			<span v-if="find && matches" class="hits">{{ matches }} {{ matches === 1 ? 'match' : 'matches' }}</span>
		</div>
		<p class="explain">{{ def.explain }}</p>
		<div :id="bodyId" class="sect-body" :class="{ clipped: collapsible && !open }">
			<p v-for="(para, i) in shown" :key="i">
				<strong v-if="para.lead" class="lead">{{ para.lead }}</strong>
				<LabelText :text="para.text" :find="find" />
			</p>
		</div>
		<button
			v-if="collapsible"
			type="button"
			class="text-btn more no-print"
			:aria-expanded="open"
			:aria-controls="bodyId"
			@click="toggle"
		>
			{{ open ? 'Show less' : `Read the whole section (${words.toLocaleString('en-GB')} words)` }}
		</button>
	</section>
</template>

<style scoped>
.sect {
	padding: 1.1rem 0 1.25rem;
	border-top: 3px solid var(--rule);
	scroll-margin-top: 1rem;
}

.sect-head {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 0.4rem 0.6rem;
}

h3 {
	font-size: var(--step-2);
	font-weight: 850;
	letter-spacing: -0.01em;
}

.hits {
	font-size: var(--step--1);
	font-weight: 800;
	background: var(--find);
	padding: 0.3rem 0.45rem;
	border-radius: 3px;
}

.explain {
	margin: 0.35rem 0 0;
	color: var(--ink-soft);
}

.sect-body {
	margin-top: 0.85rem;
	max-width: 70ch;
	font-size: 1.0625rem;
	line-height: 1.65;
}

.sect-body p {
	margin: 0 0 0.85rem;
}

.sect-body p:last-child {
	margin-bottom: 0;
}

/* Closed sections show the start of their first paragraph, so you know what's in them. */
.clipped p {
	display: -webkit-box;
	-webkit-line-clamp: 3;
	line-clamp: 3;
	-webkit-box-orient: vertical;
	overflow: hidden;
}

.lead {
	color: var(--rule);
	margin-right: 0.3rem;
}

.more {
	margin-top: 0.6rem;
}

@media print {
	.sect {
		break-inside: avoid-page;
	}

	.clipped p {
		display: block;
		overflow: visible;
	}
}
</style>

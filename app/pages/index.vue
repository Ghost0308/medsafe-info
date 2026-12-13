<script setup lang="ts">
import type { LabelSectionKey, NormalizedDrugLabel } from '../../shared/types/medsafe';
import { formatLabelDate } from '~/utils/labelDate';
import { cleanSection, countMatches, findPattern } from '~/utils/labelText';
import { SECTIONS, displayName, productTypeLabel, routeLabel } from '~/utils/sections';

const route = useRoute();
const router = useRouter();

const exampleDrugs = ['Ibuprofen', 'Lisinopril', 'Amoxicillin', 'Warfarin'];
// The sections the empty page explains, most serious first.
const guide = SECTIONS.filter((s) =>
	['boxedWarning', 'contraindications', 'warnings', 'drugInteractions', 'adverseReactions', 'indicationsAndUsage', 'dosageAndAdministration'].includes(s.key)
);

const term = computed(() => (typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 100) : ''));
const query = ref(term.value);
watch(term, (value) => {
	query.value = value;
});

const { data, status, error, refresh } = await useAsyncData(
	'label',
	() => (term.value ? $fetch<NormalizedDrugLabel>('/api/drug', { params: { q: term.value } }) : Promise.resolve(null)),
	{ watch: [term] }
);
const label = computed(() => (term.value ? (data.value ?? null) : null));
const pending = computed(() => Boolean(term.value) && status.value === 'pending');

// Kept for this visit only. Medicine searches are health data, so nothing goes in browser storage.
const recent = useState<string[]>('recent-lookups', () => []);
watch(
	label,
	(value) => {
		if (!value) return;
		const t = term.value;
		recent.value = [t, ...recent.value.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, 5);
	},
	{ immediate: true }
);

const searchInput = ref<HTMLInputElement | null>(null);
function submit() {
	const q = query.value.trim();
	if (!q) {
		searchInput.value?.focus();
		return;
	}
	if (q === term.value) refresh();
	else router.push({ query: { q } });
}

const name = computed(() => {
	const l = label.value;
	return l ? displayName(l.brandNames[0] ?? l.genericNames[0] ?? term.value) : '';
});
const generic = computed(() => {
	const g = label.value?.genericNames[0]?.toLowerCase();
	return g && g !== name.value.toLowerCase() ? g : null;
});
const facts = computed(() => {
	const l = label.value;
	if (!l) return '';
	return [productTypeLabel(l.productType), routeLabel(l.route)].filter(Boolean).join('. ');
});
const labelDate = computed(() => formatLabelDate(label.value?.effectiveDate));

useHead({
	title: () => (name.value ? `${name.value} label - MedSafe Info` : 'MedSafe Info - Read the safety label for any medicine')
});

/** Words a section can have and still start open. */
const OPEN_LIMIT = 450;

const sections = computed(() => {
	const l = label.value;
	if (!l) return [];
	return SECTIONS.flatMap((def) => {
		const raw = l[def.key];
		if (!raw) return [];
		const clean = cleanSection(raw, def.heading, { boxed: def.key === 'boxedWarning' });
		const plain = clean.paragraphs.map((p) => p.text).join(' ');
		const words = plain.split(/\s+/).filter(Boolean).length;
		// Important sections start open, unless they're so long they'd bury everything below them.
		return [{ def, clean, plain, words, open: def.open && words <= OPEN_LIMIT }];
	});
});
const boxed = computed(() => sections.value.find((s) => s.def.key === 'boxedWarning') ?? null);
const others = computed(() => sections.value.filter((s) => s.def.key !== 'boxedWarning'));

const find = ref('');
const findActive = computed(() => findPattern(find.value) !== null);
const matches = computed(() => {
	const out: Partial<Record<LabelSectionKey, number>> = {};
	for (const s of sections.value) out[s.def.key] = countMatches(s.plain, find.value);
	return out;
});
const totalMatches = computed(() => Object.values(matches.value).reduce((sum, n) => sum + (n ?? 0), 0));
const sectionsMatched = computed(() => Object.values(matches.value).filter((n) => (n ?? 0) > 0).length);

// Sections you've opened or closed yourself. Everything else follows its default,
// and a section with find matches opens so the matches are visible.
const opened = ref<Partial<Record<LabelSectionKey, boolean>>>({});
watch(label, () => {
	opened.value = {};
	find.value = '';
});
watch(find, () => {
	const next = { ...opened.value };
	for (const [key, n] of Object.entries(matches.value)) if (n) delete next[key as LabelSectionKey];
	opened.value = next;
});
function isOpen(key: LabelSectionKey, defaultOpen: boolean): boolean {
	return opened.value[key] ?? (defaultOpen || (findActive.value && (matches.value[key] ?? 0) > 0));
}
function toggle(key: LabelSectionKey, defaultOpen: boolean) {
	opened.value = { ...opened.value, [key]: !isOpen(key, defaultOpen) };
}
function setAll(open: boolean) {
	opened.value = Object.fromEntries(sections.value.map((s) => [s.def.key, open]));
}
function printLabel() {
	setAll(true);
	nextTick(() => window.print());
}

const other = ref('');
function checkPair() {
	const b = other.value.trim();
	if (!b) return;
	router.push({ path: '/check', query: { a: term.value, b } });
}

const errorStatus = computed(() => error.value?.statusCode ?? null);
const errorMessage = computed(() => {
	const body = error.value?.data as { statusMessage?: string } | undefined;
	return body?.statusMessage ?? error.value?.statusMessage ?? 'Something went wrong. Try again.';
});
</script>

<template>
	<main id="main">
		<section class="band">
			<div class="wrap hero" :class="{ compact: term }">
				<h1 :class="{ 'visually-hidden': term }">Read the safety label for any medicine</h1>
				<p v-if="!term" class="lede">
					Search by brand or generic name. You get the official FDA label with the most serious warnings first,
					in plain order and readable type.
				</p>
				<form class="sticker-label search" role="search" @submit.prevent="submit">
					<label for="drug" class="field-label">Medicine name</label>
					<div class="row">
						<input
							id="drug"
							ref="searchInput"
							v-model="query"
							class="input"
							type="search"
							name="q"
							autocomplete="off"
							autocapitalize="off"
							spellcheck="false"
							maxlength="100"
							placeholder="For example, ibuprofen or Lipitor"
						/>
						<button type="submit" class="btn" :disabled="pending">{{ pending ? 'Looking up' : 'Look up' }}</button>
					</div>
					<p class="examples">
						<template v-if="recent.length > 1 || (recent.length === 1 && recent[0] !== term)">
							Recent:
							<template v-for="(item, i) in recent" :key="item">
								<NuxtLink :to="{ query: { q: item } }">{{ item }}</NuxtLink>{{ i < recent.length - 1 ? ', ' : '' }}
							</template>
						</template>
						<template v-else>
							Try
							<template v-for="(item, i) in exampleDrugs" :key="item">
								<NuxtLink :to="{ query: { q: item } }">{{ item }}</NuxtLink>{{ i < exampleDrugs.length - 2 ? ', ' : i === exampleDrugs.length - 2 ? ' or ' : '' }}
							</template>
						</template>
					</p>
				</form>
			</div>
		</section>

		<div class="wrap body">
			<div v-if="pending" class="paper skeleton" role="status">
				<span class="visually-hidden">Looking up {{ term }}</span>
				<div class="sk sk-title" />
				<div class="sk sk-line short" />
				<div class="sk-bar" />
				<div v-for="n in 5" :key="n" class="sk sk-line" />
			</div>

			<div v-else-if="error" class="alert" role="alert">
				<template v-if="errorStatus === 404">
					<strong>No FDA label matches "{{ term }}".</strong>
					<p>Check the spelling, or try the generic name, like ibuprofen instead of a brand.</p>
				</template>
				<template v-else>
					<strong>{{ errorMessage }}</strong>
					<p><button type="button" class="text-btn" @click="refresh()">Try again</button></p>
				</template>
			</div>

			<div v-else-if="label" class="result">
				<aside class="rail no-print" aria-label="This label">
					<div class="rail-inner">
						<label for="find" class="rail-title">Find in this label</label>
						<input
							id="find"
							v-model="find"
							class="input find"
							type="search"
							autocomplete="off"
							placeholder="alcohol, grapefruit, driving"
						/>
						<p class="find-status" role="status">
							<template v-if="findActive">
								{{
									totalMatches
										? `${totalMatches} ${totalMatches === 1 ? 'match' : 'matches'} in ${sectionsMatched} ${sectionsMatched === 1 ? 'section' : 'sections'}`
										: 'Not on this label'
								}}
							</template>
						</p>
						<nav aria-label="Label sections">
							<ul class="toc">
								<li v-for="s in sections" :key="s.def.key">
									<a :href="`#sec-${s.def.key}`">
										<span class="swatch" :class="s.def.tone" />
										<span class="toc-title">{{ s.def.title }}</span>
										<span v-if="findActive && matches[s.def.key]" class="toc-hits">{{ matches[s.def.key] }}</span>
									</a>
								</li>
							</ul>
						</nav>
						<p class="rail-actions">
							<button type="button" class="text-btn" @click="setAll(true)">Open all</button>
							<button type="button" class="text-btn" @click="setAll(false)">Close all</button>
							<button type="button" class="text-btn" @click="printLabel">Print</button>
						</p>
					</div>
				</aside>

				<div class="label-col">
					<article class="paper label" :aria-labelledby="'drug-name'">
						<header class="label-head">
							<h2 id="drug-name" class="drug">{{ name }}</h2>
							<p v-if="generic" class="generic">Generic name: {{ generic }}</p>
							<p v-if="facts" class="facts">{{ facts }}.</p>
							<p class="source">
								<template v-if="label.manufacturer">Label from {{ label.manufacturer }}</template>
								<template v-if="labelDate">{{ label.manufacturer ? ', dated' : 'Label dated' }} {{ labelDate }}</template>
								<template v-if="label.manufacturer || labelDate">. </template>
								<a v-if="label.dailyMedUrl" :href="label.dailyMedUrl" target="_blank" rel="noopener noreferrer">
									Full label on DailyMed<span class="visually-hidden"> (opens in a new tab)</span>
								</a>
							</p>
						</header>
						<div class="bar" aria-hidden="true" />

						<section
							v-if="boxed"
							id="sec-boxedWarning"
							class="boxed"
							aria-labelledby="sec-boxedWarning-title"
						>
							<p class="boxed-kicker">Boxed warning</p>
							<h3 id="sec-boxedWarning-title">{{ boxed.clean.headline ?? 'Boxed warning' }}</h3>
							<p v-for="(para, i) in boxed.clean.paragraphs" :key="i" class="boxed-text">
								<LabelText :text="para.text" :find="find" />
							</p>
						</section>

						<LabelSection
							v-for="s in others"
							:key="s.def.key"
							:def="s.def"
							:clean="s.clean"
							:words="s.words"
							:open="isOpen(s.def.key, s.open)"
							:find="find"
							:matches="matches[s.def.key] ?? 0"
							@toggle="toggle(s.def.key, s.open)"
						/>

						<p v-if="!sections.length" class="empty-label">
							This label has no safety sections openFDA can split out. Read the full label on DailyMed.
						</p>
					</article>

					<form class="paper pair no-print" @submit.prevent="checkPair">
						<h2 class="pair-title">Taking something else as well?</h2>
						<label for="other" class="pair-label">Check {{ name }} against</label>
						<div class="row">
							<input
								id="other"
								v-model="other"
								class="input"
								type="search"
								autocomplete="off"
								maxlength="100"
								placeholder="Another medicine"
							/>
							<button type="submit" class="btn">Check</button>
						</div>
					</form>
				</div>
			</div>

			<section v-else class="guide" aria-labelledby="guide-title">
				<h2 id="guide-title">What you'll see for each medicine</h2>
				<p class="guide-intro">The label's sections, most serious first. The colour tells you how serious.</p>
				<dl class="guide-list">
					<div v-for="s in guide" :key="s.key" class="guide-item">
						<dt>
							<span class="swatch" :class="s.tone" />
							{{ s.title }}
						</dt>
						<dd>{{ s.explain }}</dd>
					</div>
				</dl>
			</section>
		</div>
	</main>
</template>

<style scoped>
.hero h1 {
	color: #ffffff;
	font-size: var(--step-4);
	font-weight: 900;
	letter-spacing: -0.025em;
	max-width: 16ch;
	margin: 0.75rem 0 0.75rem;
}

.lede {
	max-width: 52ch;
	margin: 0 0 1.5rem;
	font-size: var(--step-1);
	line-height: 1.45;
	color: #fff3e6;
}

.hero.compact {
	padding-block: 0.25rem 1.25rem;
}

.compact .sticker-label {
	padding-block: 1rem;
}

.search {
	max-width: 46rem;
}

.row {
	display: flex;
	gap: 0.6rem;
}

@media (max-width: 479px) {
	.row {
		flex-direction: column;
	}

	/* With a label showing, keep the search to one line so the label starts sooner. */
	.compact .row {
		flex-direction: row;
	}

	.compact .field-label {
		font-size: var(--step-0);
	}

	.compact .input,
	.compact .btn {
		font-size: var(--step-0);
		padding-block: 0.6rem;
	}

	.compact .btn {
		padding-inline: 0.9rem;
	}
}

.body {
	padding-top: 1.75rem;
}

.paper {
	background: var(--label);
	border-radius: 6px;
	padding: 1.25rem;
}

@media (min-width: 640px) {
	.paper {
		padding: 1.75rem 2rem;
	}
}

.result {
	display: grid;
	/* minmax(0, ...) so the swipeable section row can't widen the page on phones. */
	grid-template-columns: minmax(0, 1fr);
	gap: 1.25rem;
}

@media (min-width: 960px) {
	.result {
		grid-template-columns: 15.5rem minmax(0, 1fr);
		gap: 2rem;
		align-items: start;
	}

	.rail-inner {
		position: sticky;
		top: 1rem;
	}
}

.rail-title {
	display: block;
	font-weight: 800;
	margin-bottom: 0.4rem;
}

.find {
	font-size: var(--step-0);
	padding: 0.55rem 0.7rem;
}

.find-status {
	min-height: 1.4rem;
	margin: 0.4rem 0 0.6rem;
	font-size: var(--step--1);
	font-weight: 700;
	color: var(--ink-soft);
}

.toc {
	list-style: none;
	margin: 0;
	padding: 0;
	border-top: 2px solid var(--rule);
}

.toc a {
	display: flex;
	align-items: center;
	gap: 0.55rem;
	padding: 0.5rem 0.15rem;
	border-bottom: 1px solid var(--hair);
	color: var(--ink);
	text-decoration: none;
	font-weight: 600;
}

.toc a:hover .toc-title {
	text-decoration: underline;
}

.toc-title {
	flex: 1;
}

.toc-hits {
	font-size: var(--step--1);
	font-weight: 800;
	background: var(--find);
	padding: 0.15rem 0.4rem;
	border-radius: 3px;
}

/* On phones the section list becomes a row you swipe. */
@media (max-width: 959px) {
	.toc {
		display: flex;
		gap: 0.4rem;
		overflow-x: auto;
		border-top: 0;
		padding-bottom: 0.25rem;
		scrollbar-width: thin;
	}

	.toc a {
		border: 1px solid var(--hair);
		border-radius: 999px;
		background: var(--label);
		padding: 0.35rem 0.7rem;
		white-space: nowrap;
	}
}

.rail-actions {
	display: flex;
	flex-wrap: wrap;
	gap: 0.25rem 1rem;
	margin: 0.75rem 0 0;
}

.label-head {
	padding-bottom: 0.9rem;
}

.drug {
	font-size: var(--step-4);
	font-weight: 900;
	letter-spacing: -0.03em;
	line-height: 1;
	overflow-wrap: anywhere;
}

.generic {
	margin: 0.5rem 0 0;
	font-size: var(--step-1);
	font-weight: 600;
}

.facts {
	margin: 0.35rem 0 0;
	font-size: var(--step-1);
}

.source {
	margin: 0.6rem 0 0;
	color: var(--ink-soft);
	font-size: var(--step--1);
}

/* The Drug Facts bar under the name. It draws in once when a label loads. */
.bar {
	height: 8px;
	background: var(--rule);
	transform-origin: left center;
	animation: draw 520ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
}

@keyframes draw {
	from {
		transform: scaleX(0);
	}
}

/* The label's own black box. */
.boxed {
	border: 4px solid var(--rule);
	padding: 1rem 1.1rem 1.15rem;
	margin: 1.25rem 0 1.5rem;
	scroll-margin-top: 1rem;
}

.boxed-kicker {
	margin: 0;
	font-weight: 800;
	color: var(--serious);
}

.boxed h3 {
	font-size: var(--step-3);
	font-weight: 900;
	letter-spacing: -0.02em;
	margin-top: 0.2rem;
}

.boxed-text {
	margin: 0.75rem 0 0;
	max-width: 70ch;
	font-size: 1.0625rem;
	line-height: 1.65;
}

.empty-label {
	border-top: 3px solid var(--rule);
	padding-top: 1rem;
}

.pair {
	margin-top: 1.25rem;
}

.pair-title {
	font-size: var(--step-2);
	font-weight: 850;
}

.pair-label {
	display: block;
	margin: 0.4rem 0 0.6rem;
	color: var(--ink-soft);
}

.skeleton .sk {
	height: 1rem;
	border-radius: 3px;
	background: var(--counter);
	margin-top: 0.9rem;
	animation: pulse 1.2s ease-in-out infinite alternate;
}

.skeleton .sk-title {
	height: 3rem;
	width: 55%;
	margin-top: 0;
}

.skeleton .short {
	width: 35%;
}

.skeleton .sk-bar {
	height: 8px;
	background: var(--counter);
	margin: 1.25rem 0;
}

@keyframes pulse {
	to {
		opacity: 0.45;
	}
}

.guide h2 {
	font-size: var(--step-2);
	font-weight: 850;
}

.guide-intro {
	margin: 0.4rem 0 1rem;
	color: var(--ink-soft);
}

.guide-list {
	margin: 0;
	display: grid;
	gap: 0 2rem;
	border-top: 3px solid var(--rule);
}

@media (min-width: 760px) {
	.guide-list {
		grid-template-columns: 1fr 1fr;
	}
}

.guide-item {
	padding: 0.8rem 0;
	border-bottom: 1px solid var(--hair);
}

.guide-item dt {
	display: flex;
	align-items: center;
	gap: 0.55rem;
	font-weight: 800;
	font-size: var(--step-1);
	color: var(--rule);
}

.guide-item dd {
	margin: 0.2rem 0 0 1.25rem;
	color: var(--ink-soft);
}

@media print {
	.result {
		display: block;
	}

	.paper {
		padding: 0;
	}

	.bar {
		animation: none;
	}
}
</style>

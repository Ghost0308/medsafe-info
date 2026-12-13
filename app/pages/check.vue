<script setup lang="ts">
import type { InteractionResult } from '../../shared/types/medsafe';
import { findingSentence, verdict } from '~/utils/interactionText';
import { displayName } from '~/utils/sections';

const route = useRoute();
const router = useRouter();

const examplePairs: Array<[string, string]> = [
	['Warfarin', 'Ibuprofen'],
	['Warfarin', 'Simvastatin'],
	['Lisinopril', 'Ibuprofen']
];

function param(value: unknown): string {
	return typeof value === 'string' ? value.trim().slice(0, 100) : '';
}
const a = computed(() => param(route.query.a));
const b = computed(() => param(route.query.b));
const ready = computed(() => Boolean(a.value && b.value));

const drugA = ref(a.value);
const drugB = ref(b.value);
watch([a, b], ([nextA, nextB]) => {
	drugA.value = nextA;
	drugB.value = nextB;
});

const { data, status, error, refresh } = await useAsyncData(
	'interaction',
	() =>
		ready.value
			? $fetch<InteractionResult>('/api/interaction', { params: { a: a.value, b: b.value } })
			: Promise.resolve(null),
	{ watch: [a, b] }
);
const result = computed(() => (ready.value ? (data.value ?? null) : null));
const pending = computed(() => ready.value && status.value === 'pending');
const answer = computed(() => (result.value ? verdict(result.value) : null));
const nameA = computed(() => (result.value ? displayName(result.value.a.displayName) : a.value));
const nameB = computed(() => (result.value ? displayName(result.value.b.displayName) : b.value));

useHead({
	title: () => (ready.value ? `${a.value} and ${b.value} - MedSafe Info` : 'Check two medicines - MedSafe Info')
});

const inputA = ref<HTMLInputElement | null>(null);
const inputB = ref<HTMLInputElement | null>(null);
function submit() {
	const nextA = drugA.value.trim();
	const nextB = drugB.value.trim();
	if (!nextA) return inputA.value?.focus();
	if (!nextB) return inputB.value?.focus();
	if (nextA === a.value && nextB === b.value) refresh();
	else router.push({ query: { a: nextA, b: nextB } });
}

const errorMessage = computed(() => {
	const body = error.value?.data as { statusMessage?: string } | undefined;
	return body?.statusMessage ?? error.value?.statusMessage ?? 'Something went wrong. Try again.';
});
</script>

<template>
	<main id="main">
		<section class="band">
			<div class="wrap hero" :class="{ compact: ready }">
				<h1 :class="{ 'visually-hidden': ready }">Could two medicines interact?</h1>
				<p v-if="!ready" class="lede">
					This reads both FDA labels and shows you every place one mentions the other, or the other's drug class.
					It's a text search, not a clinical checker.
				</p>
				<form class="sticker-label pair-form" @submit.prevent="submit">
					<div class="fields">
						<div>
							<label for="drug-a" class="field-label">First medicine</label>
							<input
								id="drug-a"
								ref="inputA"
								v-model="drugA"
								class="input"
								type="search"
								autocomplete="off"
								maxlength="100"
								placeholder="For example, warfarin"
							/>
						</div>
						<span class="plus" aria-hidden="true">+</span>
						<div>
							<label for="drug-b" class="field-label">Second medicine</label>
							<input
								id="drug-b"
								ref="inputB"
								v-model="drugB"
								class="input"
								type="search"
								autocomplete="off"
								maxlength="100"
								placeholder="For example, ibuprofen"
							/>
						</div>
						<button type="submit" class="btn" :disabled="pending">{{ pending ? 'Checking' : 'Check' }}</button>
					</div>
					<p v-if="!ready" class="examples">
						Try
						<template v-for="(pair, i) in examplePairs" :key="pair.join('+')">
							<NuxtLink :to="{ query: { a: pair[0], b: pair[1] } }">{{ pair[0] }} with {{ pair[1] }}</NuxtLink
							>{{ i < examplePairs.length - 2 ? ', ' : i === examplePairs.length - 2 ? ' or ' : '' }}
						</template>
					</p>
				</form>
			</div>
		</section>

		<div class="wrap body">
			<div v-if="pending" class="paper skeleton" role="status">
				<span class="visually-hidden">Reading both labels</span>
				<div class="sk sk-tag" />
				<div class="sk sk-title" />
				<div v-for="n in 3" :key="n" class="sk sk-line" />
			</div>

			<div v-else-if="error" class="alert" role="alert">
				<strong>{{ errorMessage }}</strong>
				<p v-if="error.statusCode === 404">Check the spelling, or try the generic name.</p>
				<p v-else><button type="button" class="text-btn" @click="refresh()">Try again</button></p>
			</div>

			<article v-else-if="result && answer" class="paper answer" :class="`tone-${answer.tone}`" aria-labelledby="verdict">
				<p class="pair-names">{{ nameA }} with {{ nameB }}</p>
				<span class="sticker" :class="answer.tone">{{ answer.tag }}</span>
				<h2 id="verdict">{{ answer.headline }}</h2>
				<p class="detail">{{ answer.detail }}</p>

				<ol v-if="result.findings.length" class="findings">
					<li v-for="(finding, i) in result.findings" :key="`${finding.label}-${finding.section}-${i}`">
						<p class="why">{{ findingSentence(finding, result) }}</p>
						<blockquote :class="finding.kind">
							<LabelText :text="finding.snippet" :find="finding.matchedTerm" />
						</blockquote>
					</li>
				</ol>

				<p class="labels">
					Read the labels:
					<NuxtLink :to="{ path: '/', query: { q: a } }">{{ nameA }}</NuxtLink> and
					<NuxtLink :to="{ path: '/', query: { q: b } }">{{ nameB }}</NuxtLink>.
				</p>
				<p class="disclaimer">{{ result.disclaimer }}</p>
			</article>

			<section v-else class="how" aria-labelledby="how-title">
				<h2 id="how-title">How the check works</h2>
				<ol class="steps">
					<li>It finds the FDA label for each medicine, the same way the lookup does.</li>
					<li>
						It reads each label's interactions, warnings and contraindications for the other medicine's name.
					</li>
					<li>
						If the name isn't there, it looks for the other medicine's drug class, like NSAIDs or statins, since
						labels often warn about whole classes.
					</li>
					<li>It shows every place it found, with the label's own words, so you can judge it or show a pharmacist.</li>
				</ol>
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
	max-width: 18ch;
	margin: 0.75rem 0;
}

.lede {
	max-width: 56ch;
	margin: 0 0 1.5rem;
	font-size: var(--step-1);
	line-height: 1.45;
	color: #fff3e6;
}

.pair-form {
	max-width: 60rem;
}

.fields {
	display: grid;
	gap: 0.75rem;
	align-items: end;
}

@media (min-width: 760px) {
	.fields {
		grid-template-columns: 1fr auto 1fr auto;
	}
}

.plus {
	font-size: var(--step-3);
	font-weight: 900;
	line-height: 1;
	padding-bottom: 0.55rem;
	text-align: center;
	color: var(--ink-soft);
}

@media (max-width: 759px) {
	.plus {
		display: none;
	}

	/* With an answer showing, the two fields share a row so the answer starts sooner. */
	.compact .fields {
		grid-template-columns: 1fr 1fr;
	}

	.compact .btn {
		grid-column: 1 / -1;
	}

	.compact .field-label {
		font-size: var(--step-0);
	}

	.compact .input,
	.compact .btn {
		font-size: var(--step-0);
		padding-block: 0.6rem;
	}
}

.hero.compact {
	padding-block: 0.25rem 1.25rem;
}

.compact .sticker-label {
	padding-block: 1rem;
}

.body {
	padding-top: 1.75rem;
}

.paper {
	background: var(--label);
	border-radius: 6px;
	padding: 1.25rem;
	max-width: 52rem;
}

@media (min-width: 640px) {
	.paper {
		padding: 1.75rem 2rem;
	}
}

.answer {
	border-top: 10px solid var(--hair);
}

.answer.tone-serious {
	border-top-color: var(--serious);
}

.answer.tone-caution {
	border-top-color: var(--caution);
}

.pair-names {
	margin: 0 0 0.75rem;
	font-weight: 700;
	color: var(--ink-soft);
}

.answer h2 {
	font-size: var(--step-3);
	font-weight: 900;
	letter-spacing: -0.02em;
	margin-top: 0.6rem;
	max-width: 30ch;
}

.detail {
	margin: 0.6rem 0 0;
	max-width: 60ch;
	font-size: var(--step-1);
	line-height: 1.45;
}

.findings {
	list-style: none;
	margin: 1.5rem 0 0;
	padding: 0;
	border-top: 3px solid var(--rule);
}

.findings li {
	padding: 1rem 0;
	border-bottom: 1px solid var(--hair);
}

.why {
	margin: 0;
	font-weight: 700;
}

blockquote {
	margin: 0.6rem 0 0;
	padding: 0.7rem 0.9rem;
	border-left: 5px solid var(--caution);
	background: var(--caution-tint);
	max-width: 70ch;
	line-height: 1.6;
}

blockquote.name {
	border-left-color: var(--serious);
	background: var(--serious-tint);
}

.labels {
	margin: 1.25rem 0 0;
}

.disclaimer {
	margin: 0.75rem 0 0;
	color: var(--ink-soft);
	font-size: var(--step--1);
	max-width: 70ch;
}

.how h2 {
	font-size: var(--step-2);
	font-weight: 850;
}

.steps {
	margin: 1rem 0 0;
	padding: 0;
	list-style: none;
	counter-reset: step;
	border-top: 3px solid var(--rule);
	max-width: 52rem;
}

.steps li {
	counter-increment: step;
	display: grid;
	grid-template-columns: 2rem 1fr;
	padding: 0.85rem 0;
	border-bottom: 1px solid var(--hair);
	font-size: var(--step-1);
	line-height: 1.45;
}

.steps li::before {
	content: counter(step);
	font-weight: 900;
	color: var(--rule);
}

.skeleton .sk {
	height: 1rem;
	border-radius: 3px;
	background: var(--counter);
	margin-top: 0.9rem;
	animation: pulse 1.2s ease-in-out infinite alternate;
}

.skeleton .sk-tag {
	width: 9rem;
	height: 1.4rem;
	margin-top: 0;
}

.skeleton .sk-title {
	height: 2.4rem;
	width: 70%;
}

@keyframes pulse {
	to {
		opacity: 0.45;
	}
}
</style>

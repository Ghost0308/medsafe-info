<script setup lang="ts">
import { formatLabelDate } from '~/utils/labelDate';

const query = ref('');
const term = ref('');
const data = ref<any>(null);
const loading = ref(false);
const error = ref<string | null>(null);
const recentSearches = ref<string[]>([]);
const openSections = ref<Record<string, boolean>>({
	boxedWarning: true,
	contraindications: true,
	warnings: true,
	drugInteractions: true,
	adverseReactions: false,
	dosageAndAdministration: false,
	indicationsAndUsage: false,
	pregnancy: false,
	pediatricUse: false,
	overdosage: false,
	doNotUse: true,
	askDoctor: true,
	askDoctorOrPharmacist: true,
	whenUsing: false,
	stopUse: false,
});

const drugA = ref('');
const drugB = ref('');
const interaction = ref<any>(null);
const checking = ref(false);
const interactionError = ref<string | null>(null);

const exampleDrugs = ['Ibuprofen', 'Lisinopril', 'Amoxicillin', 'Warfarin'];
const examplePairs: Array<[string, string]> = [
	['Warfarin', 'Ibuprofen'],
	['Warfarin', 'Simvastatin'],
	['Lisinopril', 'Ibuprofen'],
];

async function search(overrideTerm?: string) {
	const q = (overrideTerm ?? query.value).trim();
	if (!q) return;
	query.value = q;
	loading.value = true;
	error.value = null;
	data.value = null;
	term.value = q;
	try {
		data.value = await $fetch('/api/drug', { params: { q } });
		recentSearches.value = [
			q,
			...recentSearches.value.filter((item) => item.toLowerCase() !== q.toLowerCase()),
		].slice(0, 5);
	} catch (e: any) {
		error.value = e?.data?.statusMessage || e?.message || 'Something went wrong.';
	} finally {
		loading.value = false;
	}
}

async function checkInteraction(pair?: [string, string]) {
	if (pair) {
		drugA.value = pair[0];
		drugB.value = pair[1];
	}
	const a = drugA.value.trim();
	const b = drugB.value.trim();
	if (!a || !b) return;
	checking.value = true;
	interactionError.value = null;
	interaction.value = null;
	try {
		interaction.value = await $fetch('/api/interaction', { params: { a, b } });
	} catch (e: any) {
		interactionError.value = e?.data?.statusMessage || e?.message || 'Could not check.';
	} finally {
		checking.value = false;
	}
}

const sections = computed(() => {
	const d = data.value;
	if (!d) return [];
	const defs = [
		{ key: 'boxedWarning', title: 'Boxed warning', tone: 'danger' },
		{ key: 'contraindications', title: 'Contraindications', tone: 'danger' },
		{ key: 'doNotUse', title: 'Do not use', tone: 'danger' },
		{ key: 'warnings', title: 'Warnings & precautions', tone: 'warn' },
		{ key: 'drugInteractions', title: 'Drug interactions', tone: 'warn' },
		{ key: 'askDoctor', title: 'Ask a doctor before use', tone: 'warn' },
		{ key: 'askDoctorOrPharmacist', title: 'Ask a doctor or pharmacist before use', tone: 'warn' },
		{ key: 'whenUsing', title: 'When using this product', tone: '' },
		{ key: 'stopUse', title: 'Stop use and ask a doctor', tone: 'warn' },
		{ key: 'adverseReactions', title: 'Adverse reactions', tone: '' },
		{ key: 'dosageAndAdministration', title: 'Dosage & administration', tone: '' },
		{ key: 'indicationsAndUsage', title: 'Indications & usage', tone: '' },
		{ key: 'pregnancy', title: 'Pregnancy', tone: '' },
		{ key: 'pediatricUse', title: 'Pediatric use', tone: '' },
		{ key: 'overdosage', title: 'Overdosage', tone: '' },
	];
	return defs.filter((s) => d[s.key]);
});

const sectionNames: Record<string, string> = {
	interactions: 'drug interactions',
	warnings: 'warnings and contraindications',
};

const interactionFindings = computed(() => {
	const res = interaction.value;
	if (!res) return [];
	return res.findings.map((f: any, i: number) => {
		const own = f.label === 'a' ? res.a : res.b;
		const other = f.label === 'a' ? res.b : res.a;
		const where = `The ${own.displayName} label's ${sectionNames[f.section] ?? f.section} section`;
		const reason =
			f.kind === 'name'
				? `${where} names "${f.matchedTerm}".`
				: `${where} mentions "${f.matchedTerm}", and ${other.displayName} is one of the ${f.className}.`;
		return { key: `${f.label}-${f.section}-${i}`, reason, snippet: f.snippet };
	});
});

const interactionHeading = computed(() => {
	switch (interaction.value?.level) {
		case 'name':
			return 'Named in label text';
		case 'class':
			return 'Drug class mentioned in label text';
		default:
			return 'No cross-mention found';
	}
});

function setAllSections(expanded: boolean) {
	const next: Record<string, boolean> = {};
	for (const s of sections.value) {
		next[s.key] = expanded;
	}
	openSections.value = { ...openSections.value, ...next };
}

function printPage() {
	setAllSections(true);
	if (typeof window !== 'undefined') {
		setTimeout(() => window.print(), 50);
	}
}
</script>

<template>
	<main class="app">
		<header class="hero">
			<p class="eyebrow">MedSafe Info</p>
			<h1>Medication safety, in plain sight</h1>
			<p class="lede">
				Search a drug and read the official FDA label's safety sections: warnings,
				contraindications, interactions, and adverse reactions. Always confirm with a
				clinician. Not medical advice.
			</p>
		</header>

		<form class="search" @submit.prevent="search()">
			<input
				v-model="query"
				type="text"
				class="input"
				placeholder="e.g. ibuprofen, lisinopril, amoxicillin"
				aria-label="Drug name"
			/>
			<button type="submit" class="btn" :disabled="loading">
				{{ loading ? 'Searching...' : 'Search' }}
			</button>
		</form>

		<div class="chips no-print" aria-label="Example medications">
			<span class="chip-label">Try:</span>
			<button
				v-for="item in exampleDrugs"
				:key="item"
				type="button"
				class="chip"
				@click="search(item)"
			>
				{{ item }}
			</button>
		</div>

		<div v-if="recentSearches.length" class="chips no-print" aria-label="Recent searches">
			<span class="chip-label">Recent:</span>
			<button
				v-for="item in recentSearches"
				:key="item"
				type="button"
				class="chip chip-ghost"
				@click="search(item)"
			>
				{{ item }}
			</button>
		</div>

		<p v-if="error" class="error" role="alert">{{ error }}</p>
		<div v-if="loading" class="skeleton" role="status">Loading label...</div>

		<article v-if="data" class="result">
			<div class="result-head">
				<div>
					<p class="eyebrow">Official FDA label</p>
					<h2>{{ data.brandNames[0] || data.genericNames[0] || term }}</h2>
					<p class="muted">
						<span v-if="data.genericNames[0]">Generic: {{ data.genericNames[0] }}</span>
						<span v-if="data.manufacturer"> · {{ data.manufacturer }}</span>
					</p>
					<p class="muted small">
						<span v-if="data.productType">{{ data.productType }}</span>
						<span v-if="data.route.length"> · {{ data.route.join(', ') }}</span>
						<span v-if="data.applicationNumber"> · {{ data.applicationNumber }}</span>
					</p>
					<p class="muted small">
						<span v-if="formatLabelDate(data.effectiveDate)">Label dated {{ formatLabelDate(data.effectiveDate) }}</span>
						<a
							v-if="data.dailyMedUrl"
							:href="data.dailyMedUrl"
							class="source-link"
							target="_blank"
							rel="noopener noreferrer"
						>Full label on DailyMed</a>
					</p>
				</div>
				<div v-if="sections.length" class="actions no-print">
					<button type="button" class="btn-outline" @click="setAllSections(true)">Expand all</button>
					<button type="button" class="btn-outline" @click="setAllSections(false)">Collapse all</button>
					<button type="button" class="btn-outline" @click="printPage">Print</button>
				</div>
			</div>

			<nav v-if="sections.length" class="jump-bar no-print" aria-label="Label sections">
				<a v-for="s in sections" :key="s.key" :href="`#sec-${s.key}`" class="jump-link">
					{{ s.title }}
				</a>
			</nav>

			<details
				v-for="s in sections"
				:id="`sec-${s.key}`"
				:key="s.key"
				class="card"
				:class="s.tone"
				:open="openSections[s.key]"
				@toggle="openSections[s.key] = ($event.target as HTMLDetailsElement).open"
			>
				<summary class="card-summary">
					<span>{{ s.title }}</span>
					<span class="toggle-hint no-print">{{ openSections[s.key] ? 'Hide' : 'Show' }}</span>
				</summary>
				<p>{{ data[s.key] }}</p>
			</details>

			<p v-if="!sections.length" class="muted">This label has no structured safety sections. Read the full label on the official source.</p>
		</article>

		<section class="interaction">
			<p class="eyebrow">Interaction check</p>
			<h2>Could two drugs interact?</h2>
			<p class="muted">A heuristic scan of FDA label warnings and interaction sections. Not a clinical checker. Confirm with a pharmacist.</p>
			<form class="search" @submit.prevent="checkInteraction()">
				<input v-model="drugA" class="input" placeholder="Drug A (e.g. warfarin)" aria-label="Drug A" />
				<input v-model="drugB" class="input" placeholder="Drug B (e.g. ibuprofen)" aria-label="Drug B" />
				<button type="submit" class="btn" :disabled="checking">{{ checking ? 'Checking...' : 'Check' }}</button>
			</form>
			<div class="chips no-print" aria-label="Example drug pairs">
				<span class="chip-label">Examples:</span>
				<button
					v-for="pair in examplePairs"
					:key="pair.join('+')"
					type="button"
					class="chip"
					@click="checkInteraction(pair)"
				>
					{{ pair[0] }} + {{ pair[1] }}
				</button>
			</div>

			<p v-if="interactionError" class="error" role="alert">{{ interactionError }}</p>
			<div
				v-if="interaction"
				class="card"
				:class="{ danger: interaction.level === 'name', warn: interaction.level === 'class' }"
			>
				<h3>{{ interactionHeading }}</h3>
				<p v-if="interaction.level === 'class'">
					Neither label names the other drug, but one warns about its drug class. Read the excerpt
					to see whether it applies.
				</p>
				<ul v-if="interactionFindings.length" class="match-list">
					<li v-for="finding in interactionFindings" :key="finding.key">
						{{ finding.reason }}
						<p class="snippet">{{ finding.snippet }}</p>
					</li>
				</ul>
				<p v-if="interaction.level === 'none'">No match in interaction or warning text. This does NOT mean the combination is safe.</p>
				<p class="muted small">{{ interaction.disclaimer }}</p>
			</div>
		</section>

		<footer class="foot">
			<p>Data: U.S. FDA openFDA drug-label database. Not medical advice. Confirm with a healthcare professional.</p>
		</footer>
	</main>
</template>

<style scoped>
.app { max-width:860px; margin:0 auto; padding:2.5rem 1.25rem 4rem; }
.hero { margin-bottom:1.5rem; }
.eyebrow { text-transform:uppercase; letter-spacing:0.18em; font-size:0.7rem; font-weight:700; color:var(--accent); margin:0 0 0.5rem; }
h1 { font-size:clamp(1.8rem,4vw,2.8rem); line-height:1.05; margin:0; letter-spacing:-0.02em; }
.lede { color:var(--muted); margin:0.75rem 0 0; max-width:60ch; line-height:1.6; }
.search { display:flex; flex-wrap:wrap; gap:0.6rem; margin:1.25rem 0 0.75rem; }
.input { flex:1; min-width:180px; padding:0.8rem 1rem; border-radius:12px; border:1px solid var(--line); background:var(--panel); color:var(--ink); font-size:1rem; }
.input:focus { outline:none; border-color:var(--accent); }
.btn { padding:0.8rem 1.4rem; border-radius:12px; border:1px solid transparent; background:var(--accent); color:#04231a; font-weight:700; cursor:pointer; transition:transform 0.15s ease, filter 0.15s ease; }
.btn:hover { transform:translateY(-1px); filter:brightness(1.05); }
.btn:disabled { opacity:0.6; cursor:not-allowed; transform:none; }
.btn-outline { padding:0.45rem 0.8rem; border-radius:9px; border:1px solid var(--line); background:transparent; color:var(--ink); font-size:0.82rem; font-weight:600; cursor:pointer; }
.btn-outline:hover { border-color:var(--accent); color:var(--accent); }
.chips { display:flex; flex-wrap:wrap; align-items:center; gap:0.45rem; margin-bottom:0.65rem; }
.chip-label { font-size:0.78rem; color:var(--muted); }
.chip { padding:0.3rem 0.7rem; border-radius:999px; border:1px solid var(--line); background:var(--panel); color:var(--ink); font-size:0.8rem; cursor:pointer; }
.chip:hover { border-color:var(--accent); color:var(--accent); }
.chip-ghost { background:transparent; color:var(--muted); }
.error { background:rgba(248,113,113,0.12); border:1px solid var(--danger); color:var(--danger); padding:0.75rem 1rem; border-radius:12px; margin-top:0.75rem; }
.skeleton { color:var(--muted); padding:1rem 0; }
.result { margin-top:1.75rem; }
.result-head { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:1rem; }
.result-head h2 { margin:0.25rem 0; font-size:1.6rem; }
.actions { display:flex; flex-wrap:wrap; gap:0.45rem; }
.jump-bar { display:flex; flex-wrap:wrap; gap:0.45rem; margin:1rem 0 0.5rem; }
.jump-link { padding:0.28rem 0.65rem; border-radius:8px; background:var(--panel); border:1px solid var(--line); color:var(--muted); font-size:0.78rem; text-decoration:none; }
.jump-link:hover { border-color:var(--accent); color:var(--ink); }
.muted { color:var(--muted); margin:0.25rem 0 0; }
.small { font-size:0.82rem; }
.card { background:var(--panel); border:1px solid var(--line); border-radius:14px; padding:1.05rem 1.25rem; margin-top:0.9rem; transition:border-color 0.2s ease; }
.card:hover { border-color:var(--accent); }
.card-summary { display:flex; justify-content:space-between; align-items:center; gap:0.75rem; font-weight:700; font-size:0.98rem; cursor:pointer; list-style:none; }
.card-summary::-webkit-details-marker { display:none; }
.toggle-hint { font-size:0.75rem; font-weight:500; color:var(--muted); }
.card h3 { margin:0 0 0.5rem; font-size:0.98rem; }
.card p { margin:0.75rem 0 0; line-height:1.65; color:#cdd5e3; white-space:pre-line; }
.card.danger { border-color:rgba(248,113,113,0.45); }
.card.danger .card-summary, .card.danger h3 { color:var(--danger); }
.card.warn { border-color:rgba(251,191,36,0.35); }
.card.warn .card-summary { color:var(--warn); }
.match-list { margin:0.5rem 0 0; padding-left:1.2rem; color:#e7ecf5; line-height:1.6; }
.snippet { margin:0.35rem 0 0.6rem !important; padding:0.6rem 0.75rem; border-radius:10px; background:rgba(15,17,23,0.6); border:1px solid var(--line); font-size:0.85rem; color:#cdd5e3; }
.source-link { margin-left:0.5rem; color:var(--accent); }
.card.warn h3 { color:var(--warn); }
.interaction { margin-top:2.5rem; padding-top:1.5rem; border-top:1px solid var(--line); }
.interaction h2 { margin:0.25rem 0; }
.foot { margin-top:2.5rem; padding-top:1.25rem; border-top:1px solid var(--line); color:var(--muted); font-size:0.8rem; }

@media print {
	.no-print, .search, .foot { display:none !important; }
	.card { break-inside:avoid; border-color:#ccc; }
	.card p { color:#111; }
}
</style>

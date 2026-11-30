<script setup lang="ts">
const query = ref('');
const term = ref('');
const data = ref<any>(null);
const loading = ref(false);
const error = ref<string | null>(null);

async function search() {
	const q = query.value.trim();
	if (!q) return;
	loading.value = true;
	error.value = null;
	data.value = null;
	term.value = q;
	try {
		data.value = await $fetch('/api/drug', { params: { q } });
	} catch (e: any) {
		error.value = e?.data?.statusMessage || e?.message || 'Something went wrong.';
	} finally {
		loading.value = false;
	}
}

const sections = computed(() => {
	const d = data.value;
	if (!d) return [];
	const defs = [
		{ key: 'boxedWarning', title: 'Boxed warning', tone: 'danger' },
		{ key: 'contraindications', title: 'Contraindications', tone: 'danger' },
		{ key: 'warnings', title: 'Warnings & precautions', tone: 'warn' },
		{ key: 'drugInteractions', title: 'Drug interactions', tone: 'warn' },
		{ key: 'adverseReactions', title: 'Adverse reactions', tone: '' },
		{ key: 'dosageAndAdministration', title: 'Dosage & administration', tone: '' },
		{ key: 'indicationsAndUsage', title: 'Indications & usage', tone: '' },
		{ key: 'pregnancy', title: 'Pregnancy', tone: '' },
		{ key: 'pediatricUse', title: 'Pediatric use', tone: '' },
		{ key: 'overdosage', title: 'Overdosage', tone: '' },
	];
	return defs.filter((s) => d[s.key]);
});
</script>

<template>
	<div class="app">
		<header class="hero">
			<p class="eyebrow">MedSafe Info</p>
			<h1>Medication safety, in plain sight</h1>
			<p class="lede">
				Search a drug and read the official FDA label's safety sections: warnings,
				contraindications, interactions, and adverse reactions. Always confirm with a
				clinician. Not medical advice.
			</p>
		</header>

		<form class="search" @submit.prevent="search">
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

		<p v-if="error" class="error" role="alert">{{ error }}</p>
		<div v-if="loading" class="skeleton">Loading label...</div>

		<article v-if="data" class="result">
			<div class="result-head">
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
			</div>

			<section v-for="s in sections" :key="s.key" class="card" :class="s.tone">
				<h3>{{ s.title }}</h3>
				<p>{{ data[s.key] }}</p>
			</section>

			<p v-if="!sections.length" class="muted">This label has no structured safety sections. Read the full label on the official source.</p>
		</article>

		<footer class="foot">
			<p>Data: U.S. FDA openFDA drug-label database. Not medical advice. Confirm with a healthcare professional.</p>
		</footer>
	</div>
</template>

<style scoped>
.app { max-width:820px; margin:0 auto; padding:2.5rem 1.25rem 4rem; }
.hero { margin-bottom:1.5rem; }
.eyebrow { text-transform:uppercase; letter-spacing:0.18em; font-size:0.7rem; font-weight:700; color:var(--accent); margin:0 0 0.5rem; }
h1 { font-size:clamp(1.8rem,4vw,2.8rem); line-height:1.05; margin:0; letter-spacing:-0.02em; }
.lede { color:var(--muted); margin:0.75rem 0 0; max-width:60ch; line-height:1.6; }
.search { display:flex; gap:0.6rem; margin:1.5rem 0 1rem; }
.input { flex:1; padding:0.8rem 1rem; border-radius:12px; border:1px solid var(--line); background:var(--panel); color:var(--ink); font-size:1rem; }
.input:focus { outline:none; border-color:var(--accent); }
.btn { padding:0.8rem 1.4rem; border-radius:12px; border:1px solid transparent; background:var(--accent); color:#04231a; font-weight:700; cursor:pointer; transition:transform 0.15s ease, filter 0.15s ease; }
.btn:hover { transform:translateY(-1px); filter:brightness(1.05); }
.btn:disabled { opacity:0.6; cursor:not-allowed; transform:none; }
.error { background:rgba(248,113,113,0.12); border:1px solid var(--danger); color:var(--danger); padding:0.75rem 1rem; border-radius:12px; }
.skeleton { color:var(--muted); padding:1rem 0; }
.result { margin-top:1.5rem; }
.result-head h2 { margin:0.25rem 0; font-size:1.6rem; }
.muted { color:var(--muted); margin:0.25rem 0 0; }
.small { font-size:0.82rem; }
.card { background:var(--panel); border:1px solid var(--line); border-radius:14px; padding:1.1rem 1.25rem; margin-top:0.9rem; transition:border-color 0.2s ease; }
.card:hover { border-color:var(--accent); }
.card h3 { margin:0 0 0.5rem; font-size:0.95rem; }
.card p { margin:0; line-height:1.65; color:#cdd5e3; white-space:pre-line; }
.card.danger { border-color:rgba(248,113,113,0.4); }
.card.danger h3 { color:var(--danger); }
.card.warn { border-color:rgba(251,191,36,0.35); }
.card.warn h3 { color:var(--warn); }
.foot { margin-top:2.5rem; padding-top:1.25rem; border-top:1px solid var(--line); color:var(--muted); font-size:0.8rem; }
</style>

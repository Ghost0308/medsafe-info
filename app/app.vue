<script setup lang="ts">
const route = useRoute();
const links = [
	{ to: '/', label: 'Look up a medicine' },
	{ to: '/check', label: 'Check two medicines' }
];
</script>

<template>
	<NuxtRouteAnnouncer />
	<a href="#main" class="skip">Skip to content</a>
	<header class="band">
		<div class="wrap top">
			<NuxtLink to="/" class="brand">
				<svg class="brand-mark" viewBox="0 0 20 24" aria-hidden="true" focusable="false">
					<rect x="2" y="0" width="16" height="5" rx="1.5" fill="#ffffff" />
					<rect x="0" y="6" width="20" height="18" rx="3" fill="#ffffff" opacity="0.35" />
					<rect x="0" y="11" width="20" height="8" fill="#ffffff" />
				</svg>
				MedSafe Info
			</NuxtLink>
			<nav aria-label="Main">
				<ul class="nav">
					<li v-for="link in links" :key="link.to">
						<NuxtLink
							:to="link.to"
							class="nav-link"
							:aria-current="route.path === link.to ? 'page' : undefined"
						>
							{{ link.label }}
						</NuxtLink>
					</li>
				</ul>
			</nav>
		</div>
	</header>
	<NuxtPage />
	<footer class="foot">
		<div class="wrap">
			<p>
				Label text comes from the FDA's openFDA database and can lag behind the label in the box.
				MedSafe Info is a reference, not medical advice. Ask a pharmacist or doctor about your medicines.
			</p>
		</div>
	</footer>
</template>

<style scoped>
.skip {
	position: absolute;
	left: 1rem;
	top: -4rem;
	z-index: 10;
	background: var(--label);
	color: var(--rule);
	font-weight: 800;
	padding: 0.6rem 0.9rem;
	border-radius: 6px;
}

.skip:focus {
	top: 1rem;
}

.top {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 0.75rem 1.5rem;
	padding-block: 0.9rem;
}

.brand {
	display: inline-flex;
	align-items: center;
	gap: 0.55rem;
	color: #ffffff;
	font-weight: 900;
	font-size: var(--step-1);
	letter-spacing: -0.01em;
	text-decoration: none;
}

.brand-mark {
	width: 1.05rem;
	height: 1.3rem;
}

.nav {
	display: flex;
	gap: 0.25rem;
	margin: 0;
	padding: 0;
	list-style: none;
}

.nav-link {
	display: block;
	padding: 0.45rem 0.75rem;
	border-radius: 6px;
	color: #ffffff;
	font-weight: 700;
	text-decoration: none;
}

.nav-link:hover {
	background: var(--bottle-deep);
}

.nav-link[aria-current='page'] {
	background: var(--label);
	color: var(--rule);
}

.foot {
	padding-block: 2.5rem 3rem;
	color: var(--ink-soft);
	font-size: var(--step--1);
}

.foot p {
	max-width: 62ch;
	margin: 0;
}

@media print {
	.foot {
		padding-block: 1rem 0;
	}
}
</style>

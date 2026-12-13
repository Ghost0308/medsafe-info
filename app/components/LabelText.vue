<script setup lang="ts">
import { segmentText } from '~/utils/labelText';

const props = defineProps<{ text: string; find?: string }>();
// Label text is always rendered as text, never as HTML.
const segments = computed(() => segmentText(props.text, props.find ?? ''));
</script>

<template>
	<template v-for="(seg, i) in segments" :key="i"
		><mark v-if="seg.match" :class="{ ref: seg.ref }">{{ seg.text }}</mark
		><span v-else-if="seg.ref" class="ref">{{ seg.text }}</span
		><template v-else>{{ seg.text }}</template></template
	>
</template>

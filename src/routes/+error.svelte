<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';
	import { translations } from '$lib/i18n';
</script>

<div class="mx-auto max-w-xl px-6 py-24 text-center">
	<p class="font-serif text-7xl font-bold text-primary">{page.status}</p>
	<h1 class="mt-5 text-3xl font-bold">{$translations.error.heading}</h1>
	<p class="mt-3 text-base-content/60">
		{$translations.error.fallback}
	</p>
	<a class="btn mt-7 gap-2 btn-primary" href={resolve('/')}
		><ArrowLeft size={16} /> {$translations.error.back}</a
	>
</div>

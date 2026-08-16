<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';
	import RecipeForm from '$lib/components/RecipeForm.svelte';
	import { translations } from '$lib/i18n';
	let { data, form } = $props();
</script>

<svelte:head><title>{$translations.newRecipe.documentTitle}</title></svelte:head>

<div class="mx-auto max-w-4xl px-6 py-10 sm:py-14">
	<a class="btn mb-7 -ml-3 gap-2 btn-ghost btn-sm" href={resolve('/')}
		><ArrowLeft size={16} /> {$translations.newRecipe.back}</a
	>
	<div class="mb-9">
		<p class="text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
			{$translations.newRecipe.eyebrow}
		</p>
		<h1 class="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
			{$translations.newRecipe.heading}
		</h1>
		<p class="mt-3 max-w-xl text-base-content/60">
			{$translations.newRecipe.description}
		</p>
	</div>

	{#if form?.message}
		<div class="mb-6 alert alert-error" role="alert"><span>{form.message}</span></div>
	{/if}
	<RecipeForm
		availableRecipes={data.availableRecipes}
		submitLabel={$translations.newRecipe.save}
		errors={form?.errors}
	/>
</div>

<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import RecipeForm from '$lib/components/RecipeForm.svelte';
	import { formatMessage, translations } from '$lib/i18n';
	let { data, form } = $props();
</script>

<svelte:head
	><title
		>{formatMessage($translations.editRecipe.documentTitle, { title: data.recipe.title })}</title
	></svelte:head
>

<div class="mx-auto max-w-4xl px-6 py-10 sm:py-14">
	<a
		class="btn mb-7 -ml-3 gap-2 btn-ghost btn-sm"
		href={resolve('/recipes/[slug]', { slug: data.recipe.slug })}
		><ArrowLeft size={16} /> {$translations.editRecipe.back}</a
	>
	<div class="mb-9">
		<p class="text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
			{$translations.editRecipe.eyebrow}
		</p>
		<h1 class="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
			{formatMessage($translations.editRecipe.heading, { title: data.recipe.title })}
		</h1>
		<p class="mt-3 text-base-content/60">
			{$translations.editRecipe.description}
		</p>
	</div>

	{#if form?.message}<div class="mb-6 alert alert-error" role="alert">
			<span>{form.message}</span>
		</div>{/if}
	<RecipeForm
		recipe={data.recipe}
		availableRecipes={data.availableRecipes}
		formAction="?/save"
		submitLabel={$translations.editRecipe.save}
		errors={form?.errors}
	/>

	<section
		class="mt-10 flex flex-col gap-5 rounded-3xl border-2 border-error/45 bg-error/8 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
	>
		<div>
			<h2 class="text-xl font-bold text-error">{$translations.editRecipe.dangerTitle}</h2>
			<p class="mt-1 max-w-xl text-sm leading-relaxed text-base-content/65">
				{$translations.editRecipe.dangerDescription}
			</p>
		</div>
		<form
			method="POST"
			action="?/delete"
			onsubmit={(event) => {
				if (
					!confirm(
						formatMessage($translations.editRecipe.deleteConfirm, {
							title: data.recipe.title
						})
					)
				)
					event.preventDefault();
			}}
		>
			<button class="btn min-w-40 gap-2 btn-error" type="submit"
				><Trash2 size={17} /> {$translations.editRecipe.delete}</button
			>
		</form>
	</section>
</div>

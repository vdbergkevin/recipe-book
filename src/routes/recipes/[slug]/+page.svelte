<script lang="ts">
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';
	import ChefHat from 'lucide-svelte/icons/chef-hat';
	import Clock3 from 'lucide-svelte/icons/clock-3';
	import ExternalLink from 'lucide-svelte/icons/external-link';
	import Minus from 'lucide-svelte/icons/minus';
	import PencilLine from 'lucide-svelte/icons/pencil-line';
	import Plus from 'lucide-svelte/icons/plus';
	import Printer from 'lucide-svelte/icons/printer';
	import UsersRound from 'lucide-svelte/icons/users-round';
	import RecipeCard from '$lib/components/RecipeCard.svelte';
	import { countryFlag, countryName } from '$lib/countries';
	import { editMode } from '$lib/edit-mode';
	import { formatMessage, locale, translations } from '$lib/i18n';
	import { scaleQuantity } from '$lib/quantity';

	let { data } = $props();
	let totalMinutes = $derived(data.recipe.prepMinutes + data.recipe.cookMinutes);
	let servings = $state(untrack(() => data.recipe.servingsCount));
	let quantityFactor = $derived(Math.max(1, Number(servings) || 1) / data.recipe.servingsCount);
	let imageSrc = $derived(
		data.recipe.imagePath
			? resolve('/uploads/[filename]', { filename: data.recipe.imagePath })
			: null
	);

	function printRecipe() {
		window.print();
	}

	function adjustServings(amount: number) {
		servings = Math.min(1000, Math.max(1, servings + amount));
	}
</script>

<svelte:head>
	<title>{data.recipe.title} — {$translations.meta.brand}</title>
	<meta name="description" content={data.recipe.description} />
</svelte:head>

<article>
	<header class="relative overflow-hidden border-b border-base-300 bg-base-200/45">
		<div
			class="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-accent/15 blur-3xl"
		></div>
		<div class="relative mx-auto max-w-6xl px-6 py-10 sm:py-16">
			<div class="no-print mb-9 flex flex-wrap items-center justify-between gap-3">
				<a class="btn -ml-3 gap-2 btn-ghost btn-sm" href={resolve('/')}
					><ArrowLeft size={16} /> {$translations.recipe.allRecipes}</a
				>
				<div class="flex gap-2">
					<button class="btn gap-2 btn-ghost btn-sm" type="button" onclick={printRecipe}
						><Printer size={16} />
						<span class="hidden sm:inline">{$translations.recipe.print}</span></button
					>
					{#if $editMode}<a
							class="btn gap-2 rounded-full px-5 btn-primary btn-sm"
							href={resolve('/recipes/[slug]/edit', { slug: data.recipe.slug })}
							><PencilLine size={15} /> {$translations.recipe.editRecipe}</a
						>{/if}
				</div>
			</div>

			<div class={imageSrc ? 'grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]' : ''}>
				<div class="max-w-4xl">
					<div class="mb-5 flex flex-wrap gap-2">
						<span class="badge border-0 font-bold capitalize badge-primary"
							>{data.recipe.type === 'food'
								? $translations.card.food
								: $translations.card.drink}</span
						>
						<span class="badge badge-outline font-semibold">{data.recipe.category}</span>
						{#if data.recipe.countryCode}
							<span class="badge badge-ghost font-semibold"
								>{countryFlag(data.recipe.countryCode)}
								{countryName(data.recipe.countryCode, $locale)}</span
							>
						{/if}
						{#each data.recipe.tags as tag (tag)}<span class="badge badge-ghost">{tag}</span>{/each}
					</div>
					<h1 class="text-5xl leading-[1.02] font-bold tracking-[-0.04em] sm:text-6xl">
						{data.recipe.title}
					</h1>
					<p class="mt-6 max-w-2xl text-lg leading-relaxed text-base-content/65">
						{data.recipe.description}
					</p>
					{#if data.recipe.author}
						<p class="mt-4 flex items-center gap-2 text-sm font-bold text-base-content/60">
							<ChefHat size={17} class="text-secondary" />
							{formatMessage($translations.recipe.byChef, { author: data.recipe.author })}
						</p>
					{/if}
					<div
						class="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold text-base-content/65"
					>
						<span class="flex items-center gap-2"
							><Clock3 size={17} class="text-primary" />
							{totalMinutes
								? formatMessage($translations.recipe.minutesTotal, { minutes: totalMinutes })
								: $translations.recipe.noCooking}</span
						>
						<span class="flex items-center gap-2"
							><UsersRound size={17} class="text-primary" /> {data.recipe.servings}</span
						>
					</div>
				</div>
				{#if imageSrc}
					<figure
						class="overflow-hidden rounded-[2rem] border border-base-300 bg-base-100 shadow-xl"
					>
						<img
							class="aspect-[4/3] h-full w-full object-cover"
							src={imageSrc}
							alt={data.recipe.title}
						/>
					</figure>
				{/if}
			</div>
		</div>
	</header>

	<div
		class="mx-auto grid max-w-6xl gap-12 px-6 py-12 lg:grid-cols-[0.82fr_1.35fr] lg:gap-20 lg:py-16"
	>
		<aside>
			<p class="mb-2 text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
				{$translations.recipe.whatYouNeed}
			</p>
			<h2 class="mb-6 font-serif text-3xl font-bold">{$translations.recipe.ingredients}</h2>
			<div
				class="no-print mb-5 flex items-center justify-between gap-3 rounded-2xl border border-base-300 bg-base-200/55 p-3"
			>
				<span class="flex items-center gap-2 text-sm font-bold">
					<UsersRound size={17} class="text-primary" />
					{$translations.recipe.servings}
				</span>
				<div class="join">
					<button
						class="btn join-item btn-sm"
						type="button"
						aria-label={$translations.recipe.decreaseServings}
						onclick={() => adjustServings(-1)}
						disabled={servings <= 1}><Minus size={15} /></button
					>
					<input
						class="input-bordered input join-item h-8 w-16 text-center text-sm font-bold"
						type="number"
						min="1"
						max="1000"
						bind:value={servings}
						aria-label={$translations.recipe.servings}
					/>
					<button
						class="btn join-item btn-sm"
						type="button"
						aria-label={$translations.recipe.increaseServings}
						onclick={() => adjustServings(1)}><Plus size={15} /></button
					>
				</div>
			</div>
			<div class="divide-y divide-base-300 border-y border-base-300">
				{#each data.recipe.ingredients as ingredient (ingredient.id)}
					<label class="group flex cursor-pointer items-start gap-3 py-4">
						<input class="checkbox mt-0.5 checkbox-sm checkbox-primary" type="checkbox" />
						<span
							class="leading-snug transition group-has-[:checked]:text-base-content/35 group-has-[:checked]:line-through"
						>
							{#if ingredient.quantity}<strong
									>{scaleQuantity(ingredient.quantity, quantityFactor, $locale)}</strong
								>{/if}
							{#if ingredient.unit}
								<strong> {ingredient.unit}</strong>{/if}
							{ingredient.item}
							{#if ingredient.optional}<span class="ml-2 badge badge-outline align-middle badge-xs"
									>{$translations.recipe.optional}</span
								>{/if}{#if ingredient.note}<small class="block pt-1 text-xs text-base-content/50"
									>{ingredient.note}</small
								>{/if}
						</span>
					</label>
				{/each}
			</div>

			{#if data.recipe.sourceUrl}
				<a
					class="no-print mt-5 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline"
					href={data.recipe.sourceUrl}
					target="_blank"
					rel="noreferrer">{$translations.recipe.originalSource} <ExternalLink size={14} /></a
				>
			{/if}
		</aside>

		<section>
			<p class="mb-2 text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
				{$translations.recipe.howItComesTogether}
			</p>
			<h2 class="mb-7 font-serif text-3xl font-bold">{$translations.recipe.method}</h2>
			<ol class="space-y-7">
				{#each data.recipe.steps as step, index (step.id)}
					<li class="grid grid-cols-[2.75rem_1fr] gap-4">
						<span
							class="grid h-11 w-11 place-items-center rounded-full bg-primary font-serif text-lg font-bold text-primary-content"
							>{index + 1}</span
						>
						<p class="pt-1 text-[1.05rem] leading-7 text-base-content/80">{step.instruction}</p>
					</li>
				{/each}
			</ol>

			{#if data.recipe.notes}
				<div class="mt-10 rounded-2xl border border-accent/40 bg-accent/10 p-6">
					<h3 class="font-serif text-lg font-bold">{$translations.recipe.noteNextTime}</h3>
					<p class="mt-2 leading-relaxed text-base-content/70">{data.recipe.notes}</p>
				</div>
			{/if}
		</section>
	</div>

	{#if data.recipe.relatedRecipes.length}
		<section class="mx-auto max-w-6xl border-t border-base-300 px-6 py-12 lg:py-16">
			<p class="text-xs font-extrabold tracking-[0.18em] text-secondary uppercase">
				{$translations.recipe.relatedEyebrow}
			</p>
			<h2 class="mt-2 mb-7 font-serif text-3xl font-bold">
				{$translations.recipe.relatedHeading}
			</h2>
			<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.recipe.relatedRecipes as related, index (related.id)}
					<RecipeCard recipe={related} {index} />
				{/each}
			</div>
		</section>
	{/if}
</article>

<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowUpRight from 'lucide-svelte/icons/arrow-up-right';
	import Clock3 from 'lucide-svelte/icons/clock-3';
	import GlassWater from 'lucide-svelte/icons/glass-water';
	import Soup from 'lucide-svelte/icons/soup';
	import { countryFlag, countryName } from '$lib/countries';
	import { formatMessage, locale, translations } from '$lib/i18n';
	import type { RecipeSummary } from '$lib/types';

	let { recipe, index = 0 }: { recipe: RecipeSummary; index?: number } = $props();
	let totalMinutes = $derived(recipe.prepMinutes + recipe.cookMinutes);
	let imageSrc = $derived(
		recipe.imagePath ? resolve('/uploads/[filename]', { filename: recipe.imagePath }) : null
	);
	const cardTones = ['bg-primary/10', 'bg-secondary/10', 'bg-accent/10', 'bg-base-200'];
</script>

<a
	href={resolve('/recipes/[slug]', { slug: recipe.slug })}
	class="recipe-card group card overflow-hidden border border-base-300 bg-base-100 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
>
	<div class={`relative h-44 overflow-hidden ${cardTones[index % cardTones.length]}`}>
		{#if imageSrc}
			<img
				class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
				src={imageSrc}
				alt=""
				loading="lazy"
			/>
			<div class="absolute inset-0 bg-gradient-to-t from-base-content/15 to-transparent"></div>
		{:else}
			<div
				class="absolute -top-8 -right-8 h-40 w-40 rounded-full border-[28px] border-base-100/35"
			></div>
			<div
				class="absolute -bottom-12 left-10 h-32 w-32 rotate-12 rounded-[2.5rem] bg-base-100/35"
			></div>
			<div class="absolute inset-0 flex items-center justify-center">
				<div
					class="grid h-20 w-20 place-items-center rounded-full border border-base-100/70 bg-base-100/75 text-primary shadow-sm backdrop-blur-sm transition duration-300 group-hover:scale-110 group-hover:rotate-3"
				>
					{#if recipe.type === 'drink'}
						<GlassWater size={36} strokeWidth={1.5} />
					{:else}
						<Soup size={38} strokeWidth={1.5} />
					{/if}
				</div>
			</div>
		{/if}
		<span
			class="absolute top-4 left-4 badge border-0 bg-base-100/80 badge-sm font-semibold capitalize backdrop-blur-sm"
			>{recipe.type === 'food' ? $translations.card.food : $translations.card.drink}</span
		>
	</div>

	<div class="card-body gap-3 p-5">
		<div class="flex items-start justify-between gap-4">
			<div>
				<p class="text-xs font-bold tracking-[0.16em] text-primary uppercase">
					{#if recipe.countryCode}{countryFlag(recipe.countryCode)}
						{countryName(recipe.countryCode, $locale)} ·
					{/if}{recipe.category}
				</p>
				<h2 class="mt-1 font-serif text-2xl leading-tight font-semibold text-base-content">
					{recipe.title}
				</h2>
				{#if recipe.author}
					<p class="mt-1 text-xs font-semibold text-base-content/45">
						{formatMessage($translations.card.by, { author: recipe.author })}
					</p>
				{/if}
			</div>
			<ArrowUpRight
				class="mt-1 shrink-0 text-base-content/35 transition group-hover:text-primary"
				size={20}
			/>
		</div>
		<p class="line-clamp-2 min-h-10 text-sm leading-relaxed text-base-content/65">
			{recipe.description}
		</p>

		<div class="flex flex-wrap items-center gap-2 pt-1">
			<span class="flex items-center gap-1.5 text-xs font-semibold text-base-content/60">
				<Clock3 size={14} />
				{totalMinutes ? `${totalMinutes} min` : $translations.card.noCook}
			</span>
			<span class="text-base-content/25">·</span>
			<span class="text-xs font-semibold text-base-content/60">{recipe.servings}</span>
		</div>

		{#if recipe.tags.length}
			<div class="flex flex-wrap gap-1.5 border-t border-base-200 pt-3">
				{#each recipe.tags.slice(0, 3) as tag (tag)}
					<span class="badge badge-ghost badge-sm">{tag}</span>
				{/each}
			</div>
		{/if}
	</div>
</a>

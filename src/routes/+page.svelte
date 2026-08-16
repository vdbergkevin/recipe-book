<script lang="ts">
	import { resolve } from '$app/paths';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Heart from 'lucide-svelte/icons/heart';
	import Plus from 'lucide-svelte/icons/plus';
	import Search from 'lucide-svelte/icons/search';
	import SlidersHorizontal from 'lucide-svelte/icons/sliders-horizontal';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import RecipeCard from '$lib/components/RecipeCard.svelte';
	import { editMode } from '$lib/edit-mode';
	import { translations } from '$lib/i18n';

	let { data } = $props();

	function filterHref(values: Record<string, string>) {
		const query = new URLSearchParams(Object.entries(values).filter(([, value]) => value));
		return `/?${query}`;
	}
</script>

<svelte:head><title>{$translations.meta.libraryTitle}</title></svelte:head>

<section class="antojo-hero relative overflow-hidden border-b border-base-300">
	<div class="hero-pattern absolute inset-0" aria-hidden="true"></div>
	<div
		class="pointer-events-none absolute -top-32 -right-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
	></div>
	<div
		class="pointer-events-none absolute -bottom-36 -left-24 h-80 w-80 rounded-full bg-secondary/15 blur-3xl"
	></div>
	<div
		class="relative mx-auto grid max-w-7xl gap-10 px-6 py-14 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:py-24"
	>
		<div class="max-w-3xl">
			<p
				class="mb-5 flex items-center gap-2 text-xs font-extrabold tracking-[0.22em] text-primary uppercase"
			>
				<Sparkles size={15} />
				{$translations.home.eyebrow}
			</p>
			<h1
				class="text-5xl leading-[0.98] font-bold tracking-[-0.045em] text-base-content sm:text-6xl lg:text-7xl"
			>
				{$translations.home.headingStart}<br />{$translations.home.headingMiddle}
				<em class="font-normal text-primary">{$translations.home.headingEmphasis}</em>
			</h1>
			<p class="mt-6 max-w-xl text-base leading-relaxed text-base-content/65 sm:text-lg">
				{$translations.home.intro}
			</p>
		</div>

		<div class="hero-showcase lg:justify-self-end">
			<div class="antojo-seal" aria-hidden="true">
				<span>HECHO CON</span>
				<Heart size={28} fill="currentColor" strokeWidth={2.4} />
				<strong>ANTOJO</strong>
			</div>
			<div class="mt-5 grid grid-cols-3 gap-3">
				<div class="hero-stat hero-stat-pink rounded-2xl bg-base-100/90 p-4 text-center">
					<strong class="block font-serif text-3xl">{data.counts.all}</strong><span
						class="text-xs font-semibold text-base-content/55">{$translations.home.recipes}</span
					>
				</div>
				<div class="hero-stat hero-stat-teal rounded-2xl bg-base-100/90 p-4 text-center">
					<strong class="block font-serif text-3xl">{data.counts.food}</strong><span
						class="text-xs font-semibold text-base-content/55">{$translations.home.toEat}</span
					>
				</div>
				<div class="hero-stat hero-stat-yellow rounded-2xl bg-base-100/90 p-4 text-center">
					<strong class="block font-serif text-3xl">{data.counts.drink}</strong><span
						class="text-xs font-semibold text-base-content/55">{$translations.home.toDrink}</span
					>
				</div>
			</div>
		</div>
	</div>
</section>

<section class="mx-auto max-w-7xl px-6 py-10 sm:py-14">
	<div class="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
		<div>
			<p class="text-xs font-extrabold tracking-[0.18em] text-primary uppercase">
				{$translations.home.collection}
			</p>
			<h2 class="mt-2 font-serif text-3xl font-bold sm:text-4xl">{$translations.home.prompt}</h2>
		</div>
		{#if $editMode}
			<a class="btn gap-2 rounded-full px-6 btn-primary" href={resolve('/recipes/new')}
				><Plus size={18} /> {$translations.home.addRecipe}</a
			>
		{/if}
	</div>

	<form method="GET" class="filter-panel mb-8 rounded-2xl bg-base-200/70 p-3 sm:p-4">
		{#if data.filters.type}<input type="hidden" name="type" value={data.filters.type} />{/if}
		{#if data.filters.tag}<input type="hidden" name="tag" value={data.filters.tag} />{/if}
		<div class="flex flex-col gap-3 lg:flex-row">
			<label class="input-bordered input flex flex-1 items-center gap-2 bg-base-100">
				<Search size={18} class="text-base-content/40" />
				<input
					class="grow"
					type="search"
					name="q"
					value={data.filters.query}
					placeholder={$translations.home.search}
				/>
			</label>
			<select
				class="select-bordered select bg-base-100 lg:max-w-48"
				name="author"
				aria-label={$translations.home.allChefs}
			>
				<option value="">{$translations.home.allChefs}</option>
				{#each data.authors as author (author)}
					<option value={author} selected={data.filters.author === author}>{author}</option>
				{/each}
			</select>
			<select
				class="select-bordered select bg-base-100 lg:max-w-52"
				name="sort"
				aria-label={$translations.home.sortUpdated}
			>
				<option value="updated" selected={data.filters.sort === 'updated'}
					>{$translations.home.sortUpdated}</option
				>
				<option value="author" selected={data.filters.sort === 'author'}
					>{$translations.home.sortChef}</option
				>
				<option value="title" selected={data.filters.sort === 'title'}
					>{$translations.home.sortTitle}</option
				>
			</select>
			<div class="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
				<a
					class:btn-primary={!data.filters.type}
					class="btn h-12 rounded-xl px-5 btn-sm"
					href={resolve(
						filterHref({
							q: data.filters.query,
							tag: data.filters.tag,
							author: data.filters.author,
							sort: data.filters.sort
						}) as '/'
					)}>{$translations.home.all}</a
				>
				<a
					class:btn-primary={data.filters.type === 'food'}
					class="btn h-12 rounded-xl px-5 btn-sm"
					href={resolve(
						filterHref({
							type: 'food',
							q: data.filters.query,
							tag: data.filters.tag,
							author: data.filters.author,
							sort: data.filters.sort
						}) as '/'
					)}>{$translations.home.food}</a
				>
				<a
					class:btn-primary={data.filters.type === 'drink'}
					class="btn h-12 rounded-xl px-5 btn-sm"
					href={resolve(
						filterHref({
							type: 'drink',
							q: data.filters.query,
							tag: data.filters.tag,
							author: data.filters.author,
							sort: data.filters.sort
						}) as '/'
					)}>{$translations.home.drinks}</a
				>
				<button class="btn h-12 gap-2 rounded-xl px-5 btn-neutral btn-sm" type="submit"
					><SlidersHorizontal size={16} /> {$translations.home.filter}</button
				>
			</div>
		</div>
		{#if data.tags.length}
			<div class="mt-3 flex gap-2 overflow-x-auto pt-1">
				{#each data.tags as tag (tag)}
					<a
						class:badge-primary={data.filters.tag === tag}
						class="badge badge-outline px-3 py-3 text-xs whitespace-nowrap"
						href={resolve(
							filterHref({
								tag,
								type: data.filters.type,
								q: data.filters.query,
								author: data.filters.author,
								sort: data.filters.sort
							}) as '/'
						)}>{tag}</a
					>
				{/each}
			</div>
		{/if}
	</form>

	{#if data.recipes.length}
		<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.recipes as recipe, index (recipe.id)}
				<RecipeCard {recipe} {index} />
			{/each}
		</div>
	{:else}
		<div class="rounded-3xl border border-dashed border-base-300 px-6 py-20 text-center">
			<h3 class="font-serif text-2xl font-bold">{$translations.home.emptyTitle}</h3>
			<p class="mt-2 text-base-content/60">{$translations.home.emptyBody}</p>
			<a class="btn mt-5 gap-2 btn-ghost" href={resolve('/')}
				>{$translations.home.showEvery} <ArrowRight size={16} /></a
			>
		</div>
	{/if}
</section>

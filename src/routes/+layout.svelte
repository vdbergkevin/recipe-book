<script lang="ts">
	import { resolve } from '$app/paths';
	import './layout.css';
	import Flower2 from 'lucide-svelte/icons/flower-2';
	import Heart from 'lucide-svelte/icons/heart';
	import favicon from '$lib/assets/favicon.svg';
	import EditModeToggle from '$lib/components/EditModeToggle.svelte';
	import LanguagePicker from '$lib/components/LanguagePicker.svelte';
	import ThemePicker from '$lib/components/ThemePicker.svelte';
	import { appName } from '$lib/config';
	import { translations } from '$lib/i18n';

	let { children } = $props();
	const brandWords = appName.trim().split(/\s+/);
	const brandLead = brandWords.shift() ?? appName;
	const brandTail = brandWords.join(' ');
	const brandLetters = Array.from(brandLead);
</script>

<svelte:head>
	<title>{$translations.meta.siteTitle}</title>
	<meta name="description" content={$translations.meta.siteDescription} />
	<meta name="theme-color" content="#FFF3DF" />
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="site-shell min-h-screen bg-base-100">
	<header class="antojo-header sticky top-0 z-40 backdrop-blur-xl">
		<div class="navbar mx-auto min-h-16 max-w-7xl px-4 sm:px-6">
			<a
				href={resolve('/')}
				class="mr-auto flex items-center gap-2 sm:gap-3"
				aria-label={$translations.meta.brand}
			>
				<span class="brand-mark grid h-10 w-10 place-items-center rounded-full"
					><Flower2 size={22} strokeWidth={2.4} /></span
				>
				<span class="brand-wordmark hidden min-[390px]:inline">
					<strong class="brand-letters" aria-hidden="true">
						{#each brandLetters as letter, index (index)}
							<span class={`brand-letter-${index % 6}`}>{letter}</span>
						{/each}
					</strong>
					<span class="sr-only">{appName}</span>
					{#if brandTail}<small>{brandTail}</small>{/if}
				</span>
			</a>
			<nav class="hidden items-center gap-1 md:flex" aria-label="Main navigation">
				<a class="btn rounded-full btn-ghost px-4 btn-sm" href={resolve('/')}
					>{$translations.nav.allRecipes}</a
				>
				<a
					class="btn pointer-events-none rounded-full btn-ghost px-4 opacity-70 btn-sm"
					href={resolve('/#favorites' as '/')}
					aria-disabled="true"><Heart size={15} /> {$translations.nav.favourites}</a
				>
			</nav>
			<div
				class="ml-1 flex items-center gap-1 border-l border-base-300 pl-2 sm:ml-2 sm:gap-2 sm:pl-3"
			>
				<LanguagePicker />
				<ThemePicker />
				<EditModeToggle />
			</div>
		</div>
		<div class="brand-ribbon absolute inset-x-0 bottom-0 h-0.5" aria-hidden="true"></div>
	</header>

	<main>{@render children()}</main>

	<footer class="antojo-footer relative mt-20 overflow-hidden">
		<div class="brand-ribbon absolute inset-x-0 top-0 h-1" aria-hidden="true"></div>
		<div
			class="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-9 text-sm sm:flex-row sm:items-center sm:justify-between"
		>
			<p class="font-serif text-base">{$translations.footer.tagline}</p>
			<p>{$translations.footer.privacy}</p>
		</div>
	</footer>
</div>

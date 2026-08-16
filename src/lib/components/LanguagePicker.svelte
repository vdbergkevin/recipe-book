<script lang="ts">
	import { onMount } from 'svelte';
	import Check from 'lucide-svelte/icons/check';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Languages from 'lucide-svelte/icons/languages';
	import { isLocale, locale, localeNames, translations, type Locale } from '$lib/i18n';

	const storageKey = 'our-table-language';
	const locales = Object.keys(localeNames) as Locale[];
	let languageMenu: HTMLDetailsElement;

	function applyLocale(value: Locale, save = true) {
		locale.set(value);
		document.documentElement.lang = value;
		if (save) localStorage.setItem(storageKey, value);
	}

	function chooseLocale(value: Locale) {
		applyLocale(value);
		languageMenu.open = false;
	}

	onMount(() => {
		const saved = localStorage.getItem(storageKey);
		applyLocale(isLocale(saved) ? saved : 'en', false);

		const syncLocale = (event: StorageEvent) => {
			if (event.key === storageKey && isLocale(event.newValue)) applyLocale(event.newValue, false);
		};
		window.addEventListener('storage', syncLocale);
		return () => window.removeEventListener('storage', syncLocale);
	});
</script>

<details bind:this={languageMenu} class="dropdown dropdown-end">
	<summary
		class="btn list-none gap-2 rounded-full px-3 btn-sm"
		aria-label={`${$translations.language.label}: ${localeNames[$locale]}`}
	>
		<Languages size={16} strokeWidth={2.2} />
		<span class="hidden font-bold uppercase sm:inline">{$locale}</span>
		<ChevronDown class="hidden sm:block" size={14} />
	</summary>
	<div
		class="dropdown-content z-50 mt-3 w-52 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-2xl"
	>
		<p class="px-3 pt-1 pb-2 text-xs font-extrabold tracking-[0.16em] text-primary uppercase">
			{$translations.language.choose}
		</p>
		<ul class="menu rounded-xl bg-base-200/60 p-1">
			{#each locales as language (language)}
				<li>
					<button
						type="button"
						class:active={$locale === language}
						onclick={() => chooseLocale(language)}
					>
						<span class="w-5"
							>{#if $locale === language}<Check size={15} />{/if}</span
						>
						<span class="flex-1 text-left font-semibold">{localeNames[language]}</span>
						<span class="text-xs font-bold uppercase opacity-50">{language}</span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
</details>

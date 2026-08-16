<script lang="ts">
	import { onMount } from 'svelte';
	import Check from 'lucide-svelte/icons/check';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Palette from 'lucide-svelte/icons/palette';
	import { appName } from '$lib/config';
	import { translations } from '$lib/i18n';

	const themeNames = [
		'antojo',
		'light',
		'dark',
		'cupcake',
		'bumblebee',
		'emerald',
		'corporate',
		'synthwave',
		'retro',
		'cyberpunk',
		'valentine',
		'halloween',
		'garden',
		'forest',
		'aqua',
		'lofi',
		'pastel',
		'fantasy',
		'wireframe',
		'black',
		'luxury',
		'dracula',
		'cmyk',
		'autumn',
		'business',
		'acid',
		'lemonade',
		'night',
		'coffee',
		'winter',
		'dim',
		'nord',
		'sunset',
		'caramellatte',
		'abyss',
		'silk'
	] as const;

	type ThemeName = (typeof themeNames)[number];
	const storageKey = 'our-table-theme';
	let activeTheme = $state<ThemeName>('antojo');
	let themeMenu: HTMLDetailsElement;

	function labelFor(theme: ThemeName) {
		if (theme === 'antojo') return appName;
		if (theme === 'lofi') return 'Lo-fi';
		if (theme === 'cmyk') return 'CMYK';
		return theme.charAt(0).toUpperCase() + theme.slice(1);
	}

	function isTheme(value: string | null): value is ThemeName {
		return themeNames.includes(value as ThemeName);
	}

	function applyTheme(theme: ThemeName, save = true) {
		activeTheme = theme;
		document.documentElement.dataset.theme = theme;
		if (save) localStorage.setItem(storageKey, theme);
		requestAnimationFrame(() => {
			const background = getComputedStyle(document.documentElement)
				.getPropertyValue('--color-base-100')
				.trim();
			document
				.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
				?.setAttribute('content', background);
		});
	}

	function chooseTheme(theme: ThemeName) {
		applyTheme(theme);
		themeMenu.open = false;
	}

	onMount(() => {
		const saved = localStorage.getItem(storageKey);
		const selected = saved === 'ourtable' ? 'antojo' : isTheme(saved) ? saved : 'antojo';
		applyTheme(selected, saved === 'ourtable');

		const syncTheme = (event: StorageEvent) => {
			if (event.key === storageKey && isTheme(event.newValue)) applyTheme(event.newValue, false);
		};
		window.addEventListener('storage', syncTheme);
		return () => window.removeEventListener('storage', syncTheme);
	});
</script>

<details bind:this={themeMenu} class="dropdown dropdown-end">
	<summary
		class="btn list-none gap-2 rounded-full px-3 btn-sm"
		aria-label={`${$translations.theme.appearance}: ${labelFor(activeTheme)}`}
	>
		<Palette size={16} strokeWidth={2.2} />
		<span class="hidden max-w-24 truncate sm:inline">{labelFor(activeTheme)}</span>
		<ChevronDown class="hidden sm:block" size={14} />
	</summary>
	<div
		class="dropdown-content z-50 mt-3 w-64 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-2xl"
	>
		<div class="flex items-center justify-between px-3 pt-1 pb-2">
			<div>
				<p class="text-xs font-extrabold tracking-[0.16em] text-primary uppercase">
					{$translations.theme.appearance}
				</p>
				<p class="mt-0.5 text-xs text-base-content/55">{$translations.theme.saved}</p>
			</div>
			<span class="badge badge-ghost badge-sm">{themeNames.length}</span>
		</div>
		<ul
			class="menu max-h-80 flex-nowrap overflow-y-auto rounded-xl bg-base-200/60 p-1"
			aria-label={$translations.theme.choose}
		>
			{#each themeNames as theme (theme)}
				<li>
					<button
						type="button"
						class:active={activeTheme === theme}
						onclick={() => chooseTheme(theme)}
					>
						<span class="w-5"
							>{#if activeTheme === theme}<Check size={15} />{/if}</span
						>
						<span class="flex-1 text-left font-semibold">{labelFor(theme)}</span>
						<span
							data-theme={theme}
							class="flex gap-1 rounded-full border border-base-300 bg-base-100 p-1"
							aria-hidden="true"
						>
							<span class="h-2.5 w-2.5 rounded-full bg-primary"></span>
							<span class="h-2.5 w-2.5 rounded-full bg-secondary"></span>
							<span class="h-2.5 w-2.5 rounded-full bg-accent"></span>
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
</details>

<script lang="ts">
	import { onMount } from 'svelte';
	import PencilLine from 'lucide-svelte/icons/pencil-line';
	import { editMode } from '$lib/edit-mode';
	import { translations } from '$lib/i18n';

	onMount(() => editMode.set(localStorage.getItem('our-table-edit-mode') === 'true'));

	function toggle() {
		editMode.update((enabled) => {
			localStorage.setItem('our-table-edit-mode', String(!enabled));
			return !enabled;
		});
	}
</script>

<button
	type="button"
	class:btn-primary={$editMode}
	class="btn gap-2 rounded-full px-4 font-semibold btn-sm"
	aria-pressed={$editMode}
	onclick={toggle}
>
	<PencilLine size={15} strokeWidth={2.2} />
	<span class="hidden sm:inline">{$translations.nav.editMode}</span>
	<span class="sm:hidden">{$translations.nav.edit}</span>
	<span class:status-success={$editMode} class:status-neutral={!$editMode} class="status"></span>
</button>

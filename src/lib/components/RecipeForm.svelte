<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import ImagePlus from 'lucide-svelte/icons/image-plus';
	import Plus from 'lucide-svelte/icons/plus';
	import Save from 'lucide-svelte/icons/save';
	import Trash2 from 'lucide-svelte/icons/trash-2';
	import { countryCodes, countryFlag, countryName } from '$lib/countries';
	import { formatMessage, locale, translations } from '$lib/i18n';
	import type { Recipe, RecipeSummary } from '$lib/types';

	type IngredientRow = {
		quantity: string;
		unit: string;
		customUnit: boolean;
		item: string;
		note: string;
		optional: boolean;
	};
	type StepRow = { instruction: string };
	type Draft = { savedAt: number; fields: Record<string, string[]> };
	const ingredientUnitOptions = [
		'g',
		'kg',
		'ml',
		'cl',
		'dl',
		'l',
		'tsp',
		'tbsp',
		'cup',
		'piece',
		'pinch',
		'clove',
		'slice',
		'can',
		'package'
	] as const;

	function isPresetUnit(unit: string) {
		return ingredientUnitOptions.includes(unit as (typeof ingredientUnitOptions)[number]);
	}

	function emptyIngredient(): IngredientRow {
		return { quantity: '', unit: '', customUnit: false, item: '', note: '', optional: false };
	}

	let {
		recipe = null,
		availableRecipes = [],
		formAction,
		submitLabel,
		errors = {}
	}: {
		recipe?: Recipe | null;
		availableRecipes?: RecipeSummary[];
		formAction?: string;
		submitLabel: string;
		errors?: Record<string, string[]>;
	} = $props();

	let ingredientRows = $state<IngredientRow[]>(
		untrack(
			() =>
				recipe?.ingredients.map(({ quantity, unit, item, note, optional }) => ({
					quantity,
					unit,
					customUnit: Boolean(unit && !isPresetUnit(unit)),
					item,
					note: note ?? '',
					optional
				})) ?? [emptyIngredient(), emptyIngredient()]
		)
	);
	let stepRows = $state<StepRow[]>(
		untrack(
			() =>
				recipe?.steps.map(({ instruction }) => ({ instruction })) ?? [
					{ instruction: '' },
					{ instruction: '' }
				]
		)
	);
	let cancelHref = $derived(
		recipe ? resolve('/recipes/[slug]', { slug: recipe.slug }) : resolve('/')
	);
	let localizedCountries = $derived(
		countryCodes
			.map((code) => ({ code, name: countryName(code, $locale) }))
			.sort((a, b) => a.name.localeCompare(b.name, $locale))
	);
	const draftKey = untrack(() => `antojo:recipe-draft:${recipe?.id ?? 'new'}`);
	let formElement: HTMLFormElement;
	let imageInput: HTMLInputElement;
	let objectUrl: string | null = null;
	let saveTimer: ReturnType<typeof setTimeout> | undefined;
	let draftSaved = $state(false);
	let draftRestored = $state(false);
	let imagePreview = $state<string | null>(
		untrack(() =>
			recipe?.imagePath ? resolve('/uploads/[filename]', { filename: recipe.imagePath }) : null
		)
	);
	let removeImage = $state(false);

	function releaseObjectUrl() {
		if (objectUrl) URL.revokeObjectURL(objectUrl);
		objectUrl = null;
	}

	function selectImage(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		releaseObjectUrl();
		if (!file) {
			imagePreview = recipe?.imagePath
				? resolve('/uploads/[filename]', { filename: recipe.imagePath })
				: null;
			return;
		}
		objectUrl = URL.createObjectURL(file);
		imagePreview = objectUrl;
		removeImage = false;
	}

	function clearImage() {
		releaseObjectUrl();
		imageInput.value = '';
		imagePreview = null;
		removeImage = Boolean(recipe?.imagePath);
		scheduleDraftSave();
	}

	function addIngredient() {
		ingredientRows.push(emptyIngredient());
		scheduleDraftSave();
	}

	function addStep() {
		stepRows.push({ instruction: '' });
		scheduleDraftSave();
	}

	function serializeDraft(): Draft {
		const fields: Record<string, string[]> = {};
		for (const element of Array.from(formElement.elements)) {
			const name = (element as HTMLInputElement).name;
			if (name && name !== 'image') fields[name] ??= [];
		}
		for (const [name, value] of new FormData(formElement)) {
			if (typeof value === 'string' && name !== 'image') (fields[name] ??= []).push(value);
		}
		return { savedAt: Date.now(), fields };
	}

	function saveDraft() {
		try {
			localStorage.setItem(draftKey, JSON.stringify(serializeDraft()));
			draftSaved = true;
		} catch {
			// Draft saving is a convenience and should never block editing.
		}
	}

	function scheduleDraftSave() {
		if (saveTimer) clearTimeout(saveTimer);
		draftSaved = false;
		saveTimer = setTimeout(saveDraft, 450);
	}

	function applyDraftFields(fields: Record<string, string[]>) {
		const groups: Record<
			string,
			Array<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
		> = {};
		for (const element of Array.from(formElement.elements)) {
			if (
				element instanceof HTMLInputElement ||
				element instanceof HTMLTextAreaElement ||
				element instanceof HTMLSelectElement
			) {
				if (element.name && element.name !== 'image') {
					(groups[element.name] ??= []).push(element);
				}
			}
		}

		for (const [name, elements] of Object.entries(groups)) {
			const values = fields[name] ?? [];
			for (const [index, element] of elements.entries()) {
				if (element instanceof HTMLInputElement && ['checkbox', 'radio'].includes(element.type)) {
					element.checked = values.includes(element.value);
				} else if (!(element instanceof HTMLInputElement && element.type === 'hidden')) {
					element.value = values[index] ?? (elements.length === 1 ? (values[0] ?? '') : '');
				}
			}
		}
	}

	async function restoreDraft() {
		try {
			const raw = localStorage.getItem(draftKey);
			if (!raw) return;
			const draft = JSON.parse(raw) as Draft;
			if (!draft?.fields || typeof draft.savedAt !== 'number') return;

			const fields = draft.fields;
			const ingredientCount = Math.max(
				fields.ingredientQuantity?.length ?? 0,
				fields.ingredientUnit?.length ?? 0,
				fields.ingredientItem?.length ?? 0,
				fields.ingredientNote?.length ?? 0,
				1
			);
			const optionalIndexes = new Set(fields.ingredientOptional ?? []);
			ingredientRows = Array.from({ length: ingredientCount }, (_, index) => ({
				quantity: fields.ingredientQuantity?.[index] ?? '',
				unit: fields.ingredientUnit?.[index] ?? '',
				customUnit: Boolean(
					fields.ingredientUnit?.[index] && !isPresetUnit(fields.ingredientUnit[index])
				),
				item: fields.ingredientItem?.[index] ?? '',
				note: fields.ingredientNote?.[index] ?? '',
				optional: optionalIndexes.has(String(index))
			}));
			const stepCount = Math.max(fields.step?.length ?? 0, 1);
			stepRows = Array.from({ length: stepCount }, (_, index) => ({
				instruction: fields.step?.[index] ?? ''
			}));
			removeImage = fields.removeImage?.[0] === 'true';
			if (removeImage) imagePreview = null;
			await tick();
			applyDraftFields(fields);
			draftRestored = true;
			draftSaved = true;
		} catch {
			localStorage.removeItem(draftKey);
		}
	}

	function discardDraft() {
		localStorage.removeItem(draftKey);
		location.reload();
	}

	const enhanceSubmit: SubmitFunction = () => {
		return async ({ result, update }) => {
			if (result.type === 'redirect' || result.type === 'success')
				localStorage.removeItem(draftKey);
			await update();
		};
	};

	onMount(restoreDraft);
	onDestroy(() => {
		releaseObjectUrl();
		if (saveTimer) clearTimeout(saveTimer);
	});
</script>

<form
	bind:this={formElement}
	method="POST"
	action={formAction}
	enctype="multipart/form-data"
	class="space-y-8"
	use:enhance={enhanceSubmit}
	oninput={scheduleDraftSave}
	onchange={scheduleDraftSave}
>
	<input type="hidden" name="locale" value={$locale} />
	<input type="hidden" name="removeImage" value={removeImage ? 'true' : 'false'} />
	<section class="form-section">
		<div class="section-heading">
			<span>01</span>
			<div>
				<h2>{$translations.form.basics}</h2>
				<p>{$translations.form.basicsHelp}</p>
			</div>
		</div>

		<div class="grid gap-5 md:grid-cols-2">
			<div class="form-control md:col-span-2">
				<span class="label-text">{$translations.form.photo}</span>
				<p id="photo-help" class="mt-1 mb-3 text-sm text-base-content/55">
					{$translations.form.photoHelp}
				</p>
				<div class="overflow-hidden rounded-3xl border border-base-300 bg-base-200/45">
					<label class="group relative block h-56 cursor-pointer overflow-hidden sm:h-72">
						<input
							bind:this={imageInput}
							class="sr-only"
							type="file"
							name="image"
							accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
							aria-describedby="photo-help"
							onchange={selectImage}
						/>
						{#if imagePreview}
							<img
								class="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
								src={imagePreview}
								alt={$translations.form.photoPreview}
							/>
							<span
								class="absolute right-4 bottom-4 rounded-full bg-base-100/90 px-4 py-2 text-sm font-bold shadow-lg backdrop-blur-sm"
								><ImagePlus class="mr-2 inline" size={16} />
								{$translations.form.replacePhoto}</span
							>
						{:else}
							<span class="absolute inset-0 grid place-items-center p-6 text-center">
								<span>
									<span
										class="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"
										><ImagePlus size={28} /></span
									>
									<strong class="mt-4 block text-lg">{$translations.form.choosePhoto}</strong>
									<small class="mt-1 block text-base-content/55"
										>{$translations.form.photoFormats}</small
									>
								</span>
							</span>
						{/if}
					</label>
				</div>
				{#if imagePreview}
					<button
						class="btn mt-2 gap-2 self-start btn-ghost btn-sm"
						type="button"
						onclick={clearImage}><Trash2 size={15} /> {$translations.form.removePhoto}</button
					>
				{/if}
				{#if errors.image}<span class="field-error mt-2">{errors.image[0]}</span>{/if}
			</div>

			<label class="form-control md:col-span-2">
				<span class="label-text">{$translations.form.name}</span>
				<input
					class="input-bordered input w-full"
					name="title"
					value={recipe?.title ?? ''}
					required
					placeholder={$translations.form.namePlaceholder}
				/>
				{#if errors.title}<span class="field-error">{errors.title[0]}</span>{/if}
			</label>

			<label class="form-control md:col-span-2">
				<span class="label-text">{$translations.form.description}</span>
				<textarea
					class="textarea-bordered textarea min-h-24 w-full"
					name="description"
					required
					placeholder={$translations.form.descriptionPlaceholder}
					>{recipe?.description ?? ''}</textarea
				>
				{#if errors.description}<span class="field-error">{errors.description[0]}</span>{/if}
			</label>

			<label class="form-control md:col-span-2">
				<span class="label-text"
					>{$translations.form.author}
					<small>({$translations.form.commaSeparated})</small></span
				>
				<input
					class="input-bordered input w-full"
					name="author"
					value={recipe?.author ?? ''}
					required
					placeholder={$translations.form.authorPlaceholder}
				/>
				{#if errors.author}<span class="field-error">{errors.author[0]}</span>{/if}
			</label>

			<label class="form-control md:col-span-2">
				<span class="label-text"
					>{$translations.form.country} <small>{$translations.form.optional}</small></span
				>
				<select class="select-bordered select w-full" name="countryCode">
					<option value="">{$translations.form.noCountry}</option>
					{#each localizedCountries as country (country.code)}
						<option value={country.code} selected={recipe?.countryCode === country.code}
							>{countryFlag(country.code)} {country.name}</option
						>
					{/each}
				</select>
			</label>

			<fieldset class="form-control">
				<legend class="label-text">{$translations.form.type}</legend>
				<div class="join mt-2 w-full">
					<input
						class="btn join-item flex-1"
						type="radio"
						name="type"
						value="food"
						aria-label={$translations.form.food}
						checked={!recipe || recipe.type === 'food'}
					/>
					<input
						class="btn join-item flex-1"
						type="radio"
						name="type"
						value="drink"
						aria-label={$translations.form.drink}
						checked={recipe?.type === 'drink'}
					/>
				</div>
			</fieldset>

			<label class="form-control">
				<span class="label-text">{$translations.form.category}</span>
				<input
					class="input-bordered input w-full"
					name="category"
					value={recipe?.category ?? ''}
					required
					placeholder={$translations.form.categoryPlaceholder}
					list="category-options"
				/>
				<datalist id="category-options"
					><option value="Breakfast"></option><option value="Lunch"></option><option value="Dinner"
					></option><option value="Pasta"></option><option value="Baking"></option><option
						value="Cocktail"
					></option><option value="Alcohol-free"></option></datalist
				>
				{#if errors.category}<span class="field-error">{errors.category[0]}</span>{/if}
			</label>

			<label class="form-control">
				<span class="label-text"
					>{$translations.form.prepTime} <small>{$translations.form.minutes}</small></span
				>
				<input
					class="input-bordered input w-full"
					name="prepMinutes"
					type="number"
					min="0"
					value={recipe?.prepMinutes ?? 10}
					required
				/>
			</label>

			<label class="form-control">
				<span class="label-text"
					>{$translations.form.cookTime} <small>{$translations.form.minutes}</small></span
				>
				<input
					class="input-bordered input w-full"
					name="cookMinutes"
					type="number"
					min="0"
					value={recipe?.cookMinutes ?? 20}
					required
				/>
			</label>

			<label class="form-control">
				<span class="label-text">{$translations.form.servingsCount}</span>
				<input
					class="input-bordered input w-full"
					name="servingsCount"
					type="number"
					min="1"
					max="1000"
					value={recipe?.servingsCount ?? 4}
					required
				/>
			</label>

			<label class="form-control">
				<span class="label-text">{$translations.form.yield}</span>
				<input
					class="input-bordered input w-full"
					name="servings"
					value={recipe?.servings ?? ''}
					required
					placeholder={$translations.form.yieldPlaceholder}
				/>
				{#if errors.servings}<span class="field-error">{errors.servings[0]}</span>{/if}
			</label>

			<label class="form-control">
				<span class="label-text"
					>{$translations.form.tags} <small>{$translations.form.commaSeparated}</small></span
				>
				<input
					class="input-bordered input w-full"
					name="tags"
					value={recipe?.tags.join(', ') ?? ''}
					placeholder={$translations.form.tagsPlaceholder}
				/>
			</label>
		</div>
	</section>

	<section class="form-section">
		<div class="section-heading">
			<span>02</span>
			<div>
				<h2>{$translations.form.ingredients}</h2>
				<p>{$translations.form.ingredientsHelp}</p>
			</div>
		</div>
		<div class="space-y-3">
			{#each ingredientRows as ingredient, index (ingredient)}
				<div class="ingredient-row">
					<div class="grid flex-1 grid-cols-2 gap-2 md:grid-cols-[0.7fr_0.7fr_2fr_1.4fr]">
						<input
							class="input-bordered input min-w-0"
							name="ingredientQuantity"
							bind:value={ingredient.quantity}
							aria-label={`${$translations.form.ingredients} ${index + 1} ${$translations.form.quantity}`}
							placeholder="2"
						/>
						<div class="min-w-0">
							<select
								class="select-bordered select w-full min-w-0"
								value={ingredient.customUnit ? '__custom' : ingredient.unit}
								aria-label={`${$translations.form.ingredients} ${index + 1} ${$translations.form.unit}`}
								onchange={(event) => {
									const selected = (event.currentTarget as HTMLSelectElement).value;
									ingredient.customUnit = selected === '__custom';
									ingredient.unit = ingredient.customUnit ? '' : selected;
								}}
							>
								<option value="">{$translations.form.chooseUnit}</option>
								{#each ingredientUnitOptions as unit (unit)}
									<option value={unit}>{unit}</option>
								{/each}
								<option value="__custom">{$translations.form.customUnit}</option>
							</select>
							{#if ingredient.customUnit}
								<input
									class="input-bordered input mt-2 w-full min-w-0"
									name="ingredientUnit"
									bind:value={ingredient.unit}
									aria-label={`${$translations.form.customUnit}: ${index + 1}`}
									placeholder={$translations.form.unitPlaceholder}
								/>
							{:else}
								<input type="hidden" name="ingredientUnit" value={ingredient.unit} />
							{/if}
						</div>
						<input
							class="input-bordered input col-span-2 min-w-0 md:col-span-1"
							name="ingredientItem"
							bind:value={ingredient.item}
							aria-label={`${$translations.form.ingredients} ${index + 1} ${$translations.form.ingredientName}`}
							placeholder={$translations.form.ingredientPlaceholder}
						/>
						<input
							class="input-bordered input col-span-2 min-w-0 md:col-span-1"
							name="ingredientNote"
							bind:value={ingredient.note}
							aria-label={`${$translations.form.ingredients} ${index + 1} ${$translations.form.ingredientNote}`}
							placeholder={$translations.form.notePlaceholder}
						/>
						<label
							class="col-span-2 flex w-fit cursor-pointer items-center gap-2 text-xs font-semibold text-base-content/60 md:col-span-4"
						>
							<input
								class="checkbox checkbox-sm checkbox-primary"
								type="checkbox"
								name="ingredientOptional"
								value={index}
								bind:checked={ingredient.optional}
							/>
							{$translations.form.optionalIngredient}
						</label>
					</div>
					<button
						class="btn btn-square shrink-0 btn-ghost text-base-content/40"
						type="button"
						aria-label={formatMessage($translations.form.removeIngredient, { number: index + 1 })}
						onclick={() => {
							ingredientRows.splice(index, 1);
							scheduleDraftSave();
						}}
						disabled={ingredientRows.length === 1}><Trash2 size={17} /></button
					>
				</div>
			{/each}
		</div>
		{#if errors.ingredients}<p class="field-error mt-3">{errors.ingredients[0]}</p>{/if}
		<button class="btn mt-4 gap-2 btn-ghost btn-sm" type="button" onclick={addIngredient}
			><Plus size={16} /> {$translations.form.addIngredient}</button
		>
	</section>

	<section class="form-section">
		<div class="section-heading">
			<span>03</span>
			<div>
				<h2>{$translations.form.method}</h2>
				<p>{$translations.form.methodHelp}</p>
			</div>
		</div>
		<div class="space-y-3">
			{#each stepRows as step, index (step)}
				<div class="flex items-start gap-3">
					<span
						class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 font-serif font-bold text-primary"
						>{index + 1}</span
					>
					<textarea
						class="textarea-bordered textarea min-h-20 flex-1"
						name="step"
						bind:value={step.instruction}
						aria-label={formatMessage($translations.form.step, { number: index + 1 })}
						placeholder={$translations.form.stepPlaceholder}></textarea>
					<button
						class="btn btn-square shrink-0 btn-ghost text-base-content/40"
						type="button"
						aria-label={formatMessage($translations.form.removeStep, { number: index + 1 })}
						onclick={() => {
							stepRows.splice(index, 1);
							scheduleDraftSave();
						}}
						disabled={stepRows.length === 1}><Trash2 size={17} /></button
					>
				</div>
			{/each}
		</div>
		{#if errors.steps}<p class="field-error mt-3">{errors.steps[0]}</p>{/if}
		<button class="btn mt-4 gap-2 btn-ghost btn-sm" type="button" onclick={addStep}
			><Plus size={16} /> {$translations.form.addStep}</button
		>
	</section>

	<section class="form-section">
		<div class="section-heading">
			<span>04</span>
			<div>
				<h2>{$translations.form.goodToKnow}</h2>
				<p>{$translations.form.goodToKnowHelp}</p>
			</div>
		</div>
		<div class="grid gap-5">
			<label class="form-control">
				<span class="label-text"
					>{$translations.form.sourceLink} <small>{$translations.form.optional}</small></span
				>
				<input
					class="input-bordered input w-full"
					type="url"
					name="sourceUrl"
					value={recipe?.sourceUrl ?? ''}
					placeholder="https://…"
				/>
				{#if errors.sourceUrl}<span class="field-error">{errors.sourceUrl[0]}</span>{/if}
			</label>
			<label class="form-control">
				<span class="label-text"
					>{$translations.form.privateNotes} <small>{$translations.form.optional}</small></span
				>
				<textarea
					class="textarea-bordered textarea min-h-24 w-full"
					name="notes"
					placeholder={$translations.form.notesPlaceholder}>{recipe?.notes ?? ''}</textarea
				>
			</label>

			{#if availableRecipes.length}
				<fieldset class="rounded-2xl border border-base-300 bg-base-200/35 p-4 sm:p-5">
					<legend class="px-2 font-serif text-xl font-bold">
						{$translations.form.relatedRecipes}
					</legend>
					<p class="mb-4 text-sm text-base-content/55">
						{$translations.form.relatedRecipesHelp}
					</p>
					<div class="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
						{#each availableRecipes as related (related.id)}
							<label
								class="flex cursor-pointer items-start gap-3 rounded-xl border border-base-300 bg-base-100/75 p-3 transition hover:border-primary/45"
							>
								<input
									class="checkbox mt-0.5 checkbox-sm checkbox-primary"
									type="checkbox"
									name="relatedRecipeId"
									value={related.id}
									checked={recipe?.relatedRecipeIds.includes(related.id)}
								/>
								<span class="min-w-0">
									<strong class="block truncate text-sm">{related.title}</strong>
									<small class="block truncate text-base-content/50"
										>{related.countryCode
											? `${countryFlag(related.countryCode)} ${countryName(related.countryCode, $locale)} · `
											: ''}{related.category}</small
									>
								</span>
							</label>
						{/each}
					</div>
				</fieldset>
			{/if}
		</div>
	</section>

	<div
		class="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100/90 p-3 shadow-xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between"
	>
		<div class="min-w-0 px-2">
			{#if draftSaved || draftRestored}
				<p class="flex items-center gap-2 text-xs font-bold text-success">
					<Save size={14} />
					{draftRestored ? $translations.form.draftRestored : $translations.form.draftSaved}
				</p>
				<p class="mt-0.5 text-[0.68rem] text-base-content/45">
					{$translations.form.draftPhotoNote}
				</p>
			{/if}
		</div>
		<div class="flex items-center justify-end gap-1 sm:gap-2">
			{#if draftRestored}
				<button class="btn btn-ghost btn-sm" type="button" onclick={discardDraft}
					>{$translations.form.discardDraft}</button
				>
			{/if}
			<a class="btn btn-ghost" href={cancelHref}>{$translations.form.cancel}</a>
			<button class="btn px-6 btn-primary sm:px-8" type="submit">{submitLabel}</button>
		</div>
	</div>
</form>

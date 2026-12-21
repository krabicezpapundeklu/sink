<script lang="ts">
	import EVENT_TYPES from '../../../event.types.json';

	import { ITEM_TYPES, itemTypeFromKey } from '#lib/shared.js';

	let {
		query,
		system,
		type,
		eventType,
		systems = [],
		from,
		onsearch
	}: {
		query: string;
		system: string[];
		type: string[];
		eventType: number[];
		systems: string[];
		from: string;
		onsearch: (data: FormData) => void;
	} = $props();

	let form: HTMLFormElement;
	let dateFilter: HTMLInputElement;
	let modalEl: HTMLElement;
	let showHelpModal: boolean = $state(false);

	let bootstrapLoaded = false;

	// Bootstrap's dropdown/collapse behavior is only needed once the user interacts with
	// the filter bar, so keep it out of the initial bundle and load it on first interaction.
	const loadBootstrap = () => {
		if (bootstrapLoaded) {
			return;
		}

		bootstrapLoaded = true;
		void import('bootstrap/js/dist/collapse');
		void import('bootstrap/js/dist/dropdown');
	};

	const onModalKeydown = (e: KeyboardEvent) => {
		if (e.key === 'Escape') {
			showHelpModal = false;
			return;
		}

		if (e.key !== 'Tab') {
			return;
		}

		// Trap Tab inside the modal while it is open.
		const focusables = Array.from(
			modalEl.querySelectorAll<HTMLElement>(
				'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
			)
		);
		if (focusables.length === 0) {
			return;
		}

		const first = focusables[0];
		const last = focusables[focusables.length - 1];

		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	};

	$effect(() => {
		if (!showHelpModal) {
			return;
		}

		modalEl.querySelector<HTMLElement>('button')?.focus();

		return () => document.querySelector<HTMLButtonElement>('button[title="Search Help"]')?.focus();
	});

	const version = import.meta.env.CARGO_PKG_VERSION;

	const applyDateFilter = (data: FormData) => {
		let date = dateFilter.valueAsDate;

		if (date) {
			// eslint-disable-next-line svelte/prefer-svelte-reactivity -- Used only for this local date calculation.
			const utcDate = new Date(
				date.getUTCFullYear(),
				date.getUTCMonth(),
				date.getUTCDate(),
				date.getUTCHours(),
				date.getUTCMinutes(),
				date.getUTCSeconds()
			);

			data.set('from', utcDate.toISOString().substring(0, 16).replace('T', ' '));
			utcDate.setDate(utcDate.getDate() + 1);
			data.set('to', utcDate.toISOString().substring(0, 16).replace('T', ' '));
		}
	};

	const clearFilter = (...filters: string[]) => {
		const data = new FormData(form);

		applyDateFilter(data);

		for (const filter of filters) {
			data.delete(filter);
		}

		onsearch(data);
	};

	const getSelectedEventGroups = () => {
		let selected = [];

		for (const eventTypeGroup of EVENT_TYPES) {
			if (isSelected(eventTypeGroup, eventType)) {
				selected.push(eventTypeGroup.name);
			}
		}

		return selected;
	};

	const isSelected = (
		eventTypeGroup: { types: { id: number }[] },
		selectedEventTypes: number[]
	) => {
		for (const et of eventTypeGroup.types) {
			if (selectedEventTypes.indexOf(et.id) !== -1) {
				return true;
			}
		}

		return false;
	};

	const search = (e: Event) => {
		e.preventDefault();

		let data = new FormData(form);

		applyDateFilter(data);
		onsearch(data);
	};

	const handleFilterKeydown = (e: KeyboardEvent) => {
		if (['ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(e.key) === -1) {
			return;
		}

		const dropdown = (e.target as HTMLElement).closest('.dropdown');
		const menu = dropdown?.querySelector<HTMLElement>('.dropdown-menu');
		if (!menu || !dropdown) {
			return;
		}

		e.preventDefault();
		// Bootstrap's delegated keydown handlers run in capture phase on document and
		// stop arrow keys before they reach the element; take over from here.
		e.stopPropagation();

		// Open the menu first, otherwise hidden items have no offsetParent.
		if (!menu.classList.contains('show')) {
			dropdown.querySelector<HTMLButtonElement>('button[data-bs-toggle="dropdown"]')?.click();
		}

		const items = Array.from(
			menu.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')
		).filter((i) => i.offsetParent !== null);

		if (items.length === 0) {
			return;
		}

		const current = items.indexOf(document.activeElement as HTMLInputElement);
		let next: number;

		if (e.key === 'Home') {
			next = 0;
		} else if (e.key === 'End') {
			next = items.length - 1;
		} else if (current === -1) {
			next = e.key === 'ArrowDown' ? 0 : items.length - 1;
		} else {
			next = (current + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
		}

		items[next].focus();
	};

	$effect(() => {
		window.addEventListener('keydown', handleFilterKeydown, true);
		return () => window.removeEventListener('keydown', handleFilterKeydown, true);
	});

	$effect(() => {
		if (from) {
			const date = new Date(from.replace(' ', 'T') + 'Z');
			dateFilter.value = `${date.getFullYear()}-${('0' + (date.getMonth() + 1)).slice(-2)}-${('0' + date.getDate()).slice(-2)}`;
		} else {
			dateFilter.value = '';
		}
	});

	const selectedEventGroups = getSelectedEventGroups();
</script>

<form
	class="d-flex w-100"
	onsubmit={search}
	onpointerover={loadBootstrap}
	onfocusin={loadBootstrap}
	bind:this={form}
>
	<label class="d-none" for="query">Search</label>
	<div class="input-group w-25em">
		<button
			class="btn btn-outline-secondary btn-icon"
			type="button"
			title="Search Help"
			onclick={() => (showHelpModal = !showHelpModal)}
			><span class="material-symbols-outlined">help</span></button
		>
		<input
			class="form-control"
			id="query"
			name="query"
			placeholder="Search"
			type="text"
			value={query}
		/>
		<button
			class="btn btn-outline-secondary btn-icon"
			type="button"
			title="Clear Search"
			onclick={() => clearFilter('query')}
			><span class="material-symbols-outlined">close</span></button
		>
	</div>
	<div class="dropdown ms-2">
		<div class="btn-group" role="group">
			<button
				class="btn btn-outline-secondary dropdown-toggle flat-end"
				type="button"
				data-bs-toggle="dropdown"
				data-bs-auto-close="outside"
				data-bs-reference="parent"
				aria-expanded="false"
			>
				<span class="text-nowrap me-1"
					><b>System:</b>
					{system.length === 0
						? 'All'
						: system.length === 1
							? system[0]
							: `${system.length} selected`}</span
				>
			</button>
			<div class="bg-white dropdown-menu p-0 shadow-sm">
				<fieldset>
					<legend class="visually-hidden">System</legend>
					<ul class="list-group">
						{#each systems as s, i (s)}
							<li
								class="align-items-center border-0 d-flex list-group-item list-group-item-action text-nowrap p-1"
							>
								<input
									class="visually-hidden"
									id="system-{i}"
									name="system"
									type="checkbox"
									value={s}
									bind:group={system}
									onchange={search}
								/>
								<span class="material-symbols-outlined check-icon" aria-hidden="true"
									>{#if system.includes(s)}check{/if}</span
								>
								<label class="form-check-label me-1 stretched-link" for="system-{i}">{s}</label>
							</li>
						{/each}
					</ul>
				</fieldset>
			</div>
			<button
				class="btn btn-outline-secondary btn-icon rounded-end"
				type="button"
				title="Clear System Filter"
				onclick={() => clearFilter('system')}
				><span class="material-symbols-outlined">close</span></button
			>
		</div>
	</div>

	<div class="dropdown ms-2">
		<div class="btn-group" role="group">
			<button
				class="btn btn-outline-secondary dropdown-toggle flat-end"
				type="button"
				data-bs-toggle="dropdown"
				data-bs-auto-close="outside"
				data-bs-reference="parent"
				aria-expanded="false"
			>
				<span class="text-nowrap me-1"
					><b>Type:</b>
					{type.length === 0
						? 'All'
						: type.length === 1
							? itemTypeFromKey(type[0]).name
							: `${type.length} selected`}</span
				>
			</button>
			<div class="bg-white dropdown-menu p-0 shadow-sm">
				<fieldset>
					<legend class="visually-hidden">Type</legend>
					<ul class="list-group">
						{#each ITEM_TYPES as t, i (t)}
							<li
								class="align-items-center border-0 d-flex list-group-item list-group-item-action text-nowrap p-1"
							>
								<input
									class="visually-hidden"
									id="type-{i}"
									name="type"
									type="checkbox"
									value={t.key}
									bind:group={type}
									onchange={search}
								/>
								<span class="material-symbols-outlined check-icon" aria-hidden="true"
									>{#if type.includes(t.key)}check{/if}</span
								>
								<label class="form-check-label me-1 stretched-link" for="type-{i}">{t.name}</label>
							</li>
						{/each}
					</ul>
				</fieldset>
			</div>
			<button
				class="btn btn-outline-secondary btn-icon rounded-end"
				type="button"
				title="Clear Type Filter"
				onclick={() => clearFilter('type', 'eventType')}
				><span class="material-symbols-outlined">close</span></button
			>
		</div>
	</div>

	{#if type.includes('event_notification') || type.includes('event_payload')}
		<div class="dropdown ms-2">
			<div class="btn-group" role="group">
				<button
					class="btn btn-outline-secondary dropdown-toggle flat-end"
					type="button"
					data-bs-toggle="dropdown"
					data-bs-auto-close="outside"
					data-bs-reference="parent"
					aria-expanded="false"
				>
					<span class="text-nowrap me-1"
						><b>Event Type:</b>
						{eventType.length === 0 ? 'All' : `${eventType.length} selected`}</span
					>
				</button>
				<div class="dropdown-menu mh-30em mw-25em overflow-auto p-0 shadow-sm">
					<div class="accordion accordion-flush overflow-hidden">
						<fieldset>
							<legend class="visually-hidden">Event Type</legend>
							{#each EVENT_TYPES as eventGroup (eventGroup.name)}
								{@const selected = selectedEventGroups.indexOf(eventGroup.name) !== -1}
								<div class="accordion-item">
									<h2 class="accordion-header">
										<button
											class="accordion-button bg-white"
											type="button"
											data-bs-toggle="collapse"
											data-bs-target="#eventGroup-{eventGroup.name}"
											aria-expanded={selected}
											aria-controls="#eventGroup-{eventGroup.name}"
											class:collapsed={!selected}
											class:fw-bold={isSelected(eventGroup, eventType)}
										>
											{eventGroup.name}
										</button>
									</h2>
									<div
										id="eventGroup-{eventGroup.name}"
										class="accordion-collapse collapse {selected ? 'show' : ''}"
									>
										<div class="accordion-body p-0">
											<ul class="list-group list-group-flush">
												{#each eventGroup.types as t (t.id)}
													<li
														class="align-items-center border-bottom-0 d-flex list-group-item list-group-item-action text-nowrap"
													>
														<input
															class="visually-hidden"
															id="eventType-{t.id}"
															name="eventType"
															type="checkbox"
															value={t.id}
															bind:group={eventType}
															onchange={search}
														/>
														<span class="material-symbols-outlined check-icon" aria-hidden="true"
															>{#if eventType.includes(t.id)}check{/if}</span
														>
														<label class="form-check-label stretched-link" for="eventType-{t.id}"
															>{t.id} - {t.name}</label
														>
													</li>
												{/each}
											</ul>
										</div>
									</div>
								</div>
							{/each}
						</fieldset>
					</div>
				</div>
				<button
					class="btn btn-outline-secondary btn-icon rounded-end"
					type="button"
					title="Clear Event Type Filter"
					onclick={() => clearFilter('eventType')}
					><span class="material-symbols-outlined">close</span></button
				>
			</div>
		</div>
	{/if}

	<div class="input-group ms-2 w-auto">
		<span class="input-group-text" id="date-filter-label"><b>Date:</b></span>
		<input
			class="form-control"
			id="date-filter"
			type="date"
			aria-labelledby="date-filter-label"
			bind:this={dateFilter}
			onchange={search}
		/>
		<button
			class="btn btn-outline-secondary btn-icon"
			type="button"
			title="Clear Date Filter"
			onclick={() => clearFilter('from', 'to')}
			><span class="material-symbols-outlined">close</span></button
		>
	</div>

	<div class="ms-auto my-auto">
		<a
			class="ps-2"
			href="https://github.com/krabicezpapundeklu/sink/releases/{version
				? `tag/${version}`
				: 'latest'}"
			target="_blank">{version ?? 'DEV'}</a
		>
	</div>
</form>

{#if showHelpModal}
	<div
		class="ats-modal modal fade show"
		tabindex="-1"
		role="dialog"
		aria-labelledby="helpModalLabel"
		aria-hidden="true"
		bind:this={modalEl}
		onkeydown={onModalKeydown}
		onclick={(e) => e.target === e.currentTarget && (showHelpModal = false)}
	>
		<div class="modal-dialog modal-lg modal-dialog-scrollable" role="document">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title" id="helpModalLabel">Query Syntax Help</h5>
					<button
						type="button"
						class="btn-close"
						aria-label="Close"
						onclick={() => (showHelpModal = false)}
					></button>
				</div>
				<div class="modal-body">
					<p>
						The search query is parsed by splitting on whitespace (with support for quoted strings
						containing spaces). Each token is then interpreted as one of the following expression
						types:
					</p>

					<h3 id="idn-filter-by-item-id">1. <code>id:N</code> — Filter by Item ID</h3>
					<p>Matches a specific item by its database ID.</p>
					<p><strong>Example:</strong></p>
					<pre><code>id:42</code></pre>

					<h3 id="event-idn-filter-by-event-id">2. <code>event-id:N</code> — Filter by Event ID</h3>
					<p>Matches items associated with a specific WS_EVENT ID.</p>
					<p><strong>Example:</strong></p>
					<pre><code>event-id:123</code></pre>

					<h3 id="regexpattern-regex-match-on-body">
						3. <code>regex:PATTERN</code> — Regex Match on Body
					</h3>
					<p>Matches items whose body content matches the given regular expression pattern.</p>
					<p><strong>Example:</strong></p>
					<pre><code>regex:error|fail</code></pre>

					<h3 id="headervalue-filter-by-header-namevalue">
						4. <code>HEADER:VALUE</code> — Filter by Header Name/Value
					</h3>
					<p>
						Matches items that have an HTTP header with the given name and a value containing the
						specified substring.
					</p>
					<p><strong>Example:</strong></p>
					<pre><code
							>content-type:application/json
user-agent:curl
x-custom:some-value</code
						></pre>

					<h3 id="plain-text-full-text-search-on-body">5. Plain Text — Full-Text Search on Body</h3>
					<p>
						Other token is treated as plain text and searches for its presence anywhere in the item
						body.
					</p>
					<p><strong>Example:</strong></p>
					<pre><code>hello</code></pre>

					<h2 id="quoted-strings">Quoted Strings</h2>
					<p>Wrap tokens in double quotes to include spaces within a single token.</p>
					<p><strong>Example:</strong></p>
					<pre><code
							>"abc def"
content-type:"application/json; charset=utf-8"</code
						></pre>
					<p>
						The first example searches for the exact text <code>abc def</code> in the body. The
						second searches for headers where the value contains
						<code>application/json; charset=utf-8</code>.
					</p>

					<h2 id="escaping-quotes">Escaping Quotes</h2>
					<p>
						To include a literal double quote <code>"</code> inside a quoted string, escape it by
						doubling it (<code>""</code>). Each pair of consecutive quotes <code>""</code> produces
						a single literal <code>"</code> in the token value. A single unescaped <code>"</code> ends
						the quoted string.
					</p>
					<p><strong>Example:</strong></p>
					<pre><code>"say ""hello world""" → say "hello world"</code></pre>

					<h2 id="combined-queries">Combined Queries</h2>
					<p>Multiple expressions are combined with <code>AND</code> logic.</p>
					<p><strong>Example:</strong></p>
					<pre><code>id:42 content-type:application/json "error occurred"</code></pre>
					<p>This matches items where:</p>
					<ul>
						<li><code>id = 42</code></li>
						<li>
							A header named <code>content-type</code> has a value containing
							<code>application/json</code>
						</li>
						<li>The body contains the text <code>error occurred</code></li>
					</ul>
				</div>
				<div class="modal-footer">
					<button
						type="button"
						class="btn btn-primary text-uppercase"
						onclick={() => (showHelpModal = false)}
					>
						Close
					</button>
				</div>
			</div>
		</div>
	</div>
	<div class="modal-backdrop fade show"></div>
{/if}

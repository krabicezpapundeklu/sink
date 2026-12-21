<script lang="ts">
	import { onMount } from 'svelte';

	let { body, language }: { body: string; language: string } = $props();

	let code: HTMLElement;

	// Prism is only needed after the first render, so load it lazily and keep it out of
	// the initial bundle.
	onMount(async () => {
		const { Prism } = await import('../prism');
		Prism.highlightElement(code);
	});
</script>

<pre class="m-0 overflow-hidden p-2"><code class="p-0 language-{language}" bind:this={code}
		>{body}</code
	></pre>

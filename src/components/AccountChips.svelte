<script lang="ts">
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import { accountIcon } from '../lib/view';

  /** `optional` adds a "no account" choice for money that did not move. */
  let { value = $bindable(), optional = false }: { value: string; optional?: boolean } = $props();
</script>

<div class="chips">
  {#if optional}
    <button class="chip" aria-pressed={!value} onclick={() => (value = '')}>{t('none')}</button>
  {/if}
  {#each store.accounts as a (a.id)}
    <button class="chip" aria-pressed={value === a.id} onclick={() => (value = a.id)}>{accountIcon[a.kind]} {a.name}</button>
  {/each}
</div>

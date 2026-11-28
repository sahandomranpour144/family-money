<script lang="ts" module>
  export type Section = 'budgets' | 'goals' | 'debts' | 'assets';
</script>

<script lang="ts">
  import Assets from './plan/Assets.svelte';
  import Budgets from './plan/Budgets.svelte';
  import Debts from './plan/Debts.svelte';
  import Goals from './plan/Goals.svelte';
  import { t } from '../lib/i18n';

  let { section = $bindable() }: { section: Section } = $props();
</script>

<div class="stack">
  <h1>{t('plan')}</h1>
  <div class="chips">
    {#each ['budgets', 'goals', 'debts', 'assets'] as const as s (s)}
      <button class="chip" aria-pressed={section === s} onclick={() => (section = s)}>{t(s)}</button>
    {/each}
  </div>
  {#if section === 'budgets'}
    <Budgets />
  {:else if section === 'goals'}
    <Goals />
  {:else if section === 'debts'}
    <Debts />
  {:else}
    <Assets />
  {/if}
</div>

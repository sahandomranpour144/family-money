<script lang="ts">
  import type { MonthSummary } from '../lib/calc';
  import { monthName } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import { num, short } from '../lib/view';

  let { months }: { months: MonthSummary[] } = $props();

  let picked = $state<string>();
  const selected = $derived(months.find((m) => m.key === picked) ?? months[months.length - 1]);
  const max = $derived(Math.max(1, ...months.flatMap((m) => [m.income, m.expense])));
  const height = (v: number) => (v ? Math.max(3, (v / max) * 100) : 0);
</script>

<div class="legend">
  <span><i class="income"></i>{t('earned')} <b>{short(selected.income)}</b></span>
  <span><i class="expense"></i>{t('spent')} <b>{short(selected.expense)}</b></span>
</div>

<div class="chart" dir="ltr">
  {#each months as m (m.key)}
    <button
      aria-pressed={m.key === selected.key}
      aria-label="{monthName(m.key, store.prefs.lang)}: {t('earned')} {num(m.income)}, {t('spent')} {num(m.expense)}"
      onclick={() => (picked = m.key)}
    >
      <span class="bars">
        <i class="income" style:height="{height(m.income)}%"></i>
        <i class="expense" style:height="{height(m.expense)}%"></i>
      </span>
      <small>{monthName(m.key, store.prefs.lang)}</small>
    </button>
  {/each}
</div>

<style>
  .legend {
    display: flex;
    gap: 16px;
    font-size: 13px;
    color: var(--ink-2);
    margin: 6px 0 10px;
  }
  .legend i {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 3px;
    margin-inline-end: 6px;
  }
  .income {
    background: var(--income);
  }
  .expense {
    background: var(--expense);
  }
  .chart {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
  }
  button {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 4px 0;
    border-radius: 10px;
    min-width: 0;
  }
  button[aria-pressed='true'] {
    background: var(--accent-soft);
  }
  .bars {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 2px;
    height: 110px;
    border-bottom: 1px solid var(--line);
  }
  .bars i {
    width: 12px;
    border-radius: 4px 4px 0 0;
  }
  small {
    font-size: 10px;
    color: var(--muted);
    overflow: hidden;
    white-space: nowrap;
  }
</style>

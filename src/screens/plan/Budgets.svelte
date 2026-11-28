<script lang="ts">
  import MoneyInput from '../../components/MoneyInput.svelte';
  import Progress from '../../components/Progress.svelte';
  import { budgetStatus, INSTALLMENTS } from '../../lib/calc';
  import { monthKey, monthName, today } from '../../lib/dates';
  import { t } from '../../lib/i18n';
  import { store } from '../../lib/store.svelte';
  import { categoryLabel, num } from '../../lib/view';

  const key = monthKey(today());
  const rows = $derived(budgetStatus(store.data.budgets, store.txns, key));
  const choices = $derived([
    ...store.categories.filter((c) => c.type === 'expense' && !c.archived).map((c) => c.id),
    INSTALLMENTS,
  ]);

  let editing = $state('');
  let amount = $state(0);

  function edit(categoryId: string, current = 0) {
    editing = categoryId;
    amount = current;
  }

  async function save(categoryId: string) {
    await store.save('budgets', {
      id: `budget-${categoryId}`,
      categoryId,
      amount,
      updatedAt: 0,
      deleted: !amount,
    });
    editing = '';
  }
</script>

<p class="muted">{t('budgetHint')} · {monthName(key, store.prefs.lang)}</p>

{#each rows as r (r.id)}
  <button class="card stack item" onclick={() => edit(r.categoryId, r.amount)}>
    <span class="row between"><b>{categoryLabel(r.categoryId)}</b><span>{num(r.spent)} / {num(r.amount)}</span></span>
    <Progress ratio={r.ratio} kind="spend" />
    <span class="muted" class:error={r.spent > r.amount}>
      {r.spent > r.amount ? `⚠️ ${t('overBudget')} ${num(r.spent - r.amount)}` : `${t('remaining')} ${num(r.amount - r.spent)}`}
    </span>
  </button>
{/each}

<div class="card stack">
  <h2>{t('setBudget')}</h2>
  <select aria-label={t('category')} value={editing} onchange={(e) => edit(e.currentTarget.value, rows.find((r) => r.categoryId === e.currentTarget.value)?.amount)}>
    <option value="">{t('needCategory')}</option>
    {#each choices as id (id)}<option value={id}>{categoryLabel(id)}</option>{/each}
  </select>
  {#if editing}
    {#key editing}
      <MoneyInput bind:value={amount} label={t('monthlyLimit')} />
    {/key}
    <p class="muted">{t('zeroRemoves')}</p>
    <button class="primary" onclick={() => save(editing)}>{t('save')}</button>
  {/if}
</div>

<style>
  .item {
    text-align: start;
    gap: 6px;
  }
</style>

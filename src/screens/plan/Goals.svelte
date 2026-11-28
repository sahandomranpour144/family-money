<script lang="ts">
  import DeleteButton from '../../components/DeleteButton.svelte';
  import MoneyInput from '../../components/MoneyInput.svelte';
  import Ring from '../../components/Ring.svelte';
  import { goalSaved } from '../../lib/calc';
  import { today } from '../../lib/dates';
  import { t } from '../../lib/i18n';
  import { newId, store } from '../../lib/store.svelte';
  import type { Goal } from '../../lib/types';
  import { num, percent } from '../../lib/view';

  /** Goal id that is open, or 'new'. */
  let open = $state('');
  let name = $state('');
  let target = $state(0);
  let amount = $state(0);
  let error = $state('');

  function show(goal?: Goal) {
    const id = goal?.id ?? 'new';
    open = open === id ? '' : id;
    name = goal?.name ?? '';
    target = goal?.target ?? 0;
    amount = 0;
    error = '';
  }

  async function saveGoal(goal?: Goal) {
    if (!name.trim() || !target) return void (error = t('needNameAmount'));
    await store.save('goals', { id: goal?.id ?? newId(), updatedAt: 0, name: name.trim(), target });
    open = '';
  }

  async function setAside(goal: Goal, sign: 1 | -1) {
    if (!amount) return void (error = t('needAmount'));
    const value = sign > 0 ? amount : -Math.min(amount, goalSaved(goal.id, store.data.goalEntries));
    await store.save('goalEntries', { id: newId(), updatedAt: 0, goalId: goal.id, amount: value, date: today() });
    open = '';
  }
</script>

<p class="muted">{t('goalHint')}</p>

{#each store.goals as goal (goal.id)}
  {@const saved = goalSaved(goal.id, store.data.goalEntries)}
  <div class="card stack">
    <button class="row item" aria-expanded={open === goal.id} onclick={() => show(goal)}>
      <Ring ratio={saved / goal.target} label={percent(Math.floor((saved / goal.target) * 100))} kind="good" />
      <span class="grow">
        <b>🎯 {goal.name}</b><br />
        {num(saved)} / {num(goal.target)}<br />
        <span class="muted">{saved >= goal.target ? `✅ ${t('reached')}` : `${t('remaining')} ${num(goal.target - saved)}`}</span>
      </span>
    </button>
    {#if open === goal.id}
      <MoneyInput bind:value={amount} label={t('amount')} />
      <div class="row">
        <button class="primary" onclick={() => setAside(goal, 1)}>{t('setAside')}</button>
        <button class="chip" onclick={() => setAside(goal, -1)}>{t('takeBack')}</button>
      </div>
      <h2>{t('edit')}</h2>
      <input aria-label={t('name')} bind:value={name} maxlength="40" />
      <MoneyInput bind:value={target} label={t('target')} />
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <div class="row between">
        <button class="link" onclick={() => saveGoal(goal)}>{t('save')}</button>
        <DeleteButton onconfirm={() => store.save('goals', { ...goal, deleted: true })} />
      </div>
    {/if}
  </div>
{/each}

{#if open === 'new'}
  <div class="card stack">
    <input placeholder={t('goalName')} aria-label={t('goalName')} bind:value={name} maxlength="40" />
    <MoneyInput bind:value={target} label={t('target')} />
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="primary" onclick={() => saveGoal()}>{t('save')}</button>
    <button class="link" onclick={() => (open = '')}>{t('cancel')}</button>
  </div>
{:else}
  <button class="primary" onclick={() => show()}>＋ {t('newGoal')}</button>
{/if}

<style>
  .item {
    text-align: start;
    gap: 14px;
  }
</style>

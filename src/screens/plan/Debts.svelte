<script lang="ts">
  import AccountChips from '../../components/AccountChips.svelte';
  import DatePick from '../../components/DatePick.svelte';
  import DeleteButton from '../../components/DeleteButton.svelte';
  import MoneyInput from '../../components/MoneyInput.svelte';
  import Progress from '../../components/Progress.svelte';
  import { debtPaid, debtRemaining, nextDue } from '../../lib/calc';
  import { formatDay, today } from '../../lib/dates';
  import { t } from '../../lib/i18n';
  import { newId, store } from '../../lib/store.svelte';
  import type { Debt, Txn } from '../../lib/types';
  import { num } from '../../lib/view';

  let open = $state('');
  let name = $state('');
  let direction = $state<Debt['direction']>('owe');
  let total = $state(0);
  let installment = $state(0);
  let dated = $state(true);
  let firstDue = $state(today());
  /** Account the money moved through (new record) or is paid from. */
  let accountId = $state('');
  let moved = $state(0);
  let pay = $state(0);
  let error = $state('');
  let busy = $state(false);

  function show(debt?: Debt) {
    const id = debt?.id ?? 'new';
    open = open === id ? '' : id;
    name = debt?.name ?? '';
    direction = debt?.direction ?? 'owe';
    total = debt?.total ?? 0;
    installment = debt?.installment ?? 0;
    dated = debt ? !!debt.firstDue : true;
    firstDue = debt?.firstDue || today();
    accountId = debt ? (store.accounts.find((a) => a.id === store.prefs.lastAccountId)?.id ?? store.accounts[0]?.id ?? '') : '';
    moved = 0;
    pay = debt ? (nextDue(debt, store.txns)?.amount ?? debt.installment) : 0;
    error = '';
  }

  const entry = (debt: Debt, account: string, amount: number, opening: boolean): Txn => ({
    id: newId(),
    updatedAt: 0,
    createdAt: Date.now(),
    type: 'debt',
    amount,
    accountId: account,
    debtId: debt.id,
    opening,
    memberId: store.prefs.myMemberId,
    date: today(),
  });

  async function saveDebt(debt?: Debt) {
    if (!name.trim() || !total) return void (error = t('needNameAmount'));
    if (busy) return;
    busy = true;
    const record: Debt = {
      id: debt?.id ?? newId(),
      updatedAt: 0,
      startDate: debt?.startDate ?? today(),
      name: name.trim(),
      direction,
      total,
      installment,
      firstDue: dated ? firstDue : '',
    };
    await store.save('debts', record);
    // Borrowed money comes in, lent money goes out; neither is income or spending.
    if (!debt && accountId) {
      await store.saveTxn(entry(record, accountId, (direction === 'owe' ? 1 : -1) * (moved || total), true));
    }
    busy = false;
    open = '';
  }

  async function payment(debt: Debt) {
    if (!pay || !accountId) return void (error = t('needAmount'));
    if (busy) return;
    busy = true;
    const amount = Math.min(pay, debtRemaining(debt, store.txns));
    await store.saveTxn(entry(debt, accountId, (debt.direction === 'owe' ? -1 : 1) * amount, false));
    busy = false;
    open = '';
  }
</script>

{#snippet fields()}
  <div class="chips">
    <button class="chip" aria-pressed={direction === 'owe'} onclick={() => (direction = 'owe')}>{t('iOwe')}</button>
    <button class="chip" aria-pressed={direction === 'owed'} onclick={() => (direction = 'owed')}>{t('owedToMe')}</button>
  </div>
  <input placeholder={t('debtName')} aria-label={t('debtName')} bind:value={name} maxlength="40" />
  <MoneyInput bind:value={total} label={t('totalLeft')} />
  <MoneyInput bind:value={installment} label={t('installment')} />
  <p class="muted">{t('installmentHint')}</p>
  <div class="chips">
    <button class="chip" aria-pressed={dated} onclick={() => (dated = true)}>{t('hasDue')}</button>
    <button class="chip" aria-pressed={!dated} onclick={() => (dated = false)}>{t('noDue')}</button>
  </div>
  {#if dated}
    <h2>{installment ? t('nextFirstDue') : t('dueDate')}</h2>
    <DatePick bind:value={firstDue} />
  {/if}
{/snippet}

{#each store.debts as debt (debt.id)}
  {@const remaining = debtRemaining(debt, store.txns)}
  {@const due = nextDue(debt, store.txns)}
  <div class="card stack">
    <button class="stack item" aria-expanded={open === debt.id} onclick={() => show(debt)}>
      <span class="row between">
        <b>{debt.direction === 'owe' ? '🔻' : '🔹'} {debt.name}</b>
        <b>{num(remaining)}</b>
      </span>
      <Progress ratio={debtPaid(debt, store.txns) / debt.total} />
      <span class="muted">
        {debt.direction === 'owe' ? t('iOwe') : t('owedToMe')} ·
        {#if !remaining}✅ {t('settled')}
        {:else if due}<span class:error={due.date < today()}>
            {due.date < today() ? `⚠️ ${t('overdue')}` : t('nextDue')}: {formatDay(due.date, store.prefs.lang)} · {num(due.amount)}
          </span>
        {:else}{t('noDue')}{/if}
      </span>
    </button>
    {#if open === debt.id}
      {#if remaining}
        <h2>{debt.direction === 'owe' ? t('payNow') : t('receivedNow')}</h2>
        <MoneyInput bind:value={pay} label={t('amount')} />
        <AccountChips bind:value={accountId} />
        <button class="primary" onclick={() => payment(debt)}>{debt.direction === 'owe' ? t('recordPayment') : t('recordReceipt')}</button>
      {/if}
      <h2>{t('edit')}</h2>
      {@render fields()}
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <div class="row between">
        <button class="link" onclick={() => saveDebt(debt)}>{t('save')}</button>
        <DeleteButton onconfirm={() => store.save('debts', { ...debt, deleted: true })} />
      </div>
    {/if}
  </div>
{/each}

{#if open === 'new'}
  <div class="card stack">
    {@render fields()}
    <h2>{t('movedNow')}</h2>
    <AccountChips bind:value={accountId} optional />
    {#if accountId}<MoneyInput bind:value={moved} label={t('movedAmount')} />{/if}
    <p class="muted">{t('movedHint')}</p>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="primary" onclick={() => saveDebt()}>{t('save')}</button>
    <button class="link" onclick={() => (open = '')}>{t('cancel')}</button>
  </div>
{:else}
  <button class="primary" onclick={() => show()}>＋ {t('newDebt')}</button>
{/if}

<style>
  .item {
    text-align: start;
    gap: 6px;
  }
</style>

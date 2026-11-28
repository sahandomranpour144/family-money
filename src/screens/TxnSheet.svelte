<script lang="ts">
  import { untrack } from 'svelte';
  import { addDays, fromJalali, jalali, monthLength, MONTHS, today, formatDay, formatYear } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { newId, store } from '../lib/store.svelte';
  import type { Txn, TxnType } from '../lib/types';
  import { accountIcon, categoryName, memberName, num, short } from '../lib/view';

  let { txn, onclose }: { txn?: Txn; onclose: () => void } = $props();

  const original = untrack(() => txn);
  // Corrections, loan and asset movements keep their type and direction; only the details are edited.
  const isSigned = !!original && ['adjust', 'debt', 'asset'].includes(original.type);
  const known = (id?: string) => store.accounts.some((a) => a.id === id);
  const firstAccount = known(store.prefs.lastAccountId) ? store.prefs.lastAccountId : (store.accounts[0]?.id ?? '');

  let type = $state<TxnType>(original?.type ?? 'expense');
  let digits = $state(original ? String(Math.abs(original.amount)) : '');
  let categoryId = $state(original?.categoryId ?? '');
  let accountId = $state(original?.accountId ?? firstAccount);
  let toAccountId = $state(original?.toAccountId ?? '');
  let memberId = $state(original?.memberId ?? store.prefs.myMemberId);
  let date = $state(original?.date ?? today());
  let note = $state(original?.note ?? '');
  let picking = $state(false);
  let error = $state('');
  let armed = $state(false);
  let busy = $state(false);

  const amount = $derived(Number(digits || 0));
  const categories = $derived(
    store.categories.filter((c) => c.type === type && (!c.archived || c.id === original?.categoryId)),
  );
  const j = $derived(jalali(date));
  const thisYear = jalali(today()).jy;
  const years = $derived([...new Set([thisYear, thisYear - 1, thisYear - 2, j.jy])].sort((a, b) => b - a));

  function press(key: string) {
    error = '';
    if (key === '⌫') digits = digits.slice(0, -1);
    else {
      const next = (digits + key).replace(/^0+/, '');
      if (next.length <= 13) digits = next;
    }
  }

  function setDate(part: 'jy' | 'jm' | 'jd', value: number) {
    const next = { ...j, [part]: value };
    next.jd = Math.min(next.jd, monthLength(next.jy, next.jm));
    date = fromJalali(next);
  }

  async function save() {
    if (busy) return;
    if (!amount) return void (error = t('needAmount'));
    if ((type === 'expense' || type === 'income') && !categories.some((c) => c.id === categoryId))
      return void (error = t('needCategory'));
    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) return void (error = t('needOther'));

    busy = true;
    try {
      await store.saveTxn({
        ...original,
        id: original?.id ?? newId(),
        createdAt: original?.createdAt ?? Date.now(),
        updatedAt: 0,
        type,
        amount: isSigned && original!.amount < 0 ? -amount : amount,
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : undefined,
        categoryId: type === 'expense' || type === 'income' ? categoryId : undefined,
        memberId,
        date,
        note: note.trim() || undefined,
      });
      await store.setPrefs({ lastAccountId: accountId });
      onclose();
    } catch {
      error = t('saveFailed');
      busy = false;
    }
  }

  async function remove() {
    if (!armed) return void (armed = true);
    try {
      await store.removeTxn(original!);
      onclose();
    } catch {
      error = t('saveFailed');
    }
  }
</script>

<div class="sheet" role="dialog" aria-modal="true" aria-label={t('add')}>
  <header class="row between">
    <button class="link" onclick={onclose}>{t('cancel')}</button>
    {#if isSigned}
      <b>{t(original!.type)}</b>
    {:else}
      <div class="chips">
        {#each ['expense', 'income', 'transfer'] as const as x (x)}
          <button class="chip" aria-pressed={type === x} onclick={() => ((type = x), (error = ''))}>{t(x)}</button>
        {/each}
      </div>
    {/if}
    {#if original}
      <button class="link danger" onclick={remove}>{armed ? t('confirmDelete') : t('delete')}</button>
    {:else}
      <span></span>
    {/if}
  </header>

  <div class="body">
    <div class="amount" aria-live="polite">
      <strong class:empty={!amount}>{num(amount)}</strong>
      <span class="muted">{t('toman')}{amount >= 1000 ? ` · ${short(amount)}` : ''}</span>
    </div>

    {#if type === 'expense' || type === 'income'}
      <div class="grid" role="group" aria-label={t('category')}>
        {#each categories as c (c.id)}
          <button aria-pressed={categoryId === c.id} onclick={() => ((categoryId = c.id), (error = ''))}>
            <span>{c.icon}</span><small>{categoryName(c)}</small>
          </button>
        {/each}
      </div>
    {/if}

    <h2>{type === 'transfer' ? t('from') : t('account')}</h2>
    <div class="chips">
      {#each store.accounts as a (a.id)}
        <button class="chip" aria-pressed={accountId === a.id} onclick={() => (accountId = a.id)}>
          {accountIcon[a.kind]} {a.name}
        </button>
      {/each}
    </div>
    {#if type === 'transfer'}
      <h2>{t('to')}</h2>
      <div class="chips">
        {#each store.accounts.filter((a) => a.id !== accountId) as a (a.id)}
          <button class="chip" aria-pressed={toAccountId === a.id} onclick={() => ((toAccountId = a.id), (error = ''))}>
            {accountIcon[a.kind]} {a.name}
          </button>
        {/each}
      </div>
    {/if}

    <div class="chips">
      {#each store.members as m (m.id)}
        <button class="chip" aria-pressed={memberId === m.id} onclick={() => (memberId = m.id)}>👤 {memberName(m)}</button>
      {/each}
    </div>
    <div class="chips">
      <button class="chip" aria-pressed={date === today()} onclick={() => ((date = today()), (picking = false))}>{t('today')}</button>
      <button class="chip" aria-pressed={date === addDays(today(), -1)} onclick={() => ((date = addDays(today(), -1)), (picking = false))}>
        {t('yesterday')}
      </button>
      <button class="chip" aria-pressed={date !== today() && date !== addDays(today(), -1)} onclick={() => (picking = !picking)}>
        📅 {date === today() || date === addDays(today(), -1) ? t('otherDay') : formatDay(date, store.prefs.lang)}
      </button>
    </div>
    {#if picking}
      <div class="row">
        <select aria-label="day" value={j.jd} onchange={(e) => setDate('jd', +e.currentTarget.value)}>
          {#each { length: monthLength(j.jy, j.jm) } as _, i}<option value={i + 1}>{num(i + 1)}</option>{/each}
        </select>
        <select aria-label="month" value={j.jm} onchange={(e) => setDate('jm', +e.currentTarget.value)}>
          {#each MONTHS[store.prefs.lang] as name, i}<option value={i + 1}>{name}</option>{/each}
        </select>
        <select aria-label="year" value={j.jy} onchange={(e) => setDate('jy', +e.currentTarget.value)}>
          {#each years as y}<option value={y}>{formatYear(y, store.prefs.lang)}</option>{/each}
        </select>
      </div>
    {/if}
    <input placeholder={t('note')} aria-label={t('note')} bind:value={note} maxlength="200" />
  </div>

  <footer>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <div class="keys" dir="ltr">
      {#each ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'] as key (key)}
        <button aria-label={key === '⌫' ? 'backspace' : key} onclick={() => press(key)}>
          {key === '⌫' ? key : store.prefs.lang === 'fa' ? key.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]) : key}
        </button>
      {/each}
    </div>
    <button class="primary" disabled={busy} onclick={save}>{t('save')}</button>
  </footer>
</div>

<style>
  .sheet {
    position: fixed;
    inset: 0;
    z-index: 10;
    background: var(--page);
    display: flex;
    flex-direction: column;
    max-width: 520px;
    margin: 0 auto;
    padding-top: env(safe-area-inset-top);
  }
  header {
    padding: 8px 10px;
  }
  .danger {
    color: var(--bad);
  }
  .body {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 14px 12px;
  }
  .body > * {
    flex-shrink: 0;
  }
  .amount {
    text-align: center;
    display: flex;
    flex-direction: column;
  }
  .amount strong {
    font-size: 32px;
    line-height: 1.25;
  }
  .empty {
    color: var(--muted);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
  }
  .grid button {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 3px 2px;
    border-radius: 14px;
    background: var(--card);
    border: 1px solid var(--ring);
  }
  .grid button[aria-pressed='true'] {
    border: 2px solid var(--accent);
    background: var(--accent-soft);
  }
  .grid span {
    font-size: 22px;
  }
  .grid small {
    font-size: 11px;
    line-height: 1.3;
    text-align: center;
  }
  footer {
    padding: 8px 14px calc(env(safe-area-inset-bottom) + 10px);
    background: var(--card);
    border-top: 1px solid var(--ring);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .keys {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }
  .keys button {
    background: var(--page);
    border-radius: 10px;
    height: 38px;
    font-size: 20px;
    font-weight: 600;
    user-select: none;
  }
  .keys button:active {
    background: var(--accent-soft);
  }
</style>

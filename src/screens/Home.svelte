<script lang="ts">
  import MonthBars from '../components/MonthBars.svelte';
  import Ring from '../components/Ring.svelte';
  import Sparkline from '../components/Sparkline.svelte';
  import SyncStatus from '../components/SyncStatus.svelte';
  import TxnRow from '../components/TxnRow.svelte';
  import { balance, budgetStatus, byCategory, monthSeries, netWorth, newestFirst, upcoming } from '../lib/calc';
  import { formatDay, formatYear, jalali, monthEnd, monthKey, monthName, today } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import type { Txn } from '../lib/types';
  import { accountIcon, categoryLabel, num, percent, short } from '../lib/view';
  import type { Section } from './Plan.svelte';

  let {
    onedit,
    onhistory,
    onsettings,
    onplan,
  }: { onedit: (t: Txn) => void; onhistory: () => void; onsettings: () => void; onplan: (s: Section) => void } = $props();

  const key = monthKey(today());
  const series = $derived(monthSeries(store.txns, key, 6));
  const month = $derived(series[series.length - 1]);
  const left = $derived(month.income - month.expense);
  const overspent = $derived(month.income > 0 && left < 0);
  const ratio = $derived(month.income ? month.expense / month.income : 0);
  const worth = $derived(netWorth(store.data));
  const extras = $derived(worth.assets || worth.owed || worth.owe);
  const trend = $derived(
    series.map((m) => ({
      label: monthName(m.key, store.prefs.lang),
      value: netWorth(store.data, m.key === key ? undefined : monthEnd(m.key)).total,
    })),
  );
  const budgets = $derived(budgetStatus(store.data.budgets, store.txns, key).slice(0, 4));
  const dues = $derived(upcoming(store.data.debts, store.txns, today(), 14));

  const spending = $derived.by(() => {
    const all = byCategory(store.txns, key);
    const rows = all.slice(0, 5).map((r) => ({ id: r.categoryId, label: categoryLabel(r.categoryId), amount: r.amount }));
    const rest = all.slice(5).reduce((s, r) => s + r.amount, 0);
    if (rest) rows.push({ id: 'rest', label: `⋯ ${t('otherCats')}`, amount: rest });
    return rows;
  });
  const biggest = $derived(Math.max(1, ...spending.map((r) => r.amount)));

  const recent = $derived([...store.txns].sort(newestFirst).slice(0, 5));
</script>

<div class="stack">
  <div class="row between">
    <p class="muted">{formatDay(today(), store.prefs.lang)} {formatYear(jalali(today()).jy, store.prefs.lang)}</p>
    <span class="row">
      <SyncStatus />
      <button class="gear" aria-label={t('settings')} onclick={onsettings}>⚙️</button>
    </span>
  </div>

  <section class="card">
    <h2>{extras ? t('netWorth') : t('totalMoney')}</h2>
    <p class="hero"><bdi dir="ltr">{num(worth.total)}</bdi> <small>{t('toman')}</small></p>
    {#if extras}
      <div class="parts">
        <span>🏦 {t('accounts')} <b><bdi dir="ltr">{short(worth.accounts)}</bdi></b></span>
        {#if worth.assets}<span>🪙 {t('assets')} <b>{short(worth.assets)}</b></span>{/if}
        {#if worth.owed}<span>🔹 {t('owedToMe')} <b>{short(worth.owed)}</b></span>{/if}
        {#if worth.owe}<span>🔻 {t('iOwe')} <b>{short(worth.owe)}</b></span>{/if}
      </div>
    {/if}
    <Sparkline points={trend} />
  </section>

  {#if dues.length}
    <section class="card">
      <h2>{t('dueSoon')}</h2>
      {#each dues as d (d.debt.id)}
        <button class="row between line" onclick={() => onplan('debts')}>
          <span>
            <b>{d.debt.direction === 'owe' ? '🔻' : '🔹'} {d.debt.name}</b><br />
            <span class="muted" class:bad={d.overdue}>
              {d.overdue ? `⚠️ ${t('overdue')} · ` : ''}{formatDay(d.date, store.prefs.lang)}
            </span>
          </span>
          <b>{num(d.amount)}</b>
        </button>
      {/each}
    </section>
  {/if}

  <section class="card">
    <h2>{t('thisMonth')} · {monthName(key, store.prefs.lang)}</h2>
    <div class="row between month">
      <dl>
        <div><dt><i style:background="var(--income)"></i>{t('earned')}</dt><dd>{num(month.income)}</dd></div>
        <div><dt><i style:background="var(--expense)"></i>{t('spent')}</dt><dd>{num(month.expense)}</dd></div>
        <div class="sum">
          <!-- Before any income arrives, spending is not yet a warning. -->
          <dt>{overspent ? `⚠️ ${t('over')}` : t('left')}</dt>
          <dd class:bad={overspent}><bdi dir="ltr">{left < 0 && !overspent ? '−' : ''}{num(Math.abs(left))}</bdi></dd>
        </div>
      </dl>
      <div class="gauge">
        <Ring {ratio} label={month.income ? percent(Math.round(ratio * 100)) : '–'} />
        <span class="muted">{month.income ? t('ofIncome') : t('noIncome')}</span>
      </div>
    </div>
  </section>

  {#if budgets.length}
    <section class="card">
      <h2>{t('budgets')}</h2>
      <button class="rings" onclick={() => onplan('budgets')}>
        {#each budgets as b (b.id)}
          <span class="gauge">
            <Ring ratio={b.ratio} size={68} label={percent(Math.round(b.ratio * 100))} />
            <small>{b.spent > b.amount ? '⚠️ ' : ''}{categoryLabel(b.categoryId)}</small>
          </span>
        {/each}
      </button>
    </section>
  {/if}

  <section>
    <h2>{t('accounts')}</h2>
    <div class="accounts">
      {#each store.accounts as a (a.id)}
        <div class="card account">
          <span>{accountIcon[a.kind]} {a.name}</span>
          <b><bdi dir="ltr">{short(balance(a, store.txns))}</bdi></b>
        </div>
      {/each}
    </div>
  </section>

  {#if spending.length}
    <section class="card">
      <h2>{t('whereItWent')}</h2>
      {#each spending as r (r.id)}
        <div class="spend">
          <div class="row between"><span>{r.label}</span><b>{short(r.amount)}</b></div>
          <div><i style:width="{(r.amount / biggest) * 100}%"></i></div>
        </div>
      {/each}
    </section>
  {/if}

  <section class="card">
    <h2>{t('last6')}</h2>
    <MonthBars months={series} />
  </section>

  <section class="card">
    <div class="row between">
      <h2>{t('recent')}</h2>
      {#if recent.length}<button class="link" onclick={onhistory}>{t('seeAll')}</button>{/if}
    </div>
    {#each recent as x (x.id)}
      <TxnRow txn={x} {onedit} />
    {:else}
      <p class="muted">{t('nothingYet')}</p>
    {/each}
  </section>
</div>

<style>
  .gear {
    font-size: 20px;
    padding: 4px;
  }
  .hero {
    font-size: 34px;
    font-weight: 800;
    line-height: 1.3;
  }
  .hero small {
    font-size: 14px;
    font-weight: 500;
    color: var(--muted);
  }
  .parts {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    font-size: 12px;
    color: var(--ink-2);
  }
  .line {
    width: 100%;
    text-align: start;
    padding: 6px 0;
  }
  .month {
    margin-top: 8px;
    gap: 16px;
  }
  dl {
    flex: 1;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    padding: 3px 0;
  }
  dt {
    color: var(--ink-2);
  }
  dt i {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 3px;
    margin-inline-end: 6px;
  }
  dd {
    font-weight: 700;
  }
  .sum {
    border-top: 1px solid var(--line);
    margin-top: 4px;
    padding-top: 6px;
  }
  .bad {
    color: var(--bad);
  }
  .gauge {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    max-width: 104px;
    line-height: 1.3;
  }
  .rings {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
    width: 100%;
    margin-top: 8px;
  }
  .rings small {
    font-size: 11px;
  }
  .accounts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 6px;
  }
  .account {
    display: flex;
    flex-direction: column;
    padding: 12px;
    min-width: 0;
  }
  .account span {
    font-size: 13px;
    color: var(--ink-2);
  }
  .account b {
    font-size: 19px;
  }
  .spend {
    margin-top: 10px;
  }
  .spend i {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--expense);
  }
</style>

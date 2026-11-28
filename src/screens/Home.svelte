<script lang="ts">
  import SyncStatus from '../components/SyncStatus.svelte';
  import MonthBars from '../components/MonthBars.svelte';
  import Ring from '../components/Ring.svelte';
  import Sparkline from '../components/Sparkline.svelte';
  import TxnRow from '../components/TxnRow.svelte';
  import { balance, byCategory, monthSeries, newestFirst, totalBalance } from '../lib/calc';
  import { formatDay, formatYear, jalali, monthEnd, monthKey, monthName, today } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { formatNumber } from '../lib/money';
  import { store } from '../lib/store.svelte';
  import type { Txn } from '../lib/types';
  import { accountIcon, categoryName, num, short } from '../lib/view';

  let { onedit, onhistory }: { onedit: (t: Txn) => void; onhistory: () => void } = $props();

  const key = monthKey(today());
  const series = $derived(monthSeries(store.txns, key, 6));
  const month = $derived(series[series.length - 1]);
  const left = $derived(month.income - month.expense);
  const overspent = $derived(month.income > 0 && left < 0);
  const ratio = $derived(month.income ? month.expense / month.income : 0);
  const total = $derived(totalBalance(store.data.accounts.filter((a) => !a.archived), store.txns));
  const trend = $derived(
    series.map((m) => ({
      label: monthName(m.key, store.prefs.lang),
      value: totalBalance(store.accounts, store.txns, m.key === key ? undefined : monthEnd(m.key)),
    })),
  );

  const spending = $derived.by(() => {
    const all = byCategory(store.txns, key);
    const rows = all.slice(0, 5).map((r) => {
      const c = store.categories.find((x) => x.id === r.categoryId);
      return { id: r.categoryId, label: c ? `${c.icon} ${categoryName(c)}` : t('otherCats'), amount: r.amount };
    });
    const rest = all.slice(5).reduce((s, r) => s + r.amount, 0);
    if (rest) rows.push({ id: 'rest', label: `⋯ ${t('otherCats')}`, amount: rest });
    return rows;
  });
  const biggest = $derived(Math.max(1, ...spending.map((r) => r.amount)));
  const percent = (v: number) => formatNumber(v, store.prefs.lang) + (store.prefs.lang === 'fa' ? '٪' : '%');

  const recent = $derived([...store.txns].sort(newestFirst).slice(0, 5));
</script>

<div class="stack">
  <div class="row between">
    <p class="muted">{formatDay(today(), store.prefs.lang)} {formatYear(jalali(today()).jy, store.prefs.lang)}</p>
    <SyncStatus />
  </div>

  <section class="card">
    <h2>{t('totalMoney')}</h2>
    <p class="hero"><bdi dir="ltr">{num(total)}</bdi> <small>{t('toman')}</small></p>
    <Sparkline points={trend} />
  </section>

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
          <div class="track"><i style:width="{(r.amount / biggest) * 100}%"></i></div>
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
  .track i {
    display: block;
    height: 8px;
    border-radius: 4px;
    background: var(--expense);
  }
</style>

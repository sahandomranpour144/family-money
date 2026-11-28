<script lang="ts">
  import TxnRow from '../components/TxnRow.svelte';
  import { isRepayment, newestFirst } from '../lib/calc';
  import { formatDay } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import type { Txn, TxnType } from '../lib/types';
  import { categoryName, num } from '../lib/view';

  let { onedit }: { onedit: (t: Txn) => void } = $props();

  let query = $state('');
  let type = $state<TxnType | 'all'>('all');
  let accountId = $state('');
  let limit = $state(60);

  const matches = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return store.txns
      .filter((x) => {
        if (type !== 'all' && x.type !== type) return false;
        if (accountId && x.accountId !== accountId && x.toAccountId !== accountId) return false;
        if (!q) return true;
        const c = store.categories.find((c) => c.id === x.categoryId);
        return [x.note, c && categoryName(c), String(x.amount), num(x.amount)].some((s) => s?.toLowerCase().includes(q));
      })
      .sort(newestFirst);
  });

  const days = $derived.by(() => {
    const groups: { date: string; items: Txn[]; spent: number }[] = [];
    for (const x of matches.slice(0, limit)) {
      let group = groups[groups.length - 1];
      if (group?.date !== x.date) {
        const spent = matches.filter((m) => m.date === x.date && (m.type === 'expense' || isRepayment(m)))
          .reduce((s, m) => s + Math.abs(m.amount), 0);
        groups.push((group = { date: x.date, items: [], spent }));
      }
      group.items.push(x);
    }
    return groups;
  });
</script>

<div class="stack">
  <h1>{t('history')}</h1>
  <input type="search" placeholder={t('search')} aria-label={t('search')} bind:value={query} />
  <div class="chips">
    {#each ['all', 'expense', 'income', 'transfer'] as const as x (x)}
      <button class="chip" aria-pressed={type === x} onclick={() => (type = x)}>{t(x)}</button>
    {/each}
  </div>
  <div class="chips">
    <button class="chip" aria-pressed={!accountId} onclick={() => (accountId = '')}>{t('accounts')}: {t('all')}</button>
    {#each store.accounts as a (a.id)}
      <button class="chip" aria-pressed={accountId === a.id} onclick={() => (accountId = a.id)}>{a.name}</button>
    {/each}
  </div>

  {#each days as day (day.date)}
    <section>
      <div class="row between">
        <h2>{formatDay(day.date, store.prefs.lang)}</h2>
        {#if day.spent}<span class="muted">{t('spent')} {num(day.spent)}</span>{/if}
      </div>
      <div class="card">
        {#each day.items as x (x.id)}
          <TxnRow txn={x} {onedit} />
        {/each}
      </div>
    </section>
  {:else}
    <p class="muted">{store.txns.length ? t('noResults') : t('nothingYet')}</p>
  {/each}

  {#if matches.length > limit}
    <button class="link" onclick={() => (limit += 60)}>＋ {num(matches.length - limit)}</button>
  {/if}
</div>

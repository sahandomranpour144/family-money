<script lang="ts">
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import type { Txn } from '../lib/types';
  import { categoryName, memberName, num } from '../lib/view';

  let { txn, onedit }: { txn: Txn; onedit: (t: Txn) => void } = $props();

  const category = $derived(store.categories.find((c) => c.id === txn.categoryId));
  const accountName = (id?: string) => store.data.accounts.find((a) => a.id === id)?.name ?? '';
  const member = $derived(store.members.find((m) => m.id === txn.memberId));
  const linked = $derived(
    store.data.debts.find((d) => d.id === txn.debtId) ?? store.data.assets.find((a) => a.id === txn.assetId),
  );
  const title = $derived(category ? categoryName(category) : (linked?.name ?? t(txn.type)));
  const icon = $derived(category?.icon ?? { transfer: '🔁', debt: '🏦', asset: '🪙' }[txn.type as string] ?? '⚖️');
  const where = $derived(
    txn.type === 'transfer'
      ? `${accountName(txn.accountId)} ${store.prefs.lang === 'fa' ? '←' : '→'} ${accountName(txn.toAccountId)}`
      : accountName(txn.accountId),
  );
  const sign = $derived(
    txn.type === 'expense' ? '−' : txn.type === 'income' ? '+' : txn.type === 'transfer' ? '' : txn.amount < 0 ? '−' : '+',
  );
</script>

<button class="row" onclick={() => onedit(txn)}>
  <span class="icon">{icon}</span>
  <span class="grow text">
    <b>{title}</b>
    <small>{[where, member && memberName(member), txn.note].filter(Boolean).join(' · ')}</small>
  </span>
  <b class:gain={txn.type === 'income'}><bdi dir="ltr">{sign}{num(Math.abs(txn.amount))}</bdi></b>
</button>

<style>
  button {
    width: 100%;
    text-align: start;
    padding: 8px 0;
    gap: 12px;
  }
  .icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: var(--page);
    display: grid;
    place-items: center;
    font-size: 19px;
  }
  .text {
    display: flex;
    flex-direction: column;
  }
  b {
    font-weight: 600;
  }
  small {
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .gain {
    color: var(--good);
  }
</style>

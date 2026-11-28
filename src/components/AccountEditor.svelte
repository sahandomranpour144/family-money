<script lang="ts">
  import { untrack } from 'svelte';
  import MoneyInput from './MoneyInput.svelte';
  import { balance } from '../lib/calc';
  import { today } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { newId, store } from '../lib/store.svelte';
  import type { Account, AccountKind } from '../lib/types';
  import { accountIcon } from '../lib/view';

  let { account, onclose }: { account?: Account; onclose: () => void } = $props();

  const original = untrack(() => account);
  const current = original ? balance(original, store.txns) : 0;

  let name = $state(original?.name ?? '');
  let kind = $state<AccountKind>(original?.kind ?? 'bank');
  let real = $state(Math.max(0, current));
  let touched = $state(false);
  let error = $state('');

  async function save() {
    if (!name.trim()) return;
    try {
      const record: Account = original
        ? { ...original, name: name.trim(), kind }
        : { id: newId(), updatedAt: 0, name: name.trim(), kind, openingBalance: real, order: store.data.accounts.length };
      await store.saveAccount(record);
      if (original && touched && real !== current) {
        await store.saveTxn({
          id: newId(),
          updatedAt: 0,
          createdAt: Date.now(),
          type: 'adjust',
          amount: real - current,
          accountId: original.id,
          memberId: store.prefs.myMemberId,
          date: today(),
        });
      }
      onclose();
    } catch {
      error = t('saveFailed');
    }
  }
</script>

<div class="stack editor">
  <input placeholder={t('accountName')} aria-label={t('accountName')} bind:value={name} maxlength="30" />
  <div class="chips">
    {#each ['bank', 'cash', 'wallet'] as const as k (k)}
      <button class="chip" aria-pressed={kind === k} onclick={() => (kind = k)}>{accountIcon[k]} {t(k)}</button>
    {/each}
  </div>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div oninput={() => (touched = true)}>
    <MoneyInput bind:value={real} label={original ? t('setBalance') : t('balanceNow')} />
  </div>
  {#if original}<p class="muted">{t('setBalanceHint')}</p>{/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="primary" onclick={save}>{t('save')}</button>
  <div class="row between">
    <button class="link" onclick={onclose}>{t('cancel')}</button>
    {#if original}
      <button class="link" onclick={() => store.saveAccount({ ...original, archived: true }).then(onclose)}>{t('hide')}</button>
    {/if}
  </div>
</div>

<style>
  .editor {
    background: var(--page);
    border-radius: 14px;
    padding: 12px;
  }
</style>

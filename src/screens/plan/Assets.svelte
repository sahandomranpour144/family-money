<script lang="ts">
  import AccountChips from '../../components/AccountChips.svelte';
  import DeleteButton from '../../components/DeleteButton.svelte';
  import MoneyInput from '../../components/MoneyInput.svelte';
  import { latestValue, worth } from '../../lib/calc';
  import { formatDay, today } from '../../lib/dates';
  import { t } from '../../lib/i18n';
  import { formatNumber, parseDecimal } from '../../lib/money';
  import { newId, store } from '../../lib/store.svelte';
  import type { Asset, AssetKind } from '../../lib/types';
  import { assetIcon, num } from '../../lib/view';

  const KINDS: AssetKind[] = ['gold', 'currency', 'property', 'car', 'other'];

  let open = $state('');
  let name = $state('');
  let kind = $state<AssetKind>('gold');
  let quantityText = $state('1');
  let price = $state(0);
  let accountId = $state('');
  let moved = $state(0);
  let error = $state('');
  let busy = $state(false);

  const quantity = $derived(parseDecimal(quantityText));
  const total = $derived(store.assets.reduce((s, a) => s + worth(latestValue(a.id, store.data.assetValues)), 0));

  function show(asset?: Asset) {
    const id = asset?.id ?? 'new';
    open = open === id ? '' : id;
    const value = asset && latestValue(asset.id, store.data.assetValues);
    name = asset?.name ?? '';
    kind = asset?.kind ?? 'gold';
    quantityText = String(value?.quantity ?? 1);
    price = value?.price ?? 0;
    accountId = '';
    moved = 0;
    error = '';
  }

  async function save(asset?: Asset) {
    if (!name.trim() || (!asset && !price)) return void (error = t('needNameAmount'));
    if (busy) return;
    busy = true;
    const record: Asset = { id: asset?.id ?? newId(), updatedAt: 0, name: name.trim(), kind };
    const before = asset ? (latestValue(asset.id, store.data.assetValues)?.quantity ?? 0) : 0;
    await store.save('assets', record);
    await store.save('assetValues', { id: newId(), updatedAt: 0, assetId: record.id, date: today(), quantity, price });
    // More of it means money went out, less means money came in. Not income or spending.
    const amount = moved || Math.round(Math.abs(quantity - before) * price);
    if (accountId && amount) {
      await store.saveTxn({
        id: newId(),
        updatedAt: 0,
        createdAt: Date.now(),
        type: 'asset',
        amount: quantity >= before ? -amount : amount,
        accountId,
        assetId: record.id,
        memberId: store.prefs.myMemberId,
        date: today(),
      });
    }
    busy = false;
    open = '';
  }
</script>

{#snippet fields()}
  <div class="chips">
    {#each KINDS as k (k)}
      <button class="chip" aria-pressed={kind === k} onclick={() => (kind = k)}>{assetIcon[k]} {t(k)}</button>
    {/each}
  </div>
  <input placeholder={t('assetName')} aria-label={t('assetName')} bind:value={name} maxlength="40" />
  <label class="stack field">
    <span class="muted">{t('quantity')}</span>
    <input inputmode="decimal" bind:value={quantityText} />
  </label>
  <MoneyInput bind:value={price} label={t('unitPrice')} />
  <p class="muted">= {num(Math.round(quantity * price))} {t('toman')}</p>
  <h2>{t('paidThrough')}</h2>
  <AccountChips bind:value={accountId} optional />
  {#if accountId}<MoneyInput bind:value={moved} label={t('movedAmount')} />{/if}
  <p class="muted">{t('assetMovedHint')}</p>
{/snippet}

{#if store.assets.length}
  <div class="card">
    <h2>{t('assetsTotal')}</h2>
    <p class="total">{num(total)} <small class="muted">{t('toman')}</small></p>
  </div>
{:else}
  <p class="muted">{t('assetHint')}</p>
{/if}

{#each store.assets as asset (asset.id)}
  {@const value = latestValue(asset.id, store.data.assetValues)}
  <div class="card stack">
    <button class="row between item" aria-expanded={open === asset.id} onclick={() => show(asset)}>
      <span>
        <b>{assetIcon[asset.kind]} {asset.name}</b><br />
        {#if value}
          <span class="muted">
            {formatNumber(value.quantity, store.prefs.lang, 3)} × {num(value.price)} · {formatDay(value.date, store.prefs.lang)}
          </span>
        {/if}
      </span>
      <b>{num(worth(value))}</b>
    </button>
    {#if open === asset.id}
      {@render fields()}
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <button class="primary" onclick={() => save(asset)}>{t('updateValue')}</button>
      <DeleteButton onconfirm={() => store.save('assets', { ...asset, deleted: true })} />
    {/if}
  </div>
{/each}

{#if open === 'new'}
  <div class="card stack">
    {@render fields()}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="primary" onclick={() => save()}>{t('save')}</button>
    <button class="link" onclick={() => (open = '')}>{t('cancel')}</button>
  </div>
{:else}
  <button class="primary" onclick={() => show()}>＋ {t('newAsset')}</button>
{/if}

<style>
  .item {
    text-align: start;
  }
  .field {
    gap: 2px;
  }
  .total {
    font-size: 26px;
    font-weight: 800;
  }
</style>

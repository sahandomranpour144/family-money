<script lang="ts">
  import MoneyInput from '../components/MoneyInput.svelte';
  import Guide from './Guide.svelte';
  import Join from './Join.svelte';
  import { t } from '../lib/i18n';
  import { newId, store } from '../lib/store.svelte';
  import type { AccountKind } from '../lib/types';
  import { accountIcon } from '../lib/view';

  let me = $state('');
  let partner = $state('');
  let rows = $state<{ name: string; kind: AccountKind; balance: number }[]>([
    { name: '', kind: 'bank', balance: 0 },
    { name: t('cashName'), kind: 'cash', balance: 0 },
  ]);
  let error = $state('');
  let joining = $state(false);
  let reading = $state(false);

  async function start() {
    const accounts = rows.filter((r) => r.name.trim());
    if (!me.trim() || !accounts.length) return void (error = t('needSetup'));
    try {
      const [first, second] = store.members;
      await store.saveMember({ ...first, name: me.trim() });
      await store.saveMember({ ...second, name: partner.trim() });
      for (const [order, r] of accounts.entries()) {
        await store.saveAccount({ id: newId(), updatedAt: 0, name: r.name.trim(), kind: r.kind, openingBalance: r.balance, order });
      }
      await store.setPrefs({ setupDone: true, myMemberId: first.id });
    } catch {
      error = t('saveFailed');
    }
  }
</script>

{#if reading}
  <Guide onback={() => (reading = false)} />
{:else if joining}
  <Join onback={() => (joining = false)} />
{:else}
<div class="stack">
  <div class="chips">
    <button class="chip" aria-pressed={store.prefs.lang === 'en'} onclick={() => store.setPrefs({ lang: 'en' })}>English</button>
    <button class="chip" aria-pressed={store.prefs.lang === 'fa'} onclick={() => store.setPrefs({ lang: 'fa' })}>فارسی</button>
  </div>
  <h1>{t('welcome')} 👋</h1>
  <p class="muted">{t('welcomeText')}</p>
  <button class="chip" onclick={() => (reading = true)}>📖 {t('guide')}</button>
  <button class="chip" onclick={() => (joining = true)}>🔗 {t('join')}</button>

  <div class="card stack">
    <input placeholder={t('yourName')} aria-label={t('yourName')} bind:value={me} maxlength="30" />
    <input placeholder={t('partnerName')} aria-label={t('partnerName')} bind:value={partner} maxlength="30" />
  </div>

  <h2>{t('firstAccounts')}</h2>
  {#each rows as row}
    <div class="card stack">
      <input placeholder={t('accountName')} aria-label={t('accountName')} bind:value={row.name} maxlength="30" />
      <div class="chips">
        {#each ['bank', 'cash', 'wallet'] as const as k (k)}
          <button class="chip" aria-pressed={row.kind === k} onclick={() => (row.kind = k)}>{accountIcon[k]} {t(k)}</button>
        {/each}
      </div>
      <MoneyInput bind:value={row.balance} label={`${t('balanceNow')} (${t('toman')})`} />
    </div>
  {/each}
  <button class="link" onclick={() => rows.push({ name: '', kind: 'bank', balance: 0 })}>＋ {t('addAccount')}</button>

  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="primary" onclick={start}>{t('start')}</button>
</div>
{/if}

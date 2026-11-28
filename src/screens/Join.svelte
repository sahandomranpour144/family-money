<script lang="ts">
  import FileImport from '../components/FileImport.svelte';
  import SyncFields from '../components/SyncFields.svelte';
  import { errorText, t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import { sync } from '../lib/sync.svelte';
  import { cleanConfig } from '../lib/sync/config';
  import { memberName } from '../lib/view';

  let { onback }: { onback: () => void } = $props();

  let way = $state<'online' | 'file'>('online');
  let config = $state({ repo: '', token: '', passphrase: '' });
  let typed = $state('');
  let error = $state('');

  /** The other phone's accounts have arrived. */
  const arrived = $derived(store.accounts.length > 0);

  async function connect() {
    const clean = cleanConfig(config);
    if (!clean) return void (error = t('checkFields'));
    error = '';
    await sync.connect(clean);
    if (sync.error) error = errorText(sync.error);
    else if (!arrived) error = t('nothingThere');
    // Do not keep a half-working connection around.
    if (error) await sync.disconnect();
  }
</script>

<div class="stack">
  {#if arrived}
    <h1>{t('whoAreYou')}</h1>
    {#each store.members as m (m.id)}
      <button class="primary" onclick={() => store.setPrefs({ setupDone: true, myMemberId: m.id })}>👤 {memberName(m)}</button>
    {/each}
  {:else}
    <button class="link" onclick={onback}>{t('back')}</button>
    <div class="chips">
      <button class="chip" aria-pressed={way === 'online'} onclick={() => (way = 'online')}>{t('joinOnline')}</button>
      <button class="chip" aria-pressed={way === 'file'} onclick={() => (way = 'file')}>{t('joinFile')}</button>
    </div>
    {#if way === 'online'}
      <p class="muted">{t('sharingHint')}</p>
      <SyncFields bind:config />
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <button class="primary" disabled={sync.busy} onclick={connect}>{sync.busy ? t('syncing') : t('connect')}</button>
    {:else}
      <input dir="ltr" type="password" placeholder={t('passphrase')} aria-label={t('passphrase')} bind:value={typed} />
      <FileImport passphrase={typed.length >= 8 ? typed : ''} ondone={() => {}} />
    {/if}
  {/if}
</div>

<script lang="ts">
  import SyncFields from './SyncFields.svelte';
  import SyncStatus from './SyncStatus.svelte';
  import { errorText, t } from '../lib/i18n';
  import { sync } from '../lib/sync.svelte';
  import { cleanConfig } from '../lib/sync/config';

  let config = $state({ repo: '', token: '', passphrase: '' });
  let invalid = $state(false);

  async function connect() {
    const clean = cleanConfig(config);
    invalid = !clean;
    if (!clean) return;
    await sync.connect(clean);
    config = { repo: '', token: '', passphrase: '' };
  }
</script>

<section class="card stack">
  <h2>{t('sharing')}</h2>
  {#if sync.config}
    <div class="row between">
      <bdi dir="ltr" class="muted">{sync.config.repo}</bdi>
      <SyncStatus />
    </div>
    {#if sync.error}<p class="error" role="alert">{errorText(sync.error)}</p>{/if}
    <button class="primary" disabled={sync.busy} onclick={() => sync.run()}>{sync.busy ? t('syncing') : t('syncNow')}</button>
    <button class="link" onclick={() => sync.disconnect()}>{t('disconnect')}</button>
  {:else}
    <p class="muted">{t('sharingHint')}</p>
    <SyncFields bind:config />
    {#if invalid}<p class="error" role="alert">{t('checkFields')}</p>{/if}
    <button class="primary" onclick={connect}>{t('connect')}</button>
  {/if}
</section>

<script lang="ts">
  import FileImport from './FileImport.svelte';
  import { jalali, today } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import { sync } from '../lib/sync.svelte';
  import { exportBackup } from '../lib/sync/backup';
  import { num } from '../lib/view';

  let typed = $state('');
  let file = $state.raw<File | null>(null);
  let busy = $state(false);
  let imported = $state<number>();

  const passphrase = $derived(sync.config?.passphrase ?? (typed.length >= 8 ? typed : ''));

  // Two taps on purpose: iOS only opens the share sheet straight from a tap, and encrypting takes a moment.
  async function make() {
    busy = true;
    try {
      const { jy, jm, jd } = jalali(today());
      const text = await exportBackup(store.data, passphrase);
      file = new File([text], `money-backup-${jy}-${jm}-${jd}.json`, { type: 'application/json' });
    } finally {
      busy = false;
    }
  }

  async function share() {
    const ready = file!;
    if (navigator.canShare?.({ files: [ready] })) {
      try {
        await navigator.share({ files: [ready] });
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(ready);
    link.download = ready.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }
</script>

<section class="card stack">
  <h2>{t('backup')}</h2>
  <p class="muted">{t('backupHint')}</p>
  {#if !sync.config}
    <input dir="ltr" type="password" placeholder={t('passphrase')} aria-label={t('passphrase')} bind:value={typed} oninput={() => (file = null)} />
    <p class="muted">{t('passphraseWarn')}</p>
  {/if}
  {#if file}
    <button class="primary" onclick={share}>{t('shareFile')}</button>
  {:else}
    <button class="primary" disabled={!passphrase || busy} onclick={make}>{busy ? t('working') : t('makeFile')}</button>
  {/if}
  <FileImport {passphrase} ondone={(n) => ((imported = n), (file = null))} />
  {#if imported !== undefined}<p role="status">✓ {t('imported')} {num(imported)}</p>{/if}
</section>

<style>
  .primary:disabled {
    opacity: 0.5;
  }
</style>

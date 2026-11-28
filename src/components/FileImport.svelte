<script lang="ts">
  import { errorText, t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import { sync } from '../lib/sync.svelte';
  import { readBackup } from '../lib/sync/backup';

  let { passphrase, ondone }: { passphrase: string; ondone: (count: number) => void } = $props();

  let busy = $state(false);
  let error = $state('');

  async function pick(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    busy = true;
    error = '';
    try {
      const count = await store.merge(await readBackup(await file.text(), passphrase));
      sync.soon();
      ondone(count);
    } catch (e) {
      error = errorText(e instanceof Error ? e.message : '');
    } finally {
      busy = false;
      input.value = '';
    }
  }
</script>

<label class="pick" class:off={busy || !passphrase}>
  📂 {busy ? t('working') : t('openFile')}
  <input type="file" accept=".json,application/json" onchange={pick} disabled={busy || !passphrase} />
</label>
{#if error}<p class="error" role="alert">{error}</p>{/if}

<style>
  .pick {
    display: block;
    text-align: center;
    border: 1px dashed var(--muted);
    border-radius: 14px;
    padding: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .off {
    opacity: 0.5;
  }
  input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
  }
</style>

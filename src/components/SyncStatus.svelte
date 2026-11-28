<script lang="ts">
  import { formatDay, toIso, today } from '../lib/dates';
  import { errorText, t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import { sync } from '../lib/sync.svelte';

  const when = $derived.by(() => {
    if (!sync.lastSynced) return t('never');
    const date = new Date(sync.lastSynced);
    const time = date.toLocaleTimeString(store.prefs.lang === 'fa' ? 'fa-IR' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    const day = toIso(date) === today() ? '' : `${formatDay(toIso(date), store.prefs.lang)} `;
    return `${t('synced')} ${day}${time}`;
  });
</script>

{#if sync.config}
  <button class="link" class:bad={sync.error} onclick={() => sync.run()} title={sync.error ? errorText(sync.error) : t('syncNow')}>
    {sync.busy ? `🔄 ${t('syncing')}` : sync.error ? `⚠️ ${when}` : `✓ ${when}`}
  </button>
{/if}

<style>
  .link {
    color: var(--muted);
  }
  .bad {
    color: var(--bad);
  }
</style>

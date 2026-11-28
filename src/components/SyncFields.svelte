<script lang="ts">
  import { t } from '../lib/i18n';
  import type { SyncConfig } from '../lib/sync.svelte';

  let { config = $bindable() }: { config: SyncConfig } = $props();
</script>

<input dir="ltr" placeholder={t('repo')} aria-label={t('repo')} bind:value={config.repo} autocapitalize="none" autocorrect="off" spellcheck="false" />
<input dir="ltr" type="password" placeholder={t('token')} aria-label={t('token')} bind:value={config.token} autocomplete="off" />
<input dir="ltr" type="password" placeholder={t('passphrase')} aria-label={t('passphrase')} bind:value={config.passphrase} autocomplete="off" />
<p class="muted">{t('passphraseWarn')}</p>

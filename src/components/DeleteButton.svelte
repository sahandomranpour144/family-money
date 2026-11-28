<script lang="ts">
  import { t } from '../lib/i18n';

  let { onconfirm }: { onconfirm: () => void } = $props();
  let armed = $state(false);
</script>

<button class="link" onclick={() => (armed ? onconfirm() : (armed = true))}>{armed ? t('confirmDelete') : t('delete')}</button>

<style>
  button {
    color: var(--bad);
  }
</style>

<script lang="ts">
  import Guide from './screens/Guide.svelte';
  import History from './screens/History.svelte';
  import Home from './screens/Home.svelte';
  import Insights from './screens/Insights.svelte';
  import Plan, { type Section } from './screens/Plan.svelte';
  import Settings from './screens/Settings.svelte';
  import Setup from './screens/Setup.svelte';
  import TxnSheet from './screens/TxnSheet.svelte';
  import { t } from './lib/i18n';
  import { store } from './lib/store.svelte';
  import { sync } from './lib/sync.svelte';
  import type { Txn } from './lib/types';

  type Tab = 'home' | 'history' | 'plan' | 'insights' | 'settings' | 'guide';
  let section = $state<Section>('budgets');
  let tab = $state<Tab>('home');
  /** null = closed, undefined = new entry, Txn = editing */
  let editing = $state<Txn | undefined | null>(null);

  void store.init().then(async () => {
    if (store.ready) await sync.init();
  });

  $effect(() => {
    const root = document.documentElement;
    root.lang = store.prefs.lang;
    root.dir = store.prefs.lang === 'fa' ? 'rtl' : 'ltr';
    if (store.prefs.theme === 'auto') delete root.dataset.theme;
    else root.dataset.theme = store.prefs.theme;
    const dark =
      store.prefs.theme === 'dark' || (store.prefs.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0d0d0d' : '#f2f2ef');
  });

  const go = (next: Tab) => {
    tab = next;
    scrollTo(0, 0);
  };
</script>

{#if store.error}
  <main><p class="card error">{store.error}</p></main>
{:else if store.ready && !store.prefs.setupDone}
  <main><Setup /></main>
{:else if store.ready}
  <main>
    {#if tab === 'home'}
      <Home
        onedit={(x) => (editing = x)}
        onhistory={() => go('history')}
        onsettings={() => go('settings')}
        onplan={(s) => ((section = s), go('plan'))}
      />
    {:else if tab === 'plan'}
      <Plan bind:section />
    {:else if tab === 'insights'}
      <Insights />
    {:else if tab === 'history'}
      <History onedit={(x) => (editing = x)} />
    {:else if tab === 'guide'}
      <Guide onback={() => go('settings')} />
    {:else}
      <Settings onguide={() => go('guide')} />
    {/if}
  </main>

  <nav>
    <button aria-current={tab === 'home'} onclick={() => go('home')}><span>🏠</span>{t('home')}</button>
    <button aria-current={tab === 'history'} onclick={() => go('history')}><span>📋</span>{t('history')}</button>
    <button class="fab" aria-label={t('add')} onclick={() => (editing = undefined)}>+</button>
    <button aria-current={tab === 'plan'} onclick={() => go('plan')}><span>🎯</span>{t('plan')}</button>
    <button aria-current={tab === 'insights'} onclick={() => go('insights')}><span>📊</span>{t('insights')}</button>
  </nav>

  {#if editing !== null}
    <TxnSheet txn={editing} onclose={() => (editing = null)} />
  {/if}
{/if}

<style>
  main {
    max-width: 520px;
    margin: 0 auto;
    padding: calc(env(safe-area-inset-top) + 14px) 14px calc(env(safe-area-inset-bottom) + 96px);
  }
  nav {
    position: fixed;
    bottom: 0;
    inset-inline: 0;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    align-items: center;
    background: var(--card);
    border-top: 1px solid var(--ring);
    padding: 6px 8px calc(env(safe-area-inset-bottom) + 6px);
  }
  nav button {
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: 11px;
    color: var(--muted);
  }
  nav button span {
    font-size: 20px;
    filter: grayscale(1);
    opacity: 0.6;
  }
  nav button[aria-current='true'] {
    color: var(--ink);
    font-weight: 700;
  }
  nav button[aria-current='true'] span {
    filter: none;
    opacity: 1;
  }
  nav .fab {
    justify-self: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: var(--accent);
    color: #fff;
    font-size: 32px;
    line-height: 1;
    box-shadow: 0 4px 14px rgba(42, 120, 214, 0.4);
  }
</style>

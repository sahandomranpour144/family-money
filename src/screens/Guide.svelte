<script lang="ts">
  import { GUIDE } from '../lib/guide';
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';

  let { onback }: { onback: () => void } = $props();
  const arrow = $derived(store.prefs.lang === 'fa' ? '←' : '→');
</script>

<div class="stack">
  <div class="row between">
    <h1>📖 {t('guide')}</h1>
    <button class="link" onclick={onback}>{t('back')}</button>
  </div>
  <div class="chips">
    <button class="chip" aria-pressed={store.prefs.lang === 'en'} onclick={() => store.setPrefs({ lang: 'en' })}>English</button>
    <button class="chip" aria-pressed={store.prefs.lang === 'fa'} onclick={() => store.setPrefs({ lang: 'fa' })}>فارسی</button>
  </div>

  {#each GUIDE[store.prefs.lang] as topic, i (i)}
    <details class="card" open={i < 2}>
      <summary><span class="icon">{topic.icon}</span><b>{topic.title}</b></summary>
      {#if topic.flow}
        <div class="flow">
          {#each topic.flow as step, n}
            {#if n}<span class="muted">{arrow}</span>{/if}
            <span class="step"><bdi>{step}</bdi></span>
          {/each}
        </div>
      {/if}
      <ul>
        {#each topic.points as point}<li>{point}</li>{/each}
      </ul>
    </details>
  {/each}
</div>

<style>
  summary {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: '＋';
    margin-inline-start: auto;
    color: var(--muted);
  }
  details[open] summary::after {
    content: '－';
  }
  .icon {
    font-size: 24px;
  }
  .flow {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 12px 0 4px;
  }
  .step {
    background: var(--accent-soft);
    border: 1px solid var(--accent);
    border-radius: 10px;
    padding: 4px 10px;
    font-size: 13px;
    font-weight: 600;
  }
  ul {
    padding-inline-start: 18px;
    margin-top: 8px;
  }
  li {
    margin-bottom: 6px;
    color: var(--ink-2);
  }
</style>

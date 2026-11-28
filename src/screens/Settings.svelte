<script lang="ts">
  import AccountEditor from '../components/AccountEditor.svelte';
  import BackupCard from '../components/BackupCard.svelte';
  import SharingCard from '../components/SharingCard.svelte';
  import { balance } from '../lib/calc';
  import { t } from '../lib/i18n';
  import { newId, store } from '../lib/store.svelte';
  import type { CategoryType } from '../lib/types';
  import { accountIcon, categoryName, memberName, num } from '../lib/view';

  let { onguide }: { onguide: () => void } = $props();

  /** Account id being edited, or 'new'. */
  let open = $state('');
  let catType = $state<CategoryType>('expense');
  let catName = $state('');
  let catIcon = $state('');

  const hiddenAccounts = $derived(store.data.accounts.filter((a) => !a.deleted && a.archived));

  async function addCategory() {
    const name = catName.trim();
    if (!name) return;
    await store.saveCategory({
      id: newId(),
      updatedAt: 0,
      type: catType,
      nameEn: name,
      nameFa: name,
      icon: catIcon.trim() || '🔖',
      order: store.categories.filter((c) => c.type === catType).length,
    });
    catName = catIcon = '';
  }
</script>

<div class="stack">
  <h1>{t('settings')}</h1>

  <button class="primary" onclick={onguide}>📖 {t('guide')}</button>
  <SharingCard />
  <BackupCard />

  <section class="card stack">
    <h2>{t('language')}</h2>
    <div class="chips">
      <button class="chip" aria-pressed={store.prefs.lang === 'en'} onclick={() => store.setPrefs({ lang: 'en' })}>English</button>
      <button class="chip" aria-pressed={store.prefs.lang === 'fa'} onclick={() => store.setPrefs({ lang: 'fa' })}>فارسی</button>
    </div>
    <h2>{t('theme')}</h2>
    <div class="chips">
      {#each ['auto', 'light', 'dark'] as const as x (x)}
        <button class="chip" aria-pressed={store.prefs.theme === x} onclick={() => store.setPrefs({ theme: x })}>{t(x)}</button>
      {/each}
    </div>
    <h2>{t('thisPhone')}</h2>
    <div class="chips">
      {#each store.members as m (m.id)}
        <button class="chip" aria-pressed={store.prefs.myMemberId === m.id} onclick={() => store.setPrefs({ myMemberId: m.id })}>
          {memberName(m)}
        </button>
      {/each}
    </div>
    <h2>{t('names')}</h2>
    {#each store.members as m (m.id)}
      <input
        value={m.name}
        aria-label={t('name')}
        maxlength="30"
        onchange={(e) => store.saveMember({ ...m, name: e.currentTarget.value.trim() })}
      />
    {/each}
  </section>

  <section class="card stack">
    <h2>{t('accounts')}</h2>
    {#each store.accounts as a (a.id)}
      <button class="row between item" aria-expanded={open === a.id} onclick={() => (open = open === a.id ? '' : a.id)}>
        <span>{accountIcon[a.kind]} {a.name}</span>
        <b><bdi dir="ltr">{num(balance(a, store.txns))}</bdi></b>
      </button>
      {#if open === a.id}<AccountEditor account={a} onclose={() => (open = '')} />{/if}
    {/each}
    {#if open === 'new'}
      <AccountEditor onclose={() => (open = '')} />
    {:else}
      <button class="link" onclick={() => (open = 'new')}>＋ {t('addAccount')}</button>
    {/if}
    {#each hiddenAccounts as a (a.id)}
      <div class="row between muted">
        <span>{a.name}</span>
        <button class="link" onclick={() => store.saveAccount({ ...a, archived: false })}>{t('show')}</button>
      </div>
    {/each}
  </section>

  <section class="card stack">
    <h2>{t('categories')}</h2>
    <div class="chips">
      {#each ['expense', 'income'] as const as x (x)}
        <button class="chip" aria-pressed={catType === x} onclick={() => (catType = x)}>{t(x)}</button>
      {/each}
    </div>
    {#each store.categories.filter((c) => c.type === catType) as c (c.id)}
      <div class="row between">
        <span class:muted={c.archived}>{c.icon} {categoryName(c)}</span>
        <button class="link" onclick={() => store.saveCategory({ ...c, archived: !c.archived })}>
          {c.archived ? t('show') : t('hide')}
        </button>
      </div>
    {/each}
    <div class="row">
      <input class="emoji" placeholder="🔖" aria-label={t('icon')} bind:value={catIcon} maxlength="8" />
      <input placeholder={t('name')} aria-label={t('name')} bind:value={catName} maxlength="30" />
    </div>
    <button class="link" onclick={addCategory}>＋ {t('addCategory')}</button>
  </section>
</div>

<style>
  .item {
    width: 100%;
    padding: 6px 0;
    text-align: start;
  }
  .emoji {
    width: 70px;
    text-align: center;
  }
</style>

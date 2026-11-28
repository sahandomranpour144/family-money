<script lang="ts">
  import Donut from '../components/Donut.svelte';
  import HeatMap from '../components/HeatMap.svelte';
  import MonthBars from '../components/MonthBars.svelte';
  import Progress from '../components/Progress.svelte';
  import Sparkline from '../components/Sparkline.svelte';
  import { byCategory, byMember, dailySpending, monthSeries, netWorth } from '../lib/calc';
  import { formatYear, monthEnd, monthKey, monthName, shiftMonth, today } from '../lib/dates';
  import { t } from '../lib/i18n';
  import { store } from '../lib/store.svelte';
  import { categoryLabel, memberName, num } from '../lib/view';

  const current = monthKey(today());
  let key = $state(current);

  const label = (k: string) => `${monthName(k, store.prefs.lang)} ${formatYear(Number(k.split('-')[0]), store.prefs.lang)}`;
  const categories = $derived(byCategory(store.txns, key));
  const slices = $derived(
    categories.slice(0, 5).map((c) => ({ id: c.categoryId, label: categoryLabel(c.categoryId), amount: c.amount })),
  );
  const rest = $derived(categories.slice(5).reduce((s, c) => s + c.amount, 0));
  const series = $derived(monthSeries(store.txns, key, 6));
  const members = $derived(byMember(store.txns, key));
  const memberMax = $derived(Math.max(1, ...members.values()));
  const days = $derived(dailySpending(store.txns, key));
  const trend = $derived(
    Array.from({ length: 12 }, (_, i) => shiftMonth(current, i - 11)).map((k) => ({
      label: label(k),
      value: netWorth(store.data, k === current ? undefined : monthEnd(k)).total,
    })),
  );
</script>

<div class="stack">
  <h1>{t('insights')}</h1>
  <div class="row between" dir="ltr">
    <button class="chip" aria-label={t('previousMonth')} onclick={() => (key = shiftMonth(key, -1))}>‹</button>
    <b>{label(key)}</b>
    <button class="chip" aria-label={t('nextMonth')} disabled={key >= current} onclick={() => (key = shiftMonth(key, 1))}>›</button>
  </div>

  <section class="card">
    <h2>{t('whereItWent')}</h2>
    {#if categories.length}
      <Donut {slices} {rest} restLabel={t('otherCats')} />
    {:else}
      <p class="muted">{t('noSpending')}</p>
    {/if}
  </section>

  {#if categories.length}
    <section class="card">
      <h2>{t('dayByDay')}</h2>
      <HeatMap month={key} {days} />
    </section>

    <section class="card stack">
      <h2>{t('whoSpent')}</h2>
      {#each store.members as m (m.id)}
        <div>
          <div class="row between"><span>👤 {memberName(m)}</span><b>{num(members.get(m.id) ?? 0)}</b></div>
          <Progress ratio={(members.get(m.id) ?? 0) / memberMax} />
        </div>
      {/each}
    </section>
  {/if}

  <section class="card">
    <h2>{t('last6')}</h2>
    <MonthBars months={series} />
  </section>

  <section class="card">
    <h2>{t('netWorthYear')}</h2>
    <Sparkline points={trend} />
  </section>
</div>

<style>
  button:disabled {
    opacity: 0.35;
  }
</style>

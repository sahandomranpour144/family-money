<script lang="ts">
  import { formatYear, fromJalali, jalali, monthLength, MONTHS, today } from '../lib/dates';
  import { store } from '../lib/store.svelte';
  import { num } from '../lib/view';

  let { value = $bindable() }: { value: string } = $props();

  const j = $derived(jalali(value));
  const years = $derived.by(() => {
    const now = jalali(today()).jy;
    return [...new Set([...Array.from({ length: 8 }, (_, i) => now - 2 + i), j.jy])].sort((a, b) => a - b);
  });

  function set(part: 'jy' | 'jm' | 'jd', v: number) {
    const next = { ...j, [part]: v };
    next.jd = Math.min(next.jd, monthLength(next.jy, next.jm));
    value = fromJalali(next);
  }
</script>

<div class="row">
  <select aria-label="day" value={j.jd} onchange={(e) => set('jd', +e.currentTarget.value)}>
    {#each { length: monthLength(j.jy, j.jm) } as _, i}<option value={i + 1}>{num(i + 1)}</option>{/each}
  </select>
  <select aria-label="month" value={j.jm} onchange={(e) => set('jm', +e.currentTarget.value)}>
    {#each MONTHS[store.prefs.lang] as name, i}<option value={i + 1}>{name}</option>{/each}
  </select>
  <select aria-label="year" value={j.jy} onchange={(e) => set('jy', +e.currentTarget.value)}>
    {#each years as y}<option value={y}>{formatYear(y, store.prefs.lang)}</option>{/each}
  </select>
</div>

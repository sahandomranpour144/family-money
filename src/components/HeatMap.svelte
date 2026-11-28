<script lang="ts">
  import { fromIso, fromJalali, MONTHS } from '../lib/dates';
  import { store } from '../lib/store.svelte';
  import { num } from '../lib/view';

  /** One square per day, darker = more spent. The week starts on Saturday. */
  let { month, days }: { month: string; days: number[] } = $props();

  const heads = $derived(store.prefs.lang === 'fa' ? ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr']);
  const parts = $derived(month.split('-').map(Number));
  const blanks = $derived((fromIso(fromJalali({ jy: parts[0], jm: parts[1], jd: 1 })).getDay() + 1) % 7);
  const max = $derived(Math.max(1, ...days));
  // Square-root scale so one large payment does not wash out ordinary days.
  const shade = (v: number) => (v ? 15 + Math.sqrt(v / max) * 85 : 0);

  let picked = $state(0);
  $effect(() => {
    void month;
    picked = 0;
  });
</script>

<div class="grid">
  {#each heads as h}<span class="muted">{h}</span>{/each}
  {#each { length: blanks } as _}<span></span>{/each}
  {#each days as value, i}
    <button
      style:background={value ? `color-mix(in srgb, var(--expense) ${shade(value)}%, var(--card))` : 'var(--page)'}
      class:strong={shade(value) > 55}
      aria-pressed={picked === i + 1}
      aria-label="{num(i + 1)}: {num(value)}"
      onclick={() => (picked = i + 1)}>{num(i + 1)}</button
    >
  {/each}
</div>
{#if picked}
  <p class="muted">{num(picked)} {MONTHS[store.prefs.lang][parts[1] - 1]} · {num(days[picked - 1])}</p>
{/if}

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 3px;
    text-align: center;
    margin: 8px 0;
  }
  button {
    aspect-ratio: 1;
    border-radius: 8px;
    font-size: 12px;
  }
  .strong {
    color: #fff;
  }
  button[aria-pressed='true'] {
    outline: 2px solid var(--ink);
  }
</style>

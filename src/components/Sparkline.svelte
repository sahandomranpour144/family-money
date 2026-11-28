<script lang="ts">
  import { num } from '../lib/view';

  /** Oldest first. Time runs left-to-right in both languages, so a rising line always reads as a rise. */
  let { points }: { points: { label: string; value: number }[] } = $props();

  const W = 300;
  const H = 56;
  let picked = $state<number>();
  const index = $derived(picked ?? points.length - 1);
  const min = $derived(Math.min(...points.map((p) => p.value)));
  const range = $derived(Math.max(...points.map((p) => p.value)) - min);
  const x = (i: number) => 6 + (i * (W - 12)) / Math.max(1, points.length - 1);
  const y = (v: number) => (range ? H - 6 - ((v - min) / range) * (H - 12) : H / 2);
  const line = $derived(points.map((p, i) => `${x(i)},${y(p.value)}`).join(' '));
</script>

<div class="wrap" dir="ltr">
  <svg viewBox="0 0 {W} {H}" aria-hidden="true">
    <polygon points="{x(0)},{H} {line} {x(points.length - 1)},{H}" fill="var(--accent-soft)" />
    <polyline points={line} fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" />
    <circle cx={x(index)} cy={y(points[index].value)} r="4.5" fill="var(--accent)" stroke="var(--card)" stroke-width="2" />
  </svg>
  <div class="hits">
    {#each points as p, i (p.label)}
      <button aria-label="{p.label}: {num(p.value)}" onclick={() => (picked = i)}></button>
    {/each}
  </div>
</div>
<p class="muted">{points[index].label} · {num(points[index].value)}</p>

<style>
  .wrap {
    position: relative;
    margin-top: 8px;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .hits {
    position: absolute;
    inset: 0;
    display: flex;
  }
  .hits button {
    flex: 1;
  }
</style>

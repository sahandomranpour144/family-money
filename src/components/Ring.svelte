<script lang="ts">
  /** Progress ring. `ratio` may exceed 1; the ring then fills and turns critical. */
  let { ratio, label }: { ratio: number; label: string } = $props();
  const R = 42;
  const C = 2 * Math.PI * R;
  const filled = $derived(Math.min(Math.max(ratio, 0), 1) * C);
</script>

<svg viewBox="0 0 100 100" width="96" height="96" role="img" aria-label={label}>
  <circle cx="50" cy="50" r={R} fill="none" stroke="var(--line)" stroke-width="10" />
  {#if filled > 0}
    <circle
      cx="50"
      cy="50"
      r={R}
      fill="none"
      stroke={ratio > 1 ? 'var(--bad)' : 'var(--expense)'}
      stroke-width="10"
      stroke-linecap="round"
      stroke-dasharray="{filled} {C}"
      transform="rotate(-90 50 50)"
    />
  {/if}
  <text x="50" y="50" text-anchor="middle" dominant-baseline="central" fill="var(--ink)" direction="ltr">{label}</text>
</svg>

<style>
  svg {
    flex-shrink: 0;
  }
  text {
    font-size: 20px;
    font-weight: 700;
  }
</style>

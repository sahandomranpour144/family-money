<script lang="ts">
  /** Progress ring. A spending ring turns critical past 100%. */
  let { ratio, label, kind = 'spend', size = 96 }: { ratio: number; label: string; kind?: 'good' | 'spend'; size?: number } = $props();
  const R = 42;
  const C = 2 * Math.PI * R;
  const filled = $derived(Math.min(Math.max(ratio, 0), 1) * C);
</script>

<svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label}>
  <circle cx="50" cy="50" r={R} fill="none" stroke="var(--line)" stroke-width="10" />
  {#if filled > 0}
    <circle
      cx="50"
      cy="50"
      r={R}
      fill="none"
      stroke={kind === 'good' ? 'var(--income)' : ratio > 1 ? 'var(--bad)' : 'var(--expense)'}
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

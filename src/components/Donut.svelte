<script lang="ts">
  import { num, percent, short } from '../lib/view';

  /** Largest first, at most five named slices; anything else goes in `rest`. Colours follow the validated slot order. */
  let { slices, rest, restLabel }: { slices: { id: string; label: string; amount: number }[]; rest: number; restLabel: string } =
    $props();

  const R = 40;
  const C = 2 * Math.PI * R;

  const parts = $derived.by(() => {
    const all = slices.map((s, i) => ({ ...s, color: `var(--series-${i + 1})` }));
    if (rest) all.push({ id: 'rest', label: restLabel, amount: rest, color: 'var(--muted)' });
    const total = all.reduce((sum, p) => sum + p.amount, 0);
    let offset = 0;
    return all.map((p) => {
      const length = (p.amount / total) * C;
      const part = { ...p, length, offset, share: Math.round((p.amount / total) * 100), total };
      offset += length;
      return part;
    });
  });

  let picked = $state('');
  const selected = $derived(parts.find((p) => p.id === picked));
</script>

<div class="wrap">
  <svg viewBox="0 0 100 100" aria-hidden="true">
    {#each parts as p (p.id)}
      <circle
        cx="50"
        cy="50"
        r={R}
        fill="none"
        stroke={p.color}
        stroke-width={picked === p.id ? 18 : 14}
        stroke-dasharray="{Math.max(0.5, p.length - (parts.length > 1 ? 1.2 : 0))} {C}"
        stroke-dashoffset={-p.offset}
        transform="rotate(-90 50 50)"
      />
    {/each}
    <text x="50" y="50" text-anchor="middle" dominant-baseline="central" fill="var(--ink)">{short(selected?.amount ?? parts[0]?.total ?? 0)}</text>
  </svg>
</div>
<ul>
  {#each parts as p (p.id)}
    <li>
      <button class="row" aria-pressed={picked === p.id} onclick={() => (picked = picked === p.id ? '' : p.id)}>
        <i style:background={p.color}></i>
        <span class="grow">{p.label}</span>
        <span class="muted">{percent(p.share)}</span>
        <b>{num(p.amount)}</b>
      </button>
    </li>
  {/each}
</ul>

<style>
  .wrap {
    display: flex;
    justify-content: center;
    padding: 8px 0;
  }
  svg {
    width: 190px;
    height: 190px;
  }
  text {
    font-size: 11px;
    font-weight: 700;
  }
  ul {
    list-style: none;
  }
  button {
    width: 100%;
    text-align: start;
    padding: 4px 6px;
    border-radius: 8px;
  }
  button[aria-pressed='true'] {
    background: var(--accent-soft);
  }
  i {
    width: 12px;
    height: 12px;
    border-radius: 4px;
    flex-shrink: 0;
  }
</style>

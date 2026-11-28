<script lang="ts">
  /** Thin horizontal meter. A spending meter turns critical past 100%. */
  let { ratio, kind = 'good' }: { ratio: number; kind?: 'good' | 'spend' } = $props();
</script>

<div class="track">
  <i
    style:width="{Math.min(Math.max(ratio, 0), 1) * 100}%"
    style:background={kind === 'good' ? 'var(--income)' : ratio > 1 ? 'var(--bad)' : 'var(--expense)'}
  ></i>
</div>

<style>
  .track {
    height: 8px;
    border-radius: 4px;
    background: var(--line);
    overflow: hidden;
  }
  i {
    display: block;
    height: 100%;
    border-radius: 4px;
  }
</style>

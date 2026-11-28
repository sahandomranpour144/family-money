<script lang="ts">
  import { parseAmount } from '../lib/money';
  import { num } from '../lib/view';

  let { value = $bindable(0), label }: { value?: number; label: string } = $props();

  const onInput = (e: Event) => {
    const input = e.target as HTMLInputElement;
    value = parseAmount(input.value);
    input.value = value ? num(value) : '';
  };
</script>

<input inputmode="numeric" aria-label={label} placeholder={label} value={value ? num(value) : ''} oninput={onInput} />

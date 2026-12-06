<script lang="ts">
  interface Props {
    label: string
    value: number
    enhed?: string
    step?: number
    min?: number
    max?: number
    hjaelp?: string
  }
  let { label, value = $bindable(), enhed = 'kr.', step = 1000, min = 0, max, hjaelp }: Props = $props()
  const id = `felt-${Math.random().toString(36).slice(2, 9)}`
</script>

<div class="felt">
  <label for={id}>{label}</label>
  <div class="input">
    <input {id} type="number" inputmode="decimal" {step} {min} {max} bind:value />
    <span class="enhed">{enhed}</span>
  </div>
  {#if hjaelp}<small>{hjaelp}</small>{/if}
</div>

<style>
  .felt {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 0 0.75rem;
    margin: 0.4rem 0;
  }
  label {
    font-size: 0.9rem;
  }
  .input {
    display: flex;
    align-items: center;
    gap: 0.3rem;
  }
  input {
    width: 7rem;
    text-align: right;
    font: inherit;
    font-variant-numeric: tabular-nums;
    padding: 0.25rem 0.4rem;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--bg);
    color: var(--fg);
  }
  .enhed {
    width: 2.6rem;
    font-size: 0.8rem;
    color: var(--muted);
  }
  small {
    grid-column: 1 / -1;
    color: var(--muted);
    font-size: 0.78rem;
    line-height: 1.35;
  }
</style>

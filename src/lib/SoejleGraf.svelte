<script lang="ts">
  import { kr } from './beregning'

  let { data, titel, farve = 'var(--series-1)' }: { data: number[]; titel: string; farve?: string } = $props()

  const B = 640
  const H = 220
  const m = { t: 12, r: 16, b: 28, l: 70 }
  const n = $derived(data.length)
  const yMax = $derived(Math.max(0, ...data) * 1.1 || 1)
  const yMin = $derived(Math.min(0, ...data) * 1.1)
  const bw = $derived((B - m.l - m.r) / Math.max(n, 1))
  const x = (i: number) => m.l + i * bw
  const y = (v: number) => m.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - m.t - m.b)
  const kort = (v: number) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mio.' : Math.round(v / 1000) + ' t.')
  let hover: number | null = $state(null)
</script>

<figure>
  <figcaption>{titel}</figcaption>
  <div class="wrap">
    <svg viewBox="0 0 {B} {H}" role="img" aria-label={titel} onpointerleave={() => (hover = null)}>
      {#each [yMax / 1.1, 0, yMin / 1.1].filter((v, i, a) => a.indexOf(v) === i) as t (t)}
        <line class="grid" x1={m.l} x2={B - m.r} y1={y(t)} y2={y(t)} />
        <text class="akse" x={m.l - 8} y={y(t) + 4} text-anchor="end">{kort(t)}</text>
      {/each}
      {#each data as v, i (i)}
        {@const top = Math.min(y(v), y(0))}
        {@const h = Math.max(1, Math.abs(y(v) - y(0)))}
        <rect
          role="presentation"
          class="hit"
          x={x(i)}
          y={m.t}
          width={bw}
          height={H - m.t - m.b}
          onpointerenter={() => (hover = i)}
        />
        <rect class="bar" x={x(i) + 1} y={top} width={Math.max(1, bw - 2)} height={h} rx="2" fill={farve} opacity={hover === null || hover === i ? 1 : 0.55} />
        {#if n <= 12 || (i + 1) % 5 === 0 || i === 0}
          <text class="akse" x={x(i) + bw / 2} y={H - 8} text-anchor="middle">{i + 1}</text>
        {/if}
      {/each}
      <line class="nul" x1={m.l} x2={B - m.r} y1={y(0)} y2={y(0)} />
    </svg>
    {#if hover !== null}
      <div class="tip" style="left:{((x(hover) + bw / 2) / B) * 100}%">
        <strong>År {hover + 1}</strong><br />{kr(data[hover])} ({kr(data[hover] / 12)}/md.)
      </div>
    {/if}
  </div>
</figure>

<style>
  figure {
    margin: 0 0 1.5rem;
  }
  figcaption {
    font-weight: 600;
    margin-bottom: 0.3rem;
  }
  .wrap {
    position: relative;
  }
  svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .hit {
    fill: transparent;
  }
  .bar {
    pointer-events: none;
  }
  .grid {
    stroke: var(--line);
  }
  .nul {
    stroke: var(--muted);
  }
  .akse {
    fill: var(--muted);
    font-size: 11px;
  }
  .tip {
    position: absolute;
    top: 0;
    transform: translateX(-50%);
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 0.4rem 0.6rem;
    font-size: 0.78rem;
    pointer-events: none;
    white-space: nowrap;
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
  }
</style>

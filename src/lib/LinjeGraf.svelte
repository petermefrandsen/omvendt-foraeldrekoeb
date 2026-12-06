<script lang="ts">
  import { kr } from './beregning'

  interface Serie {
    navn: string
    farve: string // CSS-variabel, fx var(--series-1)
    data: number[]
  }
  let { serier, titel }: { serier: Serie[]; titel: string } = $props()

  const B = 640
  const H = 260
  const m = { t: 12, r: 110, b: 28, l: 70 }
  const n = $derived(serier[0]?.data.length ?? 0)
  const alle = $derived(serier.flatMap((s) => s.data))
  const yMax = $derived(Math.max(0, ...alle) * 1.05 || 1)
  const yMin = $derived(Math.min(0, ...alle) * 1.05)
  const x = (i: number) => m.l + (n <= 1 ? 0 : (i / (n - 1)) * (B - m.l - m.r))
  const y = (v: number) => m.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - m.t - m.b)
  const ticks = $derived.by(() => {
    const raw = (yMax - yMin) / 4
    const p = Math.pow(10, Math.floor(Math.log10(raw || 1)))
    const step = [1, 2, 2.5, 5, 10].map((f) => f * p).find((s) => s >= raw) ?? raw
    const t: number[] = []
    for (let v = Math.ceil(yMin / step) * step; v <= yMax; v += step) t.push(v)
    return t
  })
  const kort = (v: number) =>
    Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mio.' : Math.round(v / 1000) + ' t.'

  let hover: number | null = $state(null)
  function flyt(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement
    const r = svg.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * B
    const i = Math.round(((px - m.l) / (B - m.l - m.r)) * (n - 1))
    hover = i >= 0 && i < n ? i : null
  }
  // Direkte etiketter i højre side, skubbet fra hinanden så de ikke overlapper.
  const etiketter = $derived.by(() => {
    const e = serier.map((s) => ({ navn: s.navn, y: y(s.data[n - 1] ?? 0) })).sort((a, b) => a.y - b.y)
    for (let i = 1; i < e.length; i++) if (e[i].y - e[i - 1].y < 14) e[i].y = e[i - 1].y + 14
    return e
  })
</script>

<figure class="viz-root">
  <figcaption>{titel}</figcaption>
  <div class="legend">
    {#each serier as s (s.navn)}<span><i style="background:{s.farve}"></i>{s.navn}</span>{/each}
  </div>
  <div class="wrap">
    <svg
      viewBox="0 0 {B} {H}"
      role="img"
      aria-label={titel}
      onpointermove={flyt}
      onpointerleave={() => (hover = null)}
    >
      {#each ticks as t (t)}
        <line class="grid" x1={m.l} x2={B - m.r} y1={y(t)} y2={y(t)} />
        <text class="akse" x={m.l - 8} y={y(t) + 4} text-anchor="end">{kort(t)}</text>
      {/each}
      {#each Array.from({ length: n }, (_, i) => i).filter((i) => n <= 12 || (i + 1) % 5 === 0 || i === 0) as i (i)}
        <text class="akse" x={x(i)} y={H - 8} text-anchor="middle">År {i + 1}</text>
      {/each}
      {#each serier as s (s.navn)}
        <polyline points={s.data.map((v, i) => `${x(i)},${y(v)}`).join(' ')} stroke={s.farve} />
      {/each}
      {#each etiketter as e, i (e.navn)}
        <text class="etiket" x={B - m.r + 8} y={e.y + 4}>{serier.find((s) => s.navn === e.navn)?.navn ?? i}</text>
      {/each}
      {#if hover !== null}
        <line class="kors" x1={x(hover)} x2={x(hover)} y1={m.t} y2={H - m.b} />
        {#each serier as s (s.navn)}
          <circle cx={x(hover)} cy={y(s.data[hover])} r="4.5" fill={s.farve} />
        {/each}
      {/if}
    </svg>
    {#if hover !== null}
      <div class="tip" style="left:{(x(hover) / B) * 100}%">
        <strong>År {hover + 1}</strong>
        {#each serier as s (s.navn)}
          <div><i style="background:{s.farve}"></i>{s.navn}: {kr(s.data[hover])}</div>
        {/each}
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
  .legend {
    display: flex;
    gap: 1rem;
    font-size: 0.8rem;
    color: var(--muted);
    margin-bottom: 0.3rem;
  }
  i {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 2px;
    margin-right: 0.35rem;
  }
  .wrap {
    position: relative;
  }
  svg {
    width: 100%;
    height: auto;
    display: block;
    touch-action: none;
  }
  polyline {
    fill: none;
    stroke-width: 2;
    stroke-linejoin: round;
  }
  circle {
    stroke: var(--bg);
    stroke-width: 2;
  }
  .grid {
    stroke: var(--line);
    stroke-width: 1;
  }
  .kors {
    stroke: var(--muted);
    stroke-dasharray: 3 3;
  }
  .akse {
    fill: var(--muted);
    font-size: 11px;
  }
  .etiket {
    fill: var(--fg);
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

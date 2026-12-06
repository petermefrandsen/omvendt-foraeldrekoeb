<script lang="ts">
  import Arv from './lib/Arv.svelte'
  import Beregner from './lib/Beregner.svelte'
  import Forslag from './lib/Forslag.svelte'
  import Overblik from './lib/Overblik.svelte'

  type Fane = 'overblik' | 'arv' | 'beregner' | 'regler'
  const faner: [Fane, string][] = [
    ['overblik', 'Overblik'],
    ['arv', 'Detaljer: arv og lån'],
    ['beregner', 'Detaljer: hvis barnet køber'],
    ['regler', 'Regler og kilder'],
  ]
  const fraHash = (): Fane => {
    const h = location.hash.slice(1)
    return (faner.find(([id]) => h.startsWith(id))?.[0] ?? 'overblik') as Fane
  }
  let fane: Fane = $state(fraHash())
  function vaelg(f: Fane) {
    fane = f
    history.replaceState(null, '', f === 'overblik' ? location.pathname : '#' + f)
    window.scrollTo({ top: 0 })
  }
</script>

<header>
  <div>
    <p class="eyebrow">Arv, bolig og pension · regler for 2026</p>
    <h1>Hvad er bedst for familien?</h1>
    <p class="lead">
      Når forældrene sælger huset og køber en ny bolig: Hvordan får de en god økonomi, og hvordan betaler familien
      mindst muligt i boafgift?
    </p>
  </div>
  <div class="faner" role="tablist">
    {#each faner as [id, navn] (id)}
      <button role="tab" aria-selected={fane === id} onclick={() => vaelg(id)}>{navn}</button>
    {/each}
  </div>
</header>

<main>
  {#if fane === 'overblik'}
    <Overblik visDetaljer={vaelg} />
  {:else if fane === 'arv'}
    <Arv />
  {:else if fane === 'beregner'}
    <Beregner />
  {:else}
    <Forslag />
  {/if}
</main>

<footer>
  <p>
    Et beregningsværktøj, ikke skatte- eller juridisk rådgivning. Tal med bank, revisor og advokat, før I beslutter
    noget. Kildekode på <a href="https://github.com/petermefrandsen/omvendt-foraeldrekoeb">GitHub</a>.
  </p>
</footer>

<style>
  header {
    padding: 2rem 0 0;
    border-bottom: 1px solid var(--line);
    margin-bottom: 1.5rem;
  }
  .eyebrow {
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.78rem;
    color: var(--accent);
    margin: 0;
  }
  h1 {
    font-size: clamp(1.7rem, 4vw, 2.4rem);
    margin: 0.2rem 0 0.4rem;
  }
  .lead {
    color: var(--muted);
    margin: 0 0 1rem;
    max-width: 48rem;
  }
  .faner {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .faner button {
    font: inherit;
    border: none;
    background: none;
    color: var(--muted);
    padding: 0.5rem 1rem;
    border-bottom: 3px solid transparent;
    cursor: pointer;
  }
  .faner button[aria-selected='true'] {
    color: var(--fg);
    border-bottom-color: var(--accent);
    font-weight: 600;
  }
  footer {
    margin-top: 2rem;
    padding: 1.5rem 0 3rem;
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 0.85rem;
  }
  @media print {
    .faner,
    footer {
      display: none;
    }
  }
</style>

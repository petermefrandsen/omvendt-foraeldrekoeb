<script lang="ts">
  import Arv from './lib/Arv.svelte'
  import Beregner from './lib/Beregner.svelte'
  import Forslag from './lib/Forslag.svelte'

  type Fane = 'beregner' | 'arv' | 'regler'
  const fraHash = (): Fane =>
    location.hash.startsWith('#regler') ? 'regler' : location.hash.startsWith('#arv') ? 'arv' : 'beregner'
  let fane: Fane = $state(fraHash())
  function vaelg(f: Fane) {
    fane = f
    if (f !== 'beregner') history.replaceState(null, '', '#' + f)
    else if (location.hash === '#regler' || location.hash === '#arv') history.replaceState(null, '', location.pathname)
  }
</script>

<header>
  <div>
    <p class="eyebrow">Business case · regler for 2026</p>
    <h1>Omvendt forældrekøb</h1>
    <p class="lead">Kan det betale sig at købe en bolig og leje den ud til sine forældre? Indtast jeres tal og se økonomien år for år.</p>
  </div>
  <div class="faner" role="tablist">
    <button role="tab" aria-selected={fane === 'beregner'} onclick={() => vaelg('beregner')}>Beregner</button>
    <button role="tab" aria-selected={fane === 'arv'} onclick={() => vaelg('arv')}>Arv og boafgift</button>
    <button role="tab" aria-selected={fane === 'regler'} onclick={() => vaelg('regler')}>Regler og model</button>
  </div>
</header>

<main>
  {#if fane === 'beregner'}
    <Beregner />
  {:else if fane === 'arv'}
    <Arv />
  {:else}
    <Forslag />
  {/if}
</main>

<footer>
  <p>
    Et beregningsværktøj, ikke skatte- eller juridisk rådgivning. Tal med bank, revisor og advokat før et køb.
    Kildekode på <a href="https://github.com/petermefrandsen/omvendt-foraeldrekoeb">GitHub</a>.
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
  }
  .faner {
    display: flex;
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
    .faner {
      display: none;
    }
  }
</style>

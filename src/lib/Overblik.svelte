<script lang="ts">
  import { kr } from './beregning'
  import { beregnOverblik, ordforklaring, standardOverblik, tjekliste } from './overblik'
  import { scenarie } from './scenarie.svelte'
  import { gem } from './tilstand'

  let { visDetaljer }: { visDetaljer: (fane: 'arv' | 'beregner') => void } = $props()

  const o = scenarie.overblik
  const res = $derived(beregnOverblik(o))
  const maks = $derived(Math.max(...res.veje.map((v) => v.familienIAlt), 1))
  const mio = (n: number) => (n / 1e6).toFixed(1).replace('.', ',') + ' mio. kr.'

  $effect(() => gem($state.snapshot(scenarie)))
</script>

<div class="overblik">
  <section class="situation">
    <h2>Jeres situation</h2>
    <p class="saetning">
      I sælger jeres hus for
      <input type="number" step="100000" bind:value={o.salgspris} aria-label="Salgspris" /> kr. og indfrier lånet på
      <input type="number" step="50000" bind:value={o.restgaeld} aria-label="Restgæld" /> kr. I køber en ny bolig tæt på
      jeres barn for <input type="number" step="50000" bind:value={o.nyBolig} aria-label="Pris på ny bolig" /> kr.
    </p>
    <p class="resultat-linje">
      Når alt er betalt, har I ca. <strong>{mio(res.overskud)}</strong> tilbage <span class="lille">
        (efter ca. {kr(res.salgsomkostninger)} til salg, {kr(res.koebsomkostninger)} til køb og {kr(o.buffer)} som
        buffer på kontoen)</span
      >. Spørgsmålet er, hvad I skal gøre med de penge.
    </p>
    <details class="flere">
      <summary>Ret flere tal</summary>
      <div class="gitter">
        <label>Buffer på kontoen <input type="number" step="10000" bind:value={o.buffer} /> kr.</label>
        <label>Ekstra penge om måneden til jer <input type="number" step="500" bind:value={o.tilbagebetalingMd} /> kr./md.</label>
        <label>Husleje, hvis barnet køber <input type="number" step="500" bind:value={o.markedsleje} /> kr./md.</label>
        <label>Antal år vi regner frem <input type="number" min="1" max="40" bind:value={o.aar} /> år</label>
        <label class="check"><input type="checkbox" bind:checked={o.par} /> To forældre</label>
        <button class="link" onclick={() => Object.assign(o, standardOverblik)}>Nulstil tallene</button>
      </div>
    </details>
  </section>

  <section>
    <h2>Jeres muligheder, bedst først</h2>
    <p class="forklaring">
      I alle fire muligheder får I det samme ekstra beløb at leve for: {kr(o.tilbagebetalingMd)} om måneden. "Til familien"
      er det, der er tilbage til jer og jeres barn efter {o.aar} år, når boafgift og skat er betalt og ældrechecken er
      regnet med.
    </p>

    {#each res.veje as v, i (v.id)}
      <article class="vej" class:bedst={i === 0}>
        <header>
          <span class="nr">{i + 1}</span>
          <div>
            {#if i === 0}<span class="maerke">Bedst for familien</span>{/if}
            <h3>{v.titel}</h3>
            <p>{v.kort}</p>
          </div>
        </header>
        <div class="tal">
          <div class="spor"><div class="bar" style="width:{(Math.max(0, v.familienIAlt) / maks) * 100}%"></div></div>
          <span><strong>{mio(v.familienIAlt)}</strong> til familien · boafgift {mio(v.boafgift)}</span>
        </div>
        <dl>
          <dt>Penge om måneden</dt><dd>{v.maanedligePenge}</dd>
          <dt>Ældrechecken</dt><dd>{v.aeldrecheck}</dd>
          <dt>Tryghed</dt><dd>{v.tryghed}</dd>
          <dt>Hvis en af jer dør</dt><dd>{v.hvisEnDoer}</dd>
          <dt>Ulemper</dt><dd>{v.ulemper}</dd>
        </dl>
      </article>
    {/each}
  </section>

  <section>
    <h2>Det skal I undersøge, før I beslutter noget</h2>
    <p class="forklaring">Beregningerne bygger på nogle antagelser. Disse punkter kan ændre konklusionen.</p>
    <ol class="tjek">
      {#each tjekliste as t (t.hvad)}
        <li>
          <strong>{t.hvad}</strong>
          <span>{t.hvorfor}</span>
          <span class="hvem">Spørg: {t.hvem}</span>
        </li>
      {/each}
    </ol>
  </section>

  <section>
    <h2>Det har vi regnet med</h2>
    <ul class="antagelser">
      <li>Boligen stiger 2 % om året i værdi.</li>
      <li>Jeres egne penge giver 2 % om året efter skat. Jeres barn får 4 % om året på de lånte penge.</li>
      <li>Vi regner {o.aar} år frem og antager, at I begge er gået bort til den tid, og at den første sad i uskiftet bo.</li>
      <li>Der gives ingen gaver. Gaver på op til 80.600 kr. pr. forælder om året ville mindske boafgiften yderligere.</li>
      <li>Det rentefri lån tæller ikke som formue ved ældrechecken. Det er ikke sikkert og skal bekræftes.</li>
      <li>Ældrechecken er regnet med det fulde beløb før skat. Folkepension og pensionstillæg er ellers ens i alle muligheder.</li>
      <li>Salget koster 3 % af prisen. Gevinsten ved salg af jeres nuværende hus er skattefri, fordi I bor der.</li>
    </ul>
    <p class="detaljer">
      Vil I se tallene bag?
      <button class="link" onclick={() => visDetaljer('arv')}>Se arv og lån i detaljer</button> eller
      <button class="link" onclick={() => visDetaljer('beregner')}>se regnestykket, hvis jeres barn køber</button>.
    </p>
  </section>

  <section>
    <h2>Ord, der går igen</h2>
    <dl class="ord">
      {#each ordforklaring as [ord, betydning] (ord)}
        <dt>{ord}</dt><dd>{betydning}</dd>
      {/each}
    </dl>
  </section>

  <p class="udskriv"><button onclick={() => window.print()}>Udskriv overblikket</button></p>
</div>

<style>
  .overblik {
    font-size: 1.05rem;
    max-width: 56rem;
  }
  section {
    margin-bottom: 2rem;
  }
  h2 {
    font-size: 1.45rem;
    margin: 0 0 0.5rem;
  }
  .situation {
    background: var(--card);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 1rem 1.25rem;
  }
  .saetning {
    line-height: 2.2;
    margin: 0.25rem 0;
  }
  .saetning input,
  .gitter input {
    width: 7.5rem;
    font: inherit;
    text-align: right;
    padding: 0.1rem 0.35rem;
    border: 1px solid var(--line);
    border-bottom: 2px solid var(--accent);
    border-radius: 4px;
    background: var(--bg);
    color: var(--fg);
  }
  .resultat-linje strong {
    font-size: 1.25rem;
  }
  .lille {
    color: var(--muted);
    font-size: 0.88rem;
  }
  .flere summary {
    cursor: pointer;
    color: var(--accent);
    font-size: 0.92rem;
  }
  .gitter {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
    gap: 0.5rem 1.5rem;
    margin-top: 0.5rem;
    font-size: 0.92rem;
  }
  .gitter label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .gitter .check {
    justify-content: flex-start;
  }
  .forklaring {
    color: var(--muted);
    margin-top: 0;
  }
  .vej {
    border: 1px solid var(--line);
    border-radius: 10px;
    background: var(--card);
    padding: 1rem 1.25rem;
    margin-bottom: 1rem;
  }
  .vej.bedst {
    border: 2px solid var(--series-3);
  }
  .vej header {
    display: flex;
    gap: 0.9rem;
    align-items: flex-start;
  }
  .nr {
    flex: none;
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    background: var(--line);
    display: grid;
    place-items: center;
    font-weight: 700;
  }
  .bedst .nr {
    background: var(--series-3);
    color: white;
  }
  .maerke {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--series-3);
    font-weight: 700;
  }
  .vej h3 {
    margin: 0.1rem 0 0.3rem;
    font-size: 1.15rem;
  }
  .vej header p {
    margin: 0;
  }
  .tal {
    display: grid;
    grid-template-columns: minmax(6rem, 14rem) 1fr;
    align-items: center;
    gap: 0.75rem;
    margin: 0.8rem 0 0.6rem 2.9rem;
    font-size: 0.95rem;
  }
  .spor {
    background: var(--line);
    height: 12px;
    border-radius: 4px;
  }
  .bar {
    height: 100%;
    background: var(--series-1);
    border-radius: 4px;
  }
  dl {
    display: grid;
    grid-template-columns: 10.5rem 1fr;
    gap: 0.35rem 1rem;
    margin: 0 0 0 2.9rem;
    font-size: 0.95rem;
  }
  dt {
    font-weight: 600;
  }
  dd {
    margin: 0;
  }
  @media (max-width: 640px) {
    dl,
    .tal {
      grid-template-columns: 1fr;
      margin-left: 0;
    }
    dd {
      margin-bottom: 0.4rem;
    }
  }
  .tjek li {
    margin: 0 0 0.8rem;
  }
  .tjek li span {
    display: block;
    font-size: 0.95rem;
  }
  .tjek .hvem {
    color: var(--accent);
  }
  .antagelser li {
    margin: 0.3rem 0;
  }
  .ord {
    margin-left: 0;
  }
  button {
    font: inherit;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    border: 1px solid var(--accent);
    background: var(--accent);
    color: white;
    cursor: pointer;
  }
  button.link {
    border: none;
    background: none;
    color: var(--accent);
    padding: 0;
    text-decoration: underline;
  }
  @media print {
    .udskriv,
    .flere,
    .detaljer {
      display: none;
    }
    .vej {
      break-inside: avoid;
    }
  }
</style>

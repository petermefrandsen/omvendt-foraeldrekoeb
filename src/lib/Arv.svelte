<script lang="ts">
  import { afgiftsfriGave, beregnArv, laanPlan } from './arv'
  import LinjeGraf from './LinjeGraf.svelte'
  import { kr } from './beregning'
  import Felt from './Felt.svelte'
  import { scenarie } from './scenarie.svelte'
  import { satser2026 as S } from './satser'
  import { gem } from './tilstand'

  const f = scenarie.foraeldre
  const barn = scenarie.barn
  const res = $derived(beregnArv(f, barn))
  const bedst = $derived(res.forloeb.reduce((a, b) => (b.familienIAlt > a.familienIAlt ? b : a)))
  const maks = $derived(Math.max(...res.forloeb.map((x) => Math.max(0, x.familienIAlt))) || 1)
  const maksGave = $derived(afgiftsfriGave(f, barn.harPartner))
  const plan = $derived(laanPlan(f, barn))
  const aarTekst = (x: number | null) =>
    x === null ? `mere end ${res.aar} år` : `${x.toFixed(1).replace('.', ',')} år`

  $effect(() => gem($state.snapshot(scenarie)))
</script>

<div class="layout">
  <aside class="inputs" aria-label="Forældrenes forhold">
    <p class="intro">
      Hvad har familien tilbage efter boafgift og skat, når forældrene går bort om
      <strong>{res.aar} år</strong>? Boligen, lejen, lånene og gaverne i omvendt forældrekøb hentes fra fanen Beregner.
    </p>
    <details open>
      <summary>Forældrene</summary>
      <label class="check"><input type="checkbox" bind:checked={f.par} /> To forældre (uskiftet bo giver to bundfradrag)</label>
      <div class="radio">
        <label><input type="radio" bind:group={f.harHus} value={true} /> Ejer et hus i dag</label>
        <label><input type="radio" bind:group={f.harHus} value={false} /> Har opsparingen til at købe selv</label>
      </div>
      <Felt label={f.harHus ? 'Husets værdi i dag' : 'Pris på boligen de ville købe'} bind:value={f.husvaerdi} step={25000} hjaelp={f.harHus ? undefined : 'Det samme beløb antages at være deres opsparing, som de kan investere, hvis barnet køber i stedet.'} />
      <Felt label="Restgæld i huset" bind:value={f.restgaeld} step={25000} />
      <Felt label="Opsparing (likvid formue)" bind:value={f.likvidFormue} step={10000} />
      <label class="check"><input type="checkbox" bind:checked={f.faarAeldrecheck} /> Får ældrecheck i dag</label>
      <Felt label="Afkast på opsparing efter skat" bind:value={f.afkast} enhed="%/år" step={0.5} hjaelp="Efter aktieskat og evt. lavere pensionstillæg, fordi afkastet tæller som indkomst." />
    </details>
    <details open>
      <summary>Udgifter som ejere</summary>
      <Felt label="Grundskyld" bind:value={f.grundskyld} enhed="kr./år" step={500} />
      <Felt label="Ejendomsværdiskat" bind:value={f.ejendomsvaerdiskat} enhed="kr./år" step={500} />
      <Felt label="Forsikring" bind:value={f.forsikring} enhed="kr./år" step={500} />
      <Felt label="Vedligehold" bind:value={f.vedligehold} enhed="kr./år" step={1000} />
      <Felt label="Renovation, vand m.m." bind:value={f.oevrige} enhed="kr./år" step={500} hjaelp="El og varme er udeladt, da de betales i alle tilfælde." />
    </details>
    <details open>
      <summary>Bliv boende + gaver</summary>
      <Felt label="Gaver pr. år" bind:value={f.gaverPrAar} step={5000} hjaelp={`Afgiftsfrit maks.: ${kr(maksGave)} (${f.par ? 'to forældre' : 'én forælder'}${barn.harPartner ? ' inkl. svigerbarn' : ''}).`} />
      <button class="link" onclick={() => (f.gaverPrAar = maksGave)}>Brug det afgiftsfrie maksimum</button>
      <Felt label="Rente inkl. bidrag på lån i friværdi" bind:value={f.gaveLaanRente} enhed="%" step={0.1} hjaelp="Afdragsfrit realkreditlån eller seniorlån, højst 60 % af værdien. Renterne lægges til lånet." />
    </details>
    <details open>
      <summary>Rentefrit lån til barnet</summary>
      <Felt label="Lån af overskuddet" bind:value={f.laanTilBarn} step={50000} hjaelp="Fx det, der er tilbage efter salg af det gamle hus og køb af det nye." />
      <Felt label="Barnet betaler tilbage pr. md." bind:value={f.tilbagebetalingMd} enhed="kr./md." step={500} hjaelp="Et fast tilskud til forældrenes pension." />
    </details>
    <details open>
      <summary>Omvendt forældrekøb</summary>
      {#if f.harHus}<Felt label="Salgsomkostninger, forældrenes hus" bind:value={f.salgsomkostningerPct} enhed="%" step={0.5} />{/if}
      <Felt label="Forventet boligydelse som lejer" bind:value={f.boligydelse} enhed="kr./md." step={250} hjaelp="Usikker. Brug beregneren på borger.dk." />
      <label class="check"><input type="checkbox" bind:checked={f.barnFlytterInd} /> Barnet flytter selv ind senere (parcelhusreglen)</label>
    </details>
  </aside>

  <section class="resultat" aria-live="polite">
    <div class="dom">
      <span>Mest til familien efter {res.aar} år</span>
      <strong>{bedst.navn}</strong>
      <small>{kr(bedst.familienIAlt)} efter boafgift og skat</small>
    </div>

    {#if res.advarsler.length}
      <div class="boks advarsel" role="alert">
        <ul>{#each res.advarsler as a (a)}<li>{a}</li>{/each}</ul>
      </div>
    {/if}

    <figure>
      <figcaption>Familien i alt efter {res.aar} år</figcaption>
      {#each res.forloeb as x (x.navn)}
        <div class="bar-raekke">
          <span class="bar-navn">{x.navn}</span>
          <div class="bar-spor"><div class="bar" style="width:{(Math.max(0, x.familienIAlt) / maks) * 100}%"></div></div>
          <span class="bar-tal">{kr(x.familienIAlt)}</span>
        </div>
      {/each}
    </figure>

    <div class="scroll">
      <table>
        <thead>
          <tr><th></th>{#each res.forloeb as x (x.navn)}<th>{x.navn}</th>{/each}</tr>
        </thead>
        <tbody>
          <tr><td>Forældrenes boligudgift pr. md., år 1</td>{#each res.forloeb as x (x.navn)}<td>{kr(x.boligudgiftMd)}</td>{/each}</tr>
          <tr><td>Tabt ældrecheck i alt (før skat)</td>{#each res.forloeb as x (x.navn)}<td>{kr(x.aeldrecheckTabt)}</td>{/each}</tr>
          <tr><td>Boet ved dødsfald</td>{#each res.forloeb as x (x.navn)}<td>{kr(x.boVedDoed)}</td>{/each}</tr>
          <tr><td>Boafgift (15 %)</td>{#each res.forloeb as x (x.navn)}<td>−{kr(x.boafgift)}</td>{/each}</tr>
          <tr><td>Arv efter boafgift</td>{#each res.forloeb as x (x.navn)}<td>{kr(x.arvEfterAfgift)}</td>{/each}</tr>
          <tr><td>Barnets egen gevinst</td>{#each res.forloeb as x (x.navn)}<td>{kr(x.barnetsGevinst)}</td>{/each}</tr>
          <tr class="sum"><td>Familien i alt</td>{#each res.forloeb as x (x.navn)}<td>{kr(x.familienIAlt)}</td>{/each}</tr>
        </tbody>
      </table>
    </div>

    <section class="laan">
      <h2>Rentefrit lån til barnet med månedlig tilbagebetaling</h2>
      <p class="muted">
        Forældrene køber selv og låner {kr(f.laanTilBarn)} rentefrit til barnet som anfordringslån. Barnet betaler
        {kr(f.tilbagebetalingMd)} om måneden tilbage som tilskud til deres pension og investerer resten. Sammenlignet
        med, at forældrene selv investerer pengene og hæver det samme hver måned.
      </p>
      <div class="tiles">
        <div class="tile"><span>Lånet er betalt tilbage efter</span><strong>{aarTekst(plan.aarTilIndfriet)}</strong></div>
        <div class="tile"><span>Boafgift sparet</span><strong>{kr(plan.boafgiftEgenInvestering - plan.boafgiftMedLaan)}</strong></div>
        <div class="tile"><span>Ældrecheck beholdt</span><strong>{kr(plan.aeldrecheckBeholdt - plan.aeldrecheckEgenInvestering)}</strong><small>over {res.aar} år, før skat</small></div>
        <div class="tile"><span>Familien har mere</span><strong>{kr(plan.familieMedLaan - plan.familieEgenInvestering)}</strong><small>efter {res.aar} år</small></div>
      </div>
      <LinjeGraf
        titel="Lånet og forældrenes alternativ over tid"
        serier={[
          { navn: 'Restgæld på lånet', farve: 'var(--series-1)', data: plan.aarListe.map((a) => a.restgaeld) },
          { navn: 'Egen investering', farve: 'var(--series-2)', data: plan.aarListe.map((a) => a.egenInvestering) },
          { navn: 'Barnets depot', farve: 'var(--series-3)', data: plan.aarListe.map((a) => a.barnetsDepot) },
        ]}
      />
      <ul class="punkter">
        <li>Lånet indgår i boet med restgælden, uanset hvad barnet får pengene til at vokse til. Afkastet ligger hos barnet uden boafgift.</li>
        <li>Det er et anfordringslån: forældrene kan til enhver tid kræve resten betalt tilbage, fx til pleje eller en større udgift.</li>
        <li>Skriv et gældsbrev, og betal faktisk hver måned. Om lånet tæller som likvid formue ved ældrechecken, vurderer Udbetaling Danmark konkret. Beregningen antager, at det ikke tæller.</li>
        <li>Afkastet beregnes med barnets alternative afkast fra beregneren ({String(barn.alternativtAfkast).replace('.', ',')} %) og forældrenes afkast ({String(f.afkast).replace('.', ',')} %).</li>
      </ul>
    </section>

    <div class="forklaringer">
      {#each res.forloeb as x (x.navn)}
        <div class="kort">
          <h3>{x.navn}</h3>
          <p>{x.beskrivelse}</p>
          <ul>{#each x.forklaring as l (l)}<li>{l}</li>{/each}</ul>
        </div>
      {/each}
    </div>

    <div class="boks raad">
      <h3>Det skal I vide</h3>
      <ul>
        <li>Boafgiften er 15 % af boet over {kr(S.boafgiftBundfradrag.vaerdi)} pr. dødsbo (2026). Ægtefæller arver afgiftsfrit, og sidder den længstlevende i uskiftet bo, giver det sidste dødsfald to bundfradrag.</li>
        <li>Arver barnet huset, er gevinsten skattefri, fordi barnet overtager forældrenes skattefrihed. Ejer barnet huset uden at bo der, beskattes gevinsten som kapitalindkomst.</li>
        <li>Lejeoverskud beskattes med ca. 42 %, mens forældrene ikke betaler skat af at bo i eget hus ud over ejendomsværdiskat. Det er familiens største ekstra udgift ved omvendt forældrekøb.</li>
        <li>Gaver skal være reelle overførsler, og de skal anmeldes senest 1. maj året efter. Pengene må gerne komme fra et lån.</li>
        <li>Likvid formue over {kr(S.aeldrecheckFormuegraense.vaerdi)} den 1. januar koster ældrechecken på op til {kr(S.aeldrecheck.vaerdi)} om året. Friværdi tæller ikke.</li>
        <li>Grundskylden kan betales med et pensionistlån til ca. {S.pensionistlaanRente.vaerdi.toString().replace('.', ',')} % i rente, som først forfalder ved salg. Det mindsker også boet.</li>
      </ul>
    </div>
    <p class="note">
      Forenklet model: Det antages, at begge forældre går bort efter {res.aar} år (tidshorisonten i beregneren). Skat af
      forældrenes renteindtægter og ændringer i folkepension er ikke regnet med. Tal med en advokat om testamente og arv.
    </p>
  </section>
</div>

<style>
  .layout {
    display: grid;
    grid-template-columns: 23rem minmax(0, 1fr);
    gap: 2rem;
    align-items: start;
  }
  @media (max-width: 900px) {
    .layout {
      grid-template-columns: 1fr;
    }
  }
  .intro {
    font-size: 0.88rem;
    color: var(--muted);
    margin-top: 0;
  }
  details {
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--card);
    padding: 0.5rem 0.9rem;
    margin-bottom: 0.75rem;
  }
  summary {
    font-weight: 600;
    cursor: pointer;
  }
  .radio {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    font-size: 0.9rem;
    margin: 0.5rem 0;
  }
  .check {
    display: block;
    font-size: 0.9rem;
    margin: 0.5rem 0;
  }
  button.link {
    border: none;
    background: none;
    color: var(--accent);
    padding: 0;
    text-decoration: underline;
    font: inherit;
    font-size: 0.82rem;
    cursor: pointer;
  }
  .dom {
    border: 1px solid var(--line);
    border-left: 4px solid var(--accent);
    border-radius: 8px;
    background: var(--card);
    padding: 0.8rem 1rem;
    display: flex;
    flex-direction: column;
    margin-bottom: 1rem;
  }
  .dom span,
  .dom small {
    color: var(--muted);
    font-size: 0.82rem;
  }
  .dom strong {
    font-size: 1.4rem;
  }
  figure {
    margin: 0 0 1.25rem;
  }
  figcaption {
    font-weight: 600;
    margin-bottom: 0.5rem;
  }
  .bar-raekke {
    display: grid;
    grid-template-columns: 11rem 1fr 8rem;
    align-items: center;
    gap: 0.75rem;
    margin: 0.35rem 0;
    font-size: 0.88rem;
  }
  .bar-spor {
    background: var(--line);
    border-radius: 4px;
    height: 14px;
  }
  .bar {
    background: var(--series-1);
    height: 100%;
    border-radius: 4px;
  }
  .bar-tal {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
    margin-bottom: 1.25rem;
  }
  th,
  td {
    padding: 0.35rem 0.5rem;
    border-bottom: 1px solid var(--line);
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  th:first-child,
  td:first-child {
    text-align: left;
    white-space: normal;
    padding-left: 0;
  }
  tr.sum td {
    font-weight: 700;
  }
  .forklaringer {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: 1rem;
    margin-bottom: 1.25rem;
  }
  .kort {
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--card);
    padding: 0.5rem 0.9rem;
    font-size: 0.85rem;
  }
  .kort h3 {
    font-size: 1rem;
    margin: 0.3rem 0;
  }
  .kort ul {
    padding-left: 1.1rem;
  }
  .boks {
    border-radius: 8px;
    padding: 0.5rem 1rem;
    margin: 0 0 1.25rem;
    font-size: 0.88rem;
  }
  .boks h3 {
    margin: 0.3rem 0;
    font-size: 1rem;
  }
  .boks ul {
    padding-left: 1.2rem;
  }
  .advarsel {
    background: var(--warn-bg);
    border-left: 4px solid var(--warn);
  }
  .raad {
    background: var(--card);
    border: 1px solid var(--line);
    border-left: 4px solid var(--series-3);
  }
  .laan {
    border-top: 1px solid var(--line);
    padding-top: 1rem;
    margin-bottom: 1.25rem;
  }
  .laan h2 {
    font-size: 1.2rem;
    margin: 0 0 0.3rem;
  }
  .muted {
    color: var(--muted);
    font-size: 0.88rem;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: 0.75rem;
    margin: 0.75rem 0 1rem;
  }
  .tile {
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--card);
    padding: 0.6rem 0.8rem;
    display: flex;
    flex-direction: column;
  }
  .tile span,
  .tile small {
    font-size: 0.78rem;
    color: var(--muted);
  }
  .tile strong {
    font-size: 1.2rem;
    font-variant-numeric: tabular-nums;
  }
  .punkter {
    font-size: 0.86rem;
    padding-left: 1.2rem;
  }
  .note {
    font-size: 0.78rem;
    color: var(--muted);
  }
</style>

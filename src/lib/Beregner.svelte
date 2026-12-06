<script lang="ts">
  import { beregn, gnsBidragssats, kr, standardInput, type Input } from './beregning'
  import Felt from './Felt.svelte'
  import LinjeGraf from './LinjeGraf.svelte'
  import SoejleGraf from './SoejleGraf.svelte'
  import { standardForaeldre } from './arv'
  import { scenarie } from './scenarie.svelte'
  import { delLink, gem } from './tilstand'

  const inp: Input = scenarie.barn
  const res = $derived(beregn(inp))
  const aar1 = $derived(res.aarListe[0])
  const sidste = $derived(res.aarListe.at(-1))

  $effect(() => gem($state.snapshot(scenarie)))

  let kopieret = $state(false)
  async function del() {
    const link = delLink($state.snapshot(scenarie))
    history.replaceState(null, '', link)
    try {
      await navigator.clipboard.writeText(link)
      kopieret = true
      setTimeout(() => (kopieret = false), 2500)
    } catch {
      /* linket står i adresselinjen */
    }
  }
  function nulstil() {
    Object.assign(inp, standardInput)
    Object.assign(scenarie.foraeldre, standardForaeldre)
    history.replaceState(null, '', location.pathname)
  }
  function brugDaekningsleje() {
    inp.maanedligLeje = Math.ceil(res.daekningsleje / 100) * 100
  }

  const pct = (n: number) => new Intl.NumberFormat('da-DK', { maximumFractionDigits: 1 }).format(n) + ' %'
  const md = (n: number) => kr(n / 12)
  const fortegn = (n: number) => (n >= 0 ? '+' : '−') + kr(Math.abs(n))
</script>

<div class="layout">
  <aside class="inputs" aria-label="Forudsætninger">
    <div class="knapper">
      <button onclick={del}>{kopieret ? 'Link kopieret' : 'Del scenarie'}</button>
      <button class="sekundaer" onclick={nulstil}>Nulstil</button>
      <button class="sekundaer" onclick={() => window.print()}>Udskriv</button>
    </div>

    <details open>
      <summary>Boligen</summary>
      <Felt label="Købspris" bind:value={inp.koebspris} step={25000} />
      <div class="felt-radio">
        <span>Boligtype</span>
        <label><input type="radio" bind:group={inp.boligtype} value="hus" /> Hus</label>
        <label><input type="radio" bind:group={inp.boligtype} value="lejlighed" /> Ejerlejlighed</label>
      </div>
      <Felt label="Grundskyld" bind:value={inp.grundskyld} enhed="kr./år" step={500} hjaelp="Se kommunens opkrævning eller vurderingsportalen." />
      <Felt label="Forsikring" bind:value={inp.forsikring} enhed="kr./år" step={500} />
      <Felt label="Renovation, vand, ejerforening m.m." bind:value={inp.oevrigeUdgifter} enhed="kr./år" step={500} />
      <Felt label="Vedligehold" bind:value={inp.vedligehold} enhed="kr./år" step={1000} />
      <Felt label="Revisor/regnskab" bind:value={inp.revisor} enhed="kr./år" step={500} />
      <Felt label="Advokat, gebyrer, kurtage" bind:value={inp.andreKoebsomkostninger} step={1000} hjaelp="Tinglysningsafgift beregnes automatisk." />
    </details>

    <details open>
      <summary>Leje</summary>
      <Felt label="Markedsleje" bind:value={inp.markedsleje} enhed="kr./md." step={250} hjaelp="Hvad en fremmed lejer ville betale. I beskattes mindst af den." />
      <Felt label="Aftalt leje" bind:value={inp.maanedligLeje} enhed="kr./md." step={250} />
      <button class="link" onclick={brugDaekningsleje}>Sæt aftalt leje til dækningslejen ({kr(res.daekningsleje)}/md.)</button>
    </details>

    <details open>
      <summary>Finansiering</summary>
      <Felt label="Egne midler" bind:value={inp.egneMidler} step={10000} hjaelp="Opsparing og allerede modtagne gaver. Mindst 5 % af prisen." />
      <Felt label="Rentefrit lån fra forældrene" bind:value={inp.foraeldrelaan} step={10000} hjaelp="Anfordringslån med gældsbrev, fx af friværdien fra forældrenes salg." />
      <Felt label="Realkredit" bind:value={inp.realkreditAndel} enhed="%" step={5} max={80} />
      <Felt label="Realkreditrente" bind:value={inp.realkreditRente} enhed="%" step={0.1} />
      <Felt label="Bidrag, del af lån 0–40 %" bind:value={inp.bidrag0_40} enhed="%" step={0.05} />
      <Felt label="Bidrag, del af lån 40–60 %" bind:value={inp.bidrag40_60} enhed="%" step={0.05} />
      <Felt label="Bidrag, del af lån 60–80 %" bind:value={inp.bidrag60_80} enhed="%" step={0.05} hjaelp={`Standard: Totalkredit, fast rente, 1.7.2026. Gennemsnit i år 1: ${gnsBidragssats(inp, res.realkreditLaan).toFixed(2).replace('.', ',')} %. Udlejningsboliger kan få et højere bidrag.`} />
      <button class="link" onclick={() => (inp.realkreditAndel = 60)}>Sæt realkredit til 60 %</button>
      <Felt label="Løbetid realkredit" bind:value={inp.realkreditLoebetid} enhed="år" step={1} min={10} max={30} />
      <Felt label="Afdragsfrie år" bind:value={inp.afdragsfriAar} enhed="år" step={1} max={30} hjaelp="Op til 10 år over 60 % belåning, op til 30 år ved højst 60 %. Tillæg for afdragsfrihed: 0 / 0,02 / 0,65 % pr. interval." />
      <Felt label="Bankrente" bind:value={inp.bankRente} enhed="%" step={0.1} />
      <Felt label="Løbetid banklån" bind:value={inp.bankLoebetid} enhed="år" step={1} min={1} max={30} />
    </details>

    <details open>
      <summary>Gaver fra forældrene</summary>
      <div class="felt-radio">
        <span>Forældre der giver</span>
        {#each [0, 1, 2] as n (n)}<label><input type="radio" bind:group={inp.antalGivere} value={n} /> {n}</label>{/each}
      </div>
      <Felt label="Antal år med gaver" bind:value={inp.gaveAar} enhed="år" step={1} max={40} hjaelp="Typisk de første år, til lånene er bragt ned. Derefter skal lejen bære." />
      <div class="felt-radio">
        <span>Gaverne afdrager</span>
        <label><input type="radio" bind:group={inp.gaverTil} value="bank" /> Banklån først</label>
        <label><input type="radio" bind:group={inp.gaverTil} value="foraeldrelaan" /> Forældrelån først</label>
      </div>
    </details>

    <details open>
      <summary>Husstanden</summary>
      <label class="check"><input type="checkbox" bind:checked={inp.harPartner} /> Barnet køber sammen med en partner</label>
      {#if inp.harPartner}
        <label class="check"><input type="checkbox" bind:checked={inp.gift} /> Gift eller registreret partnerskab</label>
        <Felt label="Barnets ejerandel" bind:value={inp.barnetsEjerandel} enhed="%" step={5} max={100} />
      {/if}
      <Felt label="Barnets løn efter AM-bidrag" bind:value={inp.indkomstBarn} enhed="kr./år" step={10000} />
      {#if inp.harPartner}
        <Felt label="Partnerens løn efter AM-bidrag" bind:value={inp.indkomstPartner} enhed="kr./år" step={10000} />
      {/if}
      <Felt label="Kommuneskat inkl. kirkeskat" bind:value={inp.kommuneskat} enhed="%" step={0.1} />
    </details>

    <details>
      <summary>Forudsætninger</summary>
      <Felt label="Tidshorisont" bind:value={inp.horisont} enhed="år" step={1} min={1} max={40} />
      <Felt label="Prisstigning på boligen" bind:value={inp.aarligPrisstigning} enhed="%/år" step={0.5} min={-10} />
      <Felt label="Lejestigning" bind:value={inp.aarligLejestigning} enhed="%/år" step={0.5} min={-10} />
      <Felt label="Stigning i udgifter" bind:value={inp.aarligOmkostningsstigning} enhed="%/år" step={0.5} min={-10} />
      <Felt label="Salgsomkostninger" bind:value={inp.salgsomkostningerPct} enhed="%" step={0.5} />
      <Felt label="Alternativt afkast efter skat" bind:value={inp.alternativtAfkast} enhed="%/år" step={0.5} min={-10} hjaelp="Hvis de samme penge i stedet blev investeret." />
    </details>
  </aside>

  <section class="resultat" aria-live="polite">
    <div class="tiles">
      <div class="tile">
        <span>{aar1.likviditet >= 0 ? 'Overskud' : 'Egenbetaling'} pr. md., år 1</span>
        <strong>{kr(Math.abs(aar1.likviditet) / 12)}</strong>
        <small>efter skat, renter og afdrag</small>
      </div>
      <div class="tile">
        <span>Leje der dækker alt</span>
        <strong>{kr(res.daekningsleje)}</strong>
        <small>pr. md. i år 1 (markedsleje {kr(inp.markedsleje)})</small>
      </div>
      <div class="tile">
        <span>Formue efter {inp.horisont} år</span>
        <strong>{kr(res.nettoformue)}</strong>
        <small>efter salg, avanceskat og indfrielse</small>
      </div>
      <div class="tile">
        <span>Afkast på egne penge</span>
        <strong>{res.irr === null ? '–' : pct(res.irr * 100)}</strong>
        <small>pr. år (IRR), gaver ikke medregnet</small>
      </div>
    </div>

    {#if res.advarsler.length}
      <div class="boks advarsel" role="alert">
        <h3>⚠ Advarsler</h3>
        <ul>{#each res.advarsler as a (a)}<li>{a}</li>{/each}</ul>
      </div>
    {/if}

    <div class="to">
      <div>
        <h3>Køb og finansiering</h3>
        <table>
          <tbody>
            <tr><td>Købspris</td><td>{kr(inp.koebspris)}</td></tr>
            <tr><td>Tinglysningsafgift</td><td>{kr(res.tinglysning)}</td></tr>
            <tr><td>Andre købsomkostninger</td><td>{kr(inp.andreKoebsomkostninger)}</td></tr>
            <tr class="sum"><td>Samlet behov</td><td>{kr(res.finansieringsbehov)}</td></tr>
            <tr><td>Realkreditlån</td><td>{kr(res.realkreditLaan)}</td></tr>
            <tr><td>Banklån</td><td>{kr(res.bankLaan)}</td></tr>
            <tr><td>Rentefrit lån fra forældre</td><td>{kr(inp.foraeldrelaan)}</td></tr>
            <tr><td>Egne midler ({pct(res.egneMidlerPct)})</td><td>{kr(inp.egneMidler)}</td></tr>
            <tr><td>Gæld i forhold til bruttoindkomst</td><td>{res.gaeldsfaktor.toFixed(1).replace('.', ',')} ×</td></tr>
          </tbody>
        </table>
      </div>
      <div>
        <h3>Månedsbudget, år 1</h3>
        <table>
          <tbody>
            <tr><td>Husleje fra forældrene</td><td>{fortegn(aar1.leje / 12)}</td></tr>
            <tr><td>Grundskyld, forsikring, drift, vedligehold</td><td>{fortegn(-aar1.drift / 12)}</td></tr>
            <tr><td>Skat af lejeoverskud (personlig indkomst)</td><td>{fortegn(-aar1.skatAfOverskud / 12)}</td></tr>
            <tr><td>Renter og bidrag</td><td>{fortegn(-aar1.renter / 12)}</td></tr>
            <tr><td>Rentefradrag (kapitalindkomst)</td><td>{fortegn(aar1.rentefradrag / 12)}</td></tr>
            <tr><td>Afdrag</td><td>{fortegn(-aar1.afdrag / 12)}</td></tr>
            <tr class="sum"><td>Resultat for husstanden</td><td>{fortegn(aar1.likviditet / 12)}</td></tr>
            {#if aar1.gaver > 0}
              <tr><td>Gaver fra forældre (ekstra afdrag)</td><td>{md(aar1.gaver)}</td></tr>
            {/if}
          </tbody>
        </table>
        <p class="note">Afdrag er opsparing i boligen, ikke en udgift. Ejendomsværdiskat betales ikke, når boligen er udlejet.</p>
      </div>
    </div>

    {#if sidste}
      <LinjeGraf
        titel="Boligværdi, gæld og egenkapital"
        serier={[
          { navn: 'Boligværdi', farve: 'var(--series-1)', data: res.aarListe.map((a) => a.boligvaerdi) },
          { navn: 'Gæld i alt', farve: 'var(--series-2)', data: res.aarListe.map((a) => a.realkreditGaeld + a.bankGaeld + a.foraeldrelaan) },
          { navn: 'Egenkapital', farve: 'var(--series-3)', data: res.aarListe.map((a) => a.egenkapital) },
        ]}
      />
      <SoejleGraf titel="Husstandens resultat pr. år (negativ = egenbetaling)" data={res.aarListe.map((a) => a.likviditet)} />

      <div class="to">
        <div>
          <h3>Ved salg efter {inp.horisont} år</h3>
          <table>
            <tbody>
              <tr><td>Salgspris</td><td>{kr(res.salgspris)}</td></tr>
              <tr><td>Skattepligtig avance</td><td>{kr(Math.max(0, res.avance))}</td></tr>
              <tr><td>Avanceskat (parcelhusreglen gælder ikke)</td><td>{fortegn(-res.avanceskat)}</td></tr>
              <tr><td>Restgæld inkl. forældrelån</td><td>{fortegn(-(sidste.realkreditGaeld + sidste.bankGaeld + sidste.foraeldrelaan))}</td></tr>
              <tr class="sum"><td>Nettoformue</td><td>{kr(res.nettoformue)}</td></tr>
            </tbody>
          </table>
          {#if res.avance < 0}<p class="note">Tab kan kun modregnes i gevinst ved salg af anden fast ejendom.</p>{/if}
        </div>
        <div>
          <h3>Sammenligning</h3>
          <table>
            <tbody>
              <tr><td>Husstandens egne penge i alt</td><td>{kr(res.egenbetaling)}</td></tr>
              <tr><td>Gaver fra forældrene i alt</td><td>{kr(res.samledeGaver)}</td></tr>
              <tr><td>Formue med omvendt forældrekøb</td><td>{kr(res.nettoformue + res.opsparetOverskud)}</td></tr>
              <tr><td>Hvis egne penge var investeret ({pct(inp.alternativtAfkast)})</td><td>{kr(res.alternativFormue)}</td></tr>
              <tr class="sum"><td>Forskel</td><td>{fortegn(res.nettoformue + res.opsparetOverskud - res.alternativFormue)}</td></tr>
            </tbody>
          </table>
          <p class="note">Formuen inkluderer år med overskud, opsparet med samme afkast. Gaverne indgår i formuen med forældrekøbet, men ikke i alternativet, fordi de også kunne gives uden et køb.</p>
        </div>
      </div>
    {/if}

    <div class="boks raad">
      <h3>Gode råd til jeres situation</h3>
      <ul>{#each res.raad as r (r)}<li>{r}</li>{/each}</ul>
    </div>

    <details class="tabel">
      <summary>Vis år for år</summary>
      <div class="scroll">
        <table class="aar">
          <thead>
            <tr>
              <th>År</th><th>Leje</th><th>Drift</th><th>Skat af overskud</th><th>Renter</th><th>Rentefradrag</th><th>Afdrag</th><th>Resultat</th><th>Gaver</th><th>Gæld</th><th>Boligværdi</th><th>Egenkapital</th>
            </tr>
          </thead>
          <tbody>
            {#each res.aarListe as a (a.aar)}
              <tr>
                <td>{a.aar}</td><td>{kr(a.leje)}</td><td>{kr(a.drift)}</td><td>{kr(a.skatAfOverskud)}</td><td>{kr(a.renter)}</td><td>{kr(a.rentefradrag)}</td><td>{kr(a.afdrag)}</td><td>{kr(a.likviditet)}</td><td>{kr(a.gaver)}</td><td>{kr(a.realkreditGaeld + a.bankGaeld + a.foraeldrelaan)}</td><td>{kr(a.boligvaerdi)}</td><td>{kr(a.egenkapital)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>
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
  .inputs {
    position: sticky;
    top: 0.5rem;
    max-height: calc(100vh - 1rem);
    overflow-y: auto;
    padding-right: 0.5rem;
  }
  @media (max-width: 900px) {
    .inputs {
      position: static;
      max-height: none;
    }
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
  .felt-radio {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 0.8rem;
    font-size: 0.9rem;
    margin: 0.5rem 0;
  }
  .felt-radio span {
    flex-basis: 100%;
  }
  .check {
    display: block;
    font-size: 0.9rem;
    margin: 0.5rem 0;
  }
  .knapper {
    display: flex;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }
  button {
    font: inherit;
    font-size: 0.85rem;
    padding: 0.4rem 0.8rem;
    border-radius: 6px;
    border: 1px solid var(--accent);
    background: var(--accent);
    color: white;
    cursor: pointer;
  }
  button.sekundaer {
    background: transparent;
    color: var(--accent);
  }
  button.link {
    border: none;
    background: none;
    color: var(--accent);
    padding: 0;
    text-decoration: underline;
    font-size: 0.82rem;
    text-align: left;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: 0.75rem;
    margin-bottom: 1rem;
  }
  .tile {
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--card);
    padding: 0.75rem 0.9rem;
    display: flex;
    flex-direction: column;
  }
  .tile span {
    font-size: 0.8rem;
    color: var(--muted);
  }
  .tile strong {
    font-size: 1.35rem;
    font-variant-numeric: tabular-nums;
  }
  .tile small {
    font-size: 0.75rem;
    color: var(--muted);
  }
  .boks {
    border-radius: 8px;
    padding: 0.5rem 1rem;
    margin: 0 0 1.25rem;
  }
  .boks h3 {
    margin: 0.3rem 0;
    font-size: 1rem;
  }
  .boks ul {
    margin: 0.3rem 0;
    padding-left: 1.2rem;
    font-size: 0.9rem;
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
  .to {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
    gap: 1.5rem;
    margin-bottom: 1rem;
  }
  h3 {
    font-size: 1.05rem;
    margin: 0 0 0.4rem;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
  }
  td {
    padding: 0.28rem 0;
    border-bottom: 1px solid var(--line);
  }
  td:last-child {
    text-align: right;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    padding-left: 0.5rem;
  }
  tr.sum td {
    font-weight: 700;
  }
  .note {
    font-size: 0.78rem;
    color: var(--muted);
  }
  .tabel {
    background: transparent;
  }
  .scroll {
    overflow-x: auto;
  }
  table.aar th,
  table.aar td {
    text-align: right;
    padding: 0.25rem 0.5rem;
    white-space: nowrap;
    font-size: 0.78rem;
  }
  @media print {
    .knapper,
    button.link {
      display: none;
    }
    .layout {
      grid-template-columns: 1fr;
    }
    .inputs {
      position: static;
      max-height: none;
    }
  }
</style>

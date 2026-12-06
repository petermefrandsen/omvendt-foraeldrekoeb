<script lang="ts">
  import { beregn, standardInput, type Input } from './beregning'

  let inp: Input = $state({ ...standardInput })
  const res = $derived(beregn(inp))
  const aar1 = $derived(res.aarListe[0])

  const kr = (n: number) =>
    new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' kr.'
  const pct = (n: number) => new Intl.NumberFormat('da-DK', { maximumFractionDigits: 1 }).format(n * 100) + ' %'
</script>

<div class="proto">
  <div class="inputs">
    <fieldset>
      <legend>Bolig og leje</legend>
      <label>Markedsværdi <input type="number" step="50000" bind:value={inp.markedsvaerdi} /></label>
      <label>Købspris <input type="number" step="50000" bind:value={inp.koebspris} /></label>
      <label>Månedlig leje <input type="number" step="500" bind:value={inp.maanedligLeje} /></label>
      <label>Grundskyld pr. år <input type="number" step="500" bind:value={inp.grundskyld} /></label>
      <label>Forsikring og drift pr. år <input type="number" step="1000" bind:value={inp.forsikringOgDrift} /></label>
      <label>Vedligehold pr. år <input type="number" step="1000" bind:value={inp.vedligehold} /></label>
      <label>Prisstigning % pr. år <input type="number" step="0.5" bind:value={inp.aarligPrisstigning} /></label>
    </fieldset>
    <fieldset>
      <legend>Finansiering</legend>
      <label>Realkredit % af pris <input type="number" min="0" max="80" bind:value={inp.realkreditAndel} /></label>
      <label>Realkreditrente inkl. bidrag % <input type="number" step="0.1" bind:value={inp.realkreditRente} /></label>
      <label>Afdragsfri år <input type="number" min="0" max="10" bind:value={inp.realkreditAfdragsfriAar} /></label>
      <label>Bankrente % <input type="number" step="0.1" bind:value={inp.bankRente} /></label>
      <label>Rentefrit gældsbrev fra forældre <input type="number" step="25000" bind:value={inp.gaeldsbrevForaeldre} /></label>
      <label>Barnets egen opsparing <input type="number" step="25000" bind:value={inp.egenOpsparing} /></label>
    </fieldset>
    <fieldset>
      <legend>Gaver og skat</legend>
      <label
        >Antal forældre der giver
        <select bind:value={inp.antalGivere}>
          <option value={1}>1</option>
          <option value={2}>2</option>
        </select>
      </label>
      <label class="check"><input type="checkbox" bind:checked={inp.medSvigerbarn} /> Gaver også til svigerbarn</label>
      <label>Barnets løn efter AM-bidrag <input type="number" step="10000" bind:value={inp.barnetsPersonligeIndkomst} /></label>
      <label>Kommuneskat % <input type="number" step="0.1" bind:value={inp.kommuneskat} /></label>
      <label>Tidshorisont (år) <input type="number" min="1" max="40" bind:value={inp.aar} /></label>
    </fieldset>
  </div>

  <div class="output">
    {#if res.advarsler.length}
      <ul class="advarsler">
        {#each res.advarsler as a (a)}<li>{a}</li>{/each}
      </ul>
    {/if}

    <h4>Køb og finansiering</h4>
    <table>
      <tbody>
        <tr><td>Købsomkostninger (tinglysning m.m.)</td><td>{kr(res.koebsomkostninger)}</td></tr>
        <tr><td>Realkreditlån</td><td>{kr(res.realkreditLaan)}</td></tr>
        <tr><td>Banklån (resten)</td><td>{kr(res.bankLaan)}</td></tr>
        <tr><td>Egen udbetaling</td><td>{res.udbetalingPct.toFixed(1).replace('.', ',')} %</td></tr>
        <tr><td>Afgiftsfri gave pr. år</td><td>{kr(res.aarligeGaver)}</td></tr>
      </tbody>
    </table>

    <h4>År 1, pr. måned</h4>
    <table>
      <tbody>
        <tr><td>Leje fra forældre</td><td>{kr(aar1.leje / 12)}</td></tr>
        <tr><td>Drift og grundskyld</td><td>−{kr(aar1.drift / 12)}</td></tr>
        <tr><td>Skat af overskud (personlig indkomst)</td><td>−{kr(aar1.skatAfOverskud / 12)}</td></tr>
        <tr><td>Renter og bidrag</td><td>−{kr(aar1.renter / 12)}</td></tr>
        <tr><td>Rentefradrag</td><td>+{kr(aar1.rentefradrag / 12)}</td></tr>
        <tr><td>Afdrag (opsparing)</td><td>−{kr(aar1.afdrag / 12)}</td></tr>
        <tr class="sum"><td>Likviditet for barnet</td><td>{kr(aar1.likviditet / 12)}</td></tr>
      </tbody>
    </table>

    <h4>Efter {inp.aar} år, ved salg</h4>
    <table>
      <tbody>
        <tr><td>Boligværdi</td><td>{kr(res.aarListe.at(-1)!.boligvaerdi)}</td></tr>
        <tr><td>Skattepligtig avance</td><td>{kr(res.avance)}</td></tr>
        <tr><td>Skat af avance (parcelhusreglen gælder ikke)</td><td>−{kr(res.avanceskat)}</td></tr>
        <tr class="sum"><td>Barnets nettoformue efter salg og indfrielse</td><td>{kr(res.nettoformueVedSalg)}</td></tr>
        <tr><td>Afkast pr. år på barnets egne penge (IRR)</td><td>{res.irr === null ? '–' : pct(res.irr)}</td></tr>
      </tbody>
    </table>
    <p class="note">
      Negativ likviditet er barnets egen månedlige indbetaling. Gaverne fra forældrene bruges til ekstra afdrag og
      tæller ikke som barnets egne penge i afkastet. Avanceskat er regnet som en fast sats ({inp.avanceSkattesats} %).
    </p>
  </div>
</div>

<details>
  <summary>Vis år for år</summary>
  <div class="scroll">
    <table class="aar">
      <thead>
        <tr>
          <th>År</th><th>Leje</th><th>Drift</th><th>Skat overskud</th><th>Renter</th><th>Fradrag</th><th>Afdrag</th
          ><th>Likviditet</th><th>Gaver</th><th>Gæld i alt</th><th>Egenkapital</th>
        </tr>
      </thead>
      <tbody>
        {#each res.aarListe as a (a.aar)}
          <tr>
            <td>{a.aar}</td><td>{kr(a.leje)}</td><td>{kr(a.drift)}</td><td>{kr(a.skatAfOverskud)}</td><td
              >{kr(a.renter)}</td
            ><td>{kr(a.rentefradrag)}</td><td>{kr(a.afdrag)}</td><td>{kr(a.likviditet)}</td><td>{kr(a.gaver)}</td><td
              >{kr(a.realkreditGaeld + a.bankGaeld + a.gaeldsbrev)}</td
            ><td>{kr(a.egenkapital)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</details>

<style>
  .proto {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.5rem;
  }
  @media (max-width: 800px) {
    .proto {
      grid-template-columns: 1fr;
    }
  }
  fieldset {
    border: 1px solid var(--line);
    border-radius: 8px;
    margin: 0 0 1rem;
    padding: 0.75rem 1rem;
  }
  legend {
    font-weight: 600;
    padding: 0 0.3rem;
  }
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    font-size: 0.9rem;
    margin: 0.35rem 0;
  }
  label.check {
    justify-content: flex-start;
  }
  input[type='number'],
  select {
    width: 9rem;
    text-align: right;
    font: inherit;
    padding: 0.2rem 0.4rem;
    border: 1px solid var(--line);
    border-radius: 4px;
    background: var(--bg);
    color: var(--fg);
  }
  h4 {
    margin: 0.5rem 0 0.3rem;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }
  td {
    padding: 0.25rem 0;
    border-bottom: 1px solid var(--line);
  }
  td:last-child {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  tr.sum td {
    font-weight: 700;
  }
  .advarsler {
    background: var(--warn-bg);
    border-left: 4px solid var(--warn);
    padding: 0.5rem 0.5rem 0.5rem 1.6rem;
    margin: 0 0 1rem;
    font-size: 0.9rem;
  }
  .note {
    font-size: 0.8rem;
    color: var(--muted);
  }
  details {
    margin-top: 1rem;
  }
  .scroll {
    overflow-x: auto;
  }
  table.aar th,
  table.aar td {
    text-align: right;
    padding: 0.25rem 0.5rem;
    white-space: nowrap;
    font-size: 0.8rem;
  }
</style>

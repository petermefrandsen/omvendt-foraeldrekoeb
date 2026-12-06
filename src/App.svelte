<script lang="ts">
  import Prototype from './lib/Prototype.svelte'
  import { satser2026, type Sats } from './lib/satser'

  const fmt = (v: number, enhed: string) =>
    enhed === 'kr' || enhed === 'kr/md'
      ? new Intl.NumberFormat('da-DK').format(v) + (enhed === 'kr/md' ? ' kr./md.' : ' kr.')
      : new Intl.NumberFormat('da-DK').format(v) + ' ' + enhed

  const sektioner = [
    ['kort', 'Kort fortalt'],
    ['hvad', 'Hvad er omvendt forældrekøb?'],
    ['regler', 'Reglerne'],
    ['model', 'Beregningsmodel'],
    ['prototype', 'Prøv modellen'],
    ['funktioner', 'Funktioner i appen'],
    ['arkitektur', 'Arkitektur'],
    ['plan', 'Plan'],
    ['spoergsmaal', 'Åbne spørgsmål'],
    ['kilder', 'Kilder'],
  ]
</script>

<header>
  <p class="eyebrow">Forslag · december 2026</p>
  <h1>Omvendt forældrekøb – kan det betale sig?</h1>
  <p class="lead">
    Forslag til en dansk web-app, der regner business casen igennem, når et barn køber det hus, forældrene bor
    i, og lejer det ud til dem. Bygget med Svelte 5, TypeScript og Vite, og udgivet på GitHub Pages.
  </p>
  <nav>
    {#each sektioner as [id, navn] (id)}<a href="#{id}">{navn}</a>{/each}
  </nav>
</header>

<main>
  <section id="kort">
    <h2>Kort fortalt</h2>
    <ul>
      <li>
        Appen samler <strong>køb, finansiering, gaver, udlejningsskat og salg</strong> i én beregning og viser
        barnets månedlige likviditet, formueopbygning og afkast over tid, samt hvad forældrene får ud af det.
      </li>
      <li>
        Den centrale skattemæssige pointe: <strong>lejeoverskuddet beskattes som personlig indkomst</strong> (ca.
        42 % eller mere), mens <strong>renter kun fradrages som kapitalindkomst</strong> (ca. 33 % op til 50.000 kr.,
        derefter ca. 25 %). Den skævhed afgør ofte, om casen hænger sammen.
      </li>
      <li>
        Barnet betaler <strong>ikke ejendomsværdiskat</strong>, men skal betale <strong>skat af avancen</strong> ved
        salg, fordi parcelhusreglen ikke gælder, når man ikke selv bor i boligen.
      </li>
      <li>
        Forældrene kan hver give <strong>80.600 kr. afgiftsfrit pr. år</strong> (2026) til barnet og 28.200 kr. til
        et svigerbarn. Typisk bruges gaverne til at nedbringe et rentefrit gældsbrev, som forældrene har givet i
        handlen.
      </li>
      <li>
        Første version er en ren browser-app uden server. Alle satser ligger i én fil med kildehenvisning, så de
        kan opdateres hvert år.
      </li>
    </ul>
  </section>

  <section id="hvad">
    <h2>Hvad er omvendt forældrekøb?</h2>
    <p>
      Ved et almindeligt forældrekøb køber forældrene en bolig og lejer den ud til barnet. Ved et
      <em>omvendt</em> forældrekøb er det barnet, der ejer, og forældrene der lejer. Appen skal kunne regne på to
      varianter:
    </p>
    <div class="cards">
      <div class="card">
        <h3>A. Forældrene sælger deres hus til barnet</h3>
        <p>
          Forældrene bliver boende som lejere. Deres gevinst ved salget er skattefri efter parcelhusreglen, de
          frigør friværdi, og de kan eventuelt få boligydelse som lejere. Prisen kan fastsættes inden for
          15 %-reglen, og en del af købesummen kan stå som rentefrit gældsbrev til forældrene.
        </p>
      </div>
      <div class="card">
        <h3>B. Barnet køber en ny bolig til forældrene</h3>
        <p>
          Forældrene sælger på det frie marked og flytter i en (ofte mindre) bolig, som barnet køber. Forældrene
          kan låne barnet friværdien som rentefrit lån og give årlige gaver.
        </p>
      </div>
    </div>
    <p>
      I begge tilfælde skal lejen være markedsleje, der skal være en rigtig lejekontrakt, og barnet skal føre
      regnskab for udlejningen.
    </p>
  </section>

  <section id="regler">
    <h2>Reglerne appen bygger på</h2>

    <h3>Gaver fra forældre</h3>
    <ul>
      <li>
        Hver forælder kan give 80.600 kr. afgiftsfrit til hvert barn i 2026 og 28.200 kr. til et svigerbarn.
        Over beløbet betales 15 % gaveafgift. Gaver anmeldes senest 1. maj året efter.
        <a href="https://skat.dk/borger/gaver-gevinster-og-legater/gaver-saa-meget-maa-du-give">skat.dk</a>
      </li>
      <li>
        Gaverne skal være reelle overførsler. Et gældsbrev må ikke på forhånd love, at gælden nedskrives med en
        gave hvert år. Barnet modtager gaven og afdrager derefter selv ekstraordinært.
        <a href="https://www.bolius.dk/omvendt-foraeldrekoeb-fordele-og-risici-42805">Bolius</a>
      </li>
      <li>
        Sælges boligen under markedsværdi, er forskellen en gave ("gave i handel"), som tæller med i årets
        afgiftsfrie beløb.
        <a href="https://skat.dk/borger/bolig-og-ejendomme/koeb-af-bolig/foraeldrekoeb">skat.dk</a>
      </li>
    </ul>

    <h3>Pris og 15 %-reglen</h3>
    <ul>
      <li>
        Efter værdiansættelsescirkulæret fra 1982 skal Skattestyrelsen som udgangspunkt acceptere en pris, der
        ligger højst 15 % fra den offentlige ejendomsvurdering. Højesteret har bekræftet reglen.
        <a href="https://www.lovguiden.dk/praksisoversigt/skatteret-vaerdiansaettelse">Lovguiden</a>
      </li>
      <li class="warn">
        Pas på: Med de nye ejendomsvurderinger, lovændringer i 2025 og en landsretsdom fra januar 2026 er reglen
        mere usikker. Appen viser derfor både "pris" og "markedsværdi" og advarer, når forskellen er stor.
      </li>
      <li>
        En lav pris er ikke kun en fordel: barnets anskaffelsessum bliver lavere, så avanceskatten ved et senere
        salg bliver højere. <a href="https://www.bdo.dk/da-dk/faglig-info/depechen/depechen-artikler-2021/skat-ved-omvendte-foraldrekob">BDO</a>
      </li>
    </ul>

    <h3>Lån</h3>
    <ul>
      <li>
        Mindst 5 % af købsprisen skal være egne midler. Gaver tæller med, men et lån fra forældrene gør det
        typisk ikke. <a href="https://www.nordea.com/da/nyhed/hvilke-regler-skal-opfyldes-for-at-faa-et-boliglaan">Nordea</a>
      </li>
      <li>Realkredit kan maks. udgøre 80 % af værdien for en helårsbolig. Resten dækkes af banklån, gældsbrev til forældrene og egne midler.</li>
      <li>
        Er gælden over 4 gange husstandens indkomst og belåningen over 60 %, må man kun vælge fast rente eller F5
        med afdrag. Kreditvurderingen sker ud fra et 30-årigt fastforrentet lån.
      </li>
      <li>
        Mange realkreditinstitutter prissætter udlejningsboliger som "investering" med højere bidrag. Appen lader
        brugeren indtaste rente og bidrag selv.
      </li>
      <li>
        Tinglysning: skøde 1.850 kr. + 0,6 % af prisen, pant 1.825 kr. + 1,25 % af lånet (sats sænket 1.1.2026).
        <a href="https://skat.dk/erhverv/afgifter-paa-varer-og-ydelser-punktafgifter/nyhedsbrev-afgifter/tinglysningsafgift-ny-afgiftssats-pr-1-januar-2026">skat.dk</a>
      </li>
    </ul>

    <h3>Skat af udlejningen</h3>
    <ul>
      <li>
        Udlejning til forældre behandles som udlejning af fast ejendom. Barnet beskattes af markedslejen, også hvis
        lejen er lavere. Forskellen er en gave til forældrene.
        <a href="https://skat.dk/borger/bolig-og-ejendomme/koeb-af-bolig/foraeldrekoeb">skat.dk</a>
      </li>
      <li>Barnet betaler <strong>ikke ejendomsværdiskat</strong> af en bolig, der udlejes. Grundskyld betales og kan fradrages i regnskabet.</li>
      <li>
        Fradrag: grundskyld, forsikring, renovation, revisor, vedligehold. Ikke forbedringer. I de første 3 år kan
        man fradrage vedligehold og forbedringer op til 35 % af årslejen for et hus (25 % for ejerlejlighed).
      </li>
      <li>
        Standard er "almindelige regler": overskud før renter er personlig indkomst med AM-bidrag, renter
        fradrages som kapitalindkomst. Virksomhedsordningen og kapitalafkastordningen giver sjældent noget ved
        familieudlejning siden 2021 (rentekorrektion og at købesummen ikke indgår).
      </li>
      <li>
        Bundfradraget på 1⅓ % af ejendomsværdien gælder kun, når man selv bor i boligen. Det gælder ikke her.
        <a href="https://skat.dk/udlejning">skat.dk</a>
      </li>
      <li>
        Skat 2026: AM-bidrag 8 %, bundskat 12,01 %, mellemskat 7,5 % over 641.200 kr., topskat 7,5 % over 777.900 kr.
        <a href="https://skat.dk/hjaelp/bundskat-mellemskat-topskat-og-toptopskat">skat.dk</a>
      </li>
    </ul>

    <h3>Salg</h3>
    <ul>
      <li>
        Avancen beskattes efter ejendomsavancebeskatningsloven. Anskaffelsessummen tillægges 10.000 kr. pr. ejerår
        samt dokumenterede forbedringer. Tab kan kun modregnes i gevinst på anden fast ejendom.
      </li>
      <li>Parcelhusreglen gælder ikke for barnet, fordi barnet ikke selv har boet i boligen.</li>
    </ul>

    <h3>Forældrenes side</h3>
    <ul>
      <li>Gevinst ved salg af eget hus er skattefri efter parcelhusreglen.</li>
      <li>Som lejere har de lejelovens beskyttelse og kan søge boligydelse (maks. 5.113 kr./md. i 2027 for folkepensionister, afhænger af indkomst, formue og areal). Om leje fra eget barn godkendes, skal afklares med Udbetaling Danmark.</li>
      <li>De sparer ejendomsværdiskat, vedligehold og forsikring, men betaler husleje.</li>
      <li>Værdi overført via gaver og gave i handel er ude af boet, så der spares boafgift på 15 % af den del.</li>
    </ul>

    <h3>Satser 2026 i appen</h3>
    <div class="scroll">
      <table class="satser">
        <thead><tr><th>Sats</th><th>Værdi</th><th>Kilde</th></tr></thead>
        <tbody>
          {#each Object.values(satser2026) as Sats[] as s (s.navn)}
            <tr>
              <td>{s.navn}{#if s.note}<br /><small>{s.note}</small>{/if}</td>
              <td class="num">{fmt(s.vaerdi, s.enhed)}{#if s.verificeres}<br /><small class="tag">verificeres</small>{/if}</td>
              <td><a href={s.kildeUrl}>{s.kilde}</a></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section id="model">
    <h2>Beregningsmodel</h2>
    <p>Modellen kører år for år over en valgt tidshorisont. For hvert år:</p>
    <ol>
      <li><strong>Leje</strong> = markedsleje × 12, fremskrevet med lejestigning.</li>
      <li><strong>Drift</strong> = grundskyld + forsikring + renovation + revisor + vedligehold.</li>
      <li><strong>Overskud før renter</strong> = leje − drift. Beskattes som personlig indkomst oven i barnets løn (AM-bidrag, kommuneskat, bundskat, evt. mellem- og topskat).</li>
      <li><strong>Renter</strong> på realkredit (inkl. bidrag) og banklån. Fradrag ca. 33 % op til 50.000 kr. (100.000 kr. for par), derefter ca. 25 %.</li>
      <li><strong>Afdrag</strong> efter annuitetsprincippet, med mulighed for afdragsfrihed.</li>
      <li><strong>Gaver</strong> fra forældrene bruges til ekstra afdrag på gældsbrev eller banklån.</li>
      <li><strong>Likviditet</strong> = leje − drift − skat af overskud − renter + rentefradrag − afdrag.</li>
      <li><strong>Egenkapital</strong> = boligværdi − al gæld.</li>
    </ol>
    <p>
      Ved slutningen beregnes salg: avance = salgspris − salgsomkostninger − (købspris + købsomkostninger + 10.000 kr.
      × ejerår + forbedringer). Barnets afkast vises som en intern rente (IRR) på de penge, barnet selv har lagt i.
    </p>
    <p>
      Appen sammenligner med to alternativer: <em>forældrene bliver boende som ejere</em> og <em>barnet investerer
      de samme penge</em> (fx i aktier med lagerbeskatning).
    </p>
  </section>

  <section id="prototype">
    <h2>Prøv modellen</h2>
    <p class="muted">
      En tidlig prototype af beregningsmotoren. Tallene er et eksempel og ikke rådgivning. Ret felterne og se
      resultatet ændre sig.
    </p>
    <Prototype />
  </section>

  <section id="funktioner">
    <h2>Funktioner i appen</h2>
    <h3>Input</h3>
    <ul>
      <li><strong>Ejendom:</strong> markedsværdi, offentlig vurdering, grundværdi og grundskyldspromille, type (hus/ejerlejlighed), driftsudgifter.</li>
      <li><strong>Handel:</strong> variant A eller B, købspris, gave i handel, gældsbrev til forældrene (rentefrit, anfordring).</li>
      <li><strong>Finansiering:</strong> realkredit (fast/F-kort, rente, bidrag, afdragsfrihed), banklån, egne midler.</li>
      <li><strong>Gaver:</strong> antal givere, svigerbarn, antal år, hvad gaverne bruges til.</li>
      <li><strong>Barnet:</strong> indkomst, kommune, gift/enlig (påvirker rentefradraget).</li>
      <li><strong>Forældrene:</strong> alder, indkomst, formue, nuværende boligudgift, forventet boligydelse.</li>
      <li><strong>Forudsætninger:</strong> prisstigning, lejestigning, renteudvikling, tidshorisont, alternativ afkast.</li>
    </ul>
    <h3>Output</h3>
    <ul>
      <li>Købsoversigt: omkostninger, lånefordeling og tjek af 5 %-kravet og 80 %-grænsen.</li>
      <li>Månedligt budget for barnet år 1 og år for år, før og efter skat.</li>
      <li>Grafer: gæld og egenkapital over tid, likviditet pr. år.</li>
      <li>Resultat ved salg: avance, avanceskat, nettoformue og IRR.</li>
      <li>Forældrenes økonomi før og efter: frigjort friværdi, husleje, boligydelse, sparet boafgift.</li>
      <li>Følsomhed: hvad sker der ved +2 % rente, 10 % prisfald eller tomgang?</li>
      <li>Advarsler: lav leje i forhold til markedsleje, pris langt fra vurdering, gæld over 4 × indkomst, negativ likviditet.</li>
      <li>Del et scenarie via link og eksportér som PDF.</li>
    </ul>
  </section>

  <section id="arkitektur">
    <h2>Arkitektur</h2>
    <ul>
      <li><strong>Svelte 5 + TypeScript + Vite</strong>, ren statisk app uden server. Data forlader ikke browseren.</li>
      <li><code>src/lib/satser/2026.ts</code>: alle satser med kilde og dato. Et nyt år er en ny fil.</li>
      <li><code>src/lib/beregning/</code>: rene funktioner (lån, skat, gaver, salg), testet med Vitest mod kendte eksempler.</li>
      <li><code>src/lib/komponenter/</code>: inputsektioner, resultatkort og grafer (simple SVG-grafer, ingen tung chart-afhængighed).</li>
      <li>Tilstand i Svelte 5 runes (<code>$state</code>, <code>$derived</code>), gemt i URL'en og i localStorage.</li>
      <li>GitHub Actions bygger og tester ved hvert push og udgiver <code>main</code> på GitHub Pages.</li>
    </ul>
  </section>

  <section id="plan">
    <h2>Plan</h2>
    <ol>
      <li><strong>Fase 1 – beregner (MVP):</strong> alle input, år-for-år-beregning, månedsbudget, salg og IRR, satser med kilder, tests.</li>
      <li><strong>Fase 2 – beslutningsstøtte:</strong> forældrenes side, sammenligning med alternativer, følsomhed, grafer, advarsler.</li>
      <li><strong>Fase 3 – deling:</strong> link til scenarie, PDF-udskrift, flere scenarier side om side.</li>
    </ol>
  </section>

  <section id="spoergsmaal">
    <h2>Åbne spørgsmål</h2>
    <ol>
      <li>Skal begge varianter (A: forældrene sælger deres eget hus, B: barnet køber en ny bolig) med fra start, eller er A nok?</li>
      <li>Er barnet enlig, eller skal appen regne med en partner (svigerbarnsgaver og dobbelt rentefradragsgrænse)?</li>
      <li>Skal der være flere søskende med, fx for at vise ligebehandling i arven?</li>
      <li>Hvor detaljeret skal forældrenes side være? Fx folkepension og boligydelse beregnet, eller blot et tal man indtaster?</li>
    </ol>
  </section>

  <section id="kilder">
    <h2>Kilder</h2>
    <ul class="kilder">
      <li><a href="https://skat.dk/borger/bolig-og-ejendomme/koeb-af-bolig/foraeldrekoeb">Skattestyrelsen: Forældrekøb</a></li>
      <li><a href="https://skat.dk/borger/gaver-gevinster-og-legater/gaver-saa-meget-maa-du-give">Skattestyrelsen: Gaver – så meget må du give i 2026</a></li>
      <li><a href="https://skat.dk/udlejning">Skattestyrelsen: Udlejning af bolig</a></li>
      <li><a href="https://skat.dk/hjaelp/bundskat-mellemskat-topskat-og-toptopskat">Skattestyrelsen: Bundskat, mellemskat, topskat og toptopskat</a></li>
      <li><a href="https://skat.dk/erhverv/afgifter-paa-varer-og-ydelser-punktafgifter/nyhedsbrev-afgifter/tinglysningsafgift-ny-afgiftssats-pr-1-januar-2026">Skattestyrelsen: Tinglysningsafgift fra 1.1.2026</a></li>
      <li><a href="https://tax.dk/skat/tinglysningsafgift.htm">TAX.DK: Tinglysningsafgift</a></li>
      <li><a href="https://www.bdo.dk/da-dk/faglig-info/depechen/depechen-artikler-2021/skat-ved-omvendte-foraldrekob">BDO: Skat ved omvendte forældrekøb</a></li>
      <li><a href="https://www.bolius.dk/omvendt-foraeldrekoeb-fordele-og-risici-42805">Bolius: Omvendt forældrekøb – fordele og risici</a></li>
      <li><a href="https://www.lovguiden.dk/praksisoversigt/skatteret-vaerdiansaettelse">Lovguiden: 15 %-reglen</a></li>
      <li><a href="https://www.nordea.com/da/nyhed/hvilke-regler-skal-opfyldes-for-at-faa-et-boliglaan">Nordea: Regler for boliglån</a></li>
      <li><a href="https://www.nordea.com/da/nyhed/millionaerknaekket-saenkes-i-2026-flere-boligejere-skal-betale-den-hoeje-sats">Nordea: Ejendomsværdiskat 2026</a></li>
      <li><a href="https://www.nordea.com/da/nyhed/ny-rente-paa-f1-f3-og-f5-laan-fra-1.-januar-2027">Nordea: Renter på F-kort fra 1.1.2027</a></li>
      <li><a href="https://www.borger.dk/bolig-og-flytning/boligstoette-oversigt/boligstoette-i-saerlige-situationer/boligstoette-saerligt-for-dig-der-er-pensionist">borger.dk: Boligstøtte som pensionist</a></li>
    </ul>
    <p class="muted">
      Appen er et beregningsværktøj, ikke skatte- eller juridisk rådgivning. Et konkret omvendt forældrekøb bør
      gennemgås med bank, revisor og advokat.
    </p>
  </section>
</main>

<footer>
  <p>Kildekode: <a href="https://github.com/petermefrandsen/omvendt-foraeldrekoeb">github.com/petermefrandsen/omvendt-foraeldrekoeb</a></p>
</footer>

<style>
  header {
    padding: 3rem 0 1rem;
  }
  .eyebrow {
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.8rem;
    color: var(--accent);
    margin: 0;
  }
  h1 {
    font-size: clamp(1.8rem, 4vw, 2.6rem);
    line-height: 1.15;
    margin: 0.3rem 0 0.8rem;
  }
  .lead {
    font-size: 1.15rem;
    color: var(--muted);
    max-width: 48rem;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1rem;
    margin-top: 1.5rem;
    padding-top: 1rem;
    border-top: 1px solid var(--line);
    font-size: 0.9rem;
  }
  section {
    padding: 1.5rem 0;
    border-bottom: 1px solid var(--line);
  }
  h2 {
    font-size: 1.5rem;
    margin: 0 0 0.75rem;
  }
  h3 {
    font-size: 1.1rem;
    margin: 1.25rem 0 0.4rem;
  }
  li {
    margin: 0.35rem 0;
  }
  li.warn {
    list-style: none;
    margin-left: -1.2rem;
    background: var(--warn-bg);
    border-left: 4px solid var(--warn);
    padding: 0.4rem 0.6rem;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    gap: 1rem;
  }
  .card {
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 0.25rem 1rem;
    background: var(--card);
  }
  .scroll {
    overflow-x: auto;
  }
  table.satser {
    border-collapse: collapse;
    width: 100%;
    font-size: 0.9rem;
  }
  table.satser th,
  table.satser td {
    text-align: left;
    vertical-align: top;
    padding: 0.4rem 0.5rem;
    border-bottom: 1px solid var(--line);
  }
  td.num {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  small {
    color: var(--muted);
  }
  .tag {
    color: var(--warn);
  }
  .muted {
    color: var(--muted);
  }
  footer {
    padding: 2rem 0 3rem;
    color: var(--muted);
    font-size: 0.9rem;
  }
</style>

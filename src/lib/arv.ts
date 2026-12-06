// Arv og boafgift: hvad har familien tilbage, når forældrene er gået bort?
// Sammenligner tre forløb over den samme tidshorisont som beregneren.
import { satser2026 as S } from './satser'
import { beregn, kr, type Input, type Resultat } from './beregning'

export interface ForaeldreInput {
  par: boolean // to forældre; ved uskiftet bo giver sidste dødsfald to bundfradrag
  harHus: boolean // true: forældrene ejer et hus i dag. false: de har kontanter og kan købe selv
  husvaerdi: number // værdien af forældrenes nuværende hus
  restgaeld: number
  likvidFormue: number // opsparing i dag
  // Forældrenes udgifter som ejere pr. år (forbrug som el og varme er udeladt: det betales i alle tilfælde)
  grundskyld: number
  ejendomsvaerdiskat: number
  forsikring: number
  vedligehold: number
  oevrige: number
  salgsomkostningerPct: number // ved salg af forældrenes hus
  // Lejer-situationen
  boligydelse: number // forventet boligydelse pr. md. som lejer (usikkert, se borger.dk)
  faarAeldrecheck: boolean // får de ældrecheck i dag
  // Gaver finansieret af lån i friværdien
  gaveLaanRente: number // % inkl. bidrag, afdragsfrit lån op til 60 %
  gaverPrAar: number // årlige gaver i forløb 2 (afgiftsfrit beløb er standard)
  // Skat og afkast
  afkast: number // % efter skat på forældrenes kontante midler
  barnFlytterInd: boolean // barnet flytter selv ind senere, så parcelhusreglen kan gælde
  // Rentefrit anfordringslån til barnet af overskuddet efter boligkøbet
  laanTilBarn: number
  tilbagebetalingMd: number // barnets faste månedlige afdrag til forældrene
}

export const standardForaeldre: ForaeldreInput = {
  par: true,
  harHus: true,
  husvaerdi: 2_500_000,
  restgaeld: 0,
  likvidFormue: 50_000,
  grundskyld: 8_000,
  ejendomsvaerdiskat: 6_000,
  forsikring: 7_000,
  vedligehold: 15_000,
  oevrige: 9_000,
  salgsomkostningerPct: 3,
  boligydelse: 0,
  faarAeldrecheck: true,
  gaveLaanRente: 4.6,
  gaverPrAar: 161_200,
  afkast: 2,
  barnFlytterInd: false,
  laanTilBarn: 1_500_000,
  tilbagebetalingMd: 7_500,
}

export interface Forloeb {
  navn: string
  beskrivelse: string
  boligudgiftMd: number // forældrenes boligudgift pr. md. i år 1 (efter boligydelse)
  aeldrecheckTabt: number // tabt ældrecheck over perioden (før skat)
  boVedDoed: number // boets værdi efter gæld
  boafgift: number
  arvEfterAfgift: number
  barnetsGevinst: number // det barnet har opbygget ud over arven (efter skat), i forhold til ikke at gøre noget
  familienIAlt: number // arv efter afgift + barnets gevinst
  forklaring: string[]
}

export interface ArvResultat {
  aar: number
  forloeb: Forloeb[]
  barn: Resultat
  advarsler: string[]
}

export function boafgift(bo: number, antalBundfradrag: number): number {
  return Math.max(0, bo - antalBundfradrag * S.boafgiftBundfradrag.vaerdi) * 0.15
}

/** Afgiftsfri gave pr. år fra forældrene til barnet (og en evt. partner). */
export function afgiftsfriGave(f: ForaeldreInput, harPartner: boolean): number {
  const givere = f.par ? 2 : 1
  return givere * (S.gaveAfgiftsfriBarn.vaerdi + (harPartner ? S.gaveAfgiftsfriSvigerbarn.vaerdi : 0))
}

export function beregnArv(f: ForaeldreInput, barn: Input): ArvResultat {
  const n = Math.max(1, barn.horisont)
  const bundfradrag = f.par ? 2 : 1
  const vaekst = (pct: number, t: number) => Math.pow(1 + pct / 100, t)
  const husN = f.husvaerdi * vaekst(barn.aarligPrisstigning, n)
  const ejerudgift = f.grundskyld + f.ejendomsvaerdiskat + f.forsikring + f.vedligehold + f.oevrige
  const r = f.afkast / 100
  const alt = barn.alternativtAfkast / 100
  const advarsler: string[] = []

  // Forældrenes opsparing vokser i alle forløb, hvor de ikke får frigjort penge.
  const likvidN = f.likvidFormue * vaekst(f.afkast, n)

  // 1. Gør ingenting: barnet arver huset. Gevinsten er skattefri (barnet overtager forældrenes skattefrihed).
  const bo1 = husN - f.restgaeld + likvidN
  const afg1 = boafgift(bo1, bundfradrag)
  const forloeb1: Forloeb = {
    navn: f.harHus ? 'Gør ingenting' : 'Forældrene køber selv',
    beskrivelse: f.harHus
      ? 'Forældrene bliver boende som ejere, og barnet arver huset.'
      : 'Forældrene køber boligen kontant for deres opsparing, og barnet arver den.',
    boligudgiftMd: ejerudgift / 12,
    aeldrecheckTabt: 0,
    boVedDoed: bo1,
    boafgift: afg1,
    arvEfterAfgift: bo1 - afg1,
    barnetsGevinst: 0,
    familienIAlt: bo1 - afg1,
    forklaring: ['Arves huset, er en gevinst ved salg skattefri, fordi forældrene har boet der.'],
  }

  // 2. Bliv boende og giv årlige gaver, betalt med et afdragsfrit lån i friværdien (højst 60 %).
  //    Renterne lægges til lånet efter rentefradrag (ca. 33 %), da forældrene ikke har råd til at betale dem.
  const nettoRente = (f.gaveLaanRente / 100) * (1 - (barn.kommuneskat + S.rentefradragEkstra.vaerdi) / 100)
  // Eksisterende gæld betales som i dag. Gavelånet er et nyt, afdragsfrit lån.
  let laan = 0
  let gaverInvesteret = 0
  let gaverIAlt = 0
  for (let t = 1; t <= n; t++) {
    laan *= 1 + nettoRente
    const loft = 0.6 * f.husvaerdi * vaekst(barn.aarligPrisstigning, t - 1) - f.restgaeld
    const gave = Math.max(0, Math.min(f.gaverPrAar, loft - laan))
    laan += gave
    gaverIAlt += gave
    gaverInvesteret = gaverInvesteret * (1 + alt) + gave
  }
  const bo2 = husN - f.restgaeld - laan + likvidN
  const afg2 = boafgift(bo2, bundfradrag)
  const forloeb2: Forloeb = {
    navn: f.harHus ? 'Bliv boende + gaver' : 'Køb selv + gaver',
    beskrivelse: 'Forældrene ejer boligen, låner afdragsfrit i friværdien (højst 60 %) og giver barnet afgiftsfrie gaver hvert år.',
    boligudgiftMd: ejerudgift / 12,
    aeldrecheckTabt: 0,
    boVedDoed: bo2,
    boafgift: afg2,
    arvEfterAfgift: bo2 - afg2,
    barnetsGevinst: gaverInvesteret,
    familienIAlt: bo2 - afg2 + gaverInvesteret,
    forklaring: [
      `Gaver i alt: ${kr(gaverIAlt)}, investeret af barnet med ${String(barn.alternativtAfkast).replace('.', ',')} % om året.`,
      `Lånets renter (${String(f.gaveLaanRente).replace('.', ',')} %, ca. ${(nettoRente * 100).toFixed(1).replace('.', ',')} % efter fradrag) lægges til gælden.`,
      'Pengene trækkes efterhånden, så den likvide formue holdes under grænsen for ældrecheck.',
    ],
  }

  // 3. Omvendt forældrekøb: forældrene sælger huset, barnet køber boligen (beregneren), forældrene lejer.
  const barnRes = beregn(barn)
  const provenu = f.husvaerdi * (1 - (f.harHus ? f.salgsomkostningerPct : 0) / 100) - f.restgaeld
  let kontant = provenu + f.likvidFormue - barn.foraeldrelaan
  if (kontant < 0)
    advarsler.push('Forældrelånet i beregneren er større end det, forældrene får ud af at sælge huset.')
  let aeldrecheckTabt = 0
  for (let t = 1; t <= n; t++) {
    if (f.faarAeldrecheck && kontant > S.aeldrecheckFormuegraense.vaerdi) aeldrecheckTabt += S.aeldrecheck.vaerdi
    const a = barnRes.aarListe[t - 1]
    const leje = a?.leje ?? barn.maanedligLeje * 12
    const ejerFaktor = vaekst(barn.aarligOmkostningsstigning, t - 1)
    // Ekstra boligudgift i forhold til at blive boende betales af salgsprovenuet.
    const ekstra = leje - f.boligydelse * 12 - ejerudgift * ejerFaktor
    // Gaver, som barnet bruger på forældrelånet, kommer tilbage til forældrene som afdrag.
    const forrige = t === 1 ? barn.foraeldrelaan : barnRes.aarListe[t - 2].foraeldrelaan
    const afdragTilForaeldre = Math.max(0, forrige - (a?.foraeldrelaan ?? forrige))
    kontant = kontant * (1 + r) - ekstra - (a?.gaver ?? 0) + afdragTilForaeldre
  }
  const fordring = barnRes.aarListe.at(-1)?.foraeldrelaan ?? 0
  const bo3 = kontant + fordring
  const afg3 = boafgift(bo3, bundfradrag)
  // Barnets gevinst: nettoformuen efter salg og avanceskat, minus hvad barnets egne penge ellers kunne være blevet til.
  // Forældrelånet er allerede trukket fra nettoformuen og indgår i boet.
  const avanceskat = f.barnFlytterInd ? 0 : barnRes.avanceskat
  const barnGevinst =
    barnRes.nettoformue + barnRes.opsparetOverskud + (barnRes.avanceskat - avanceskat) - barnRes.alternativFormue
  const forloeb3: Forloeb = {
    navn: 'Omvendt forældrekøb',
    beskrivelse: f.harHus
      ? 'Forældrene sælger huset og lejer den bolig, barnet køber i beregneren.'
      : 'Barnet køber boligen (beregneren). Forældrene lejer og investerer deres opsparing.',
    boligudgiftMd: barn.maanedligLeje - f.boligydelse,
    aeldrecheckTabt,
    boVedDoed: bo3,
    boafgift: afg3,
    arvEfterAfgift: bo3 - afg3,
    barnetsGevinst: barnGevinst,
    familienIAlt: bo3 - afg3 + barnGevinst,
    forklaring: [
      `${f.harHus ? 'Salgsprovenu' : 'Opsparing'}: ${kr(provenu)} Heraf lånes ${kr(barn.foraeldrelaan)} rentefrit til barnet.`,
      `Huslejen ud over de sparede ejerudgifter og gaverne (${kr(barnRes.samledeGaver)}) betales af ${f.harHus ? 'provenuet' : 'opsparingen'}, som giver ${String(f.afkast).replace('.', ',')} % om året.`,
      avanceskat > 0
        ? `Barnet betaler ${kr(avanceskat)} i skat af gevinsten ved salg, fordi barnet ikke selv har boet der.`
        : 'Antaget at barnet selv flytter ind senere, så gevinsten kan blive skattefri efter parcelhusreglen.',
      'Barnets gevinst er formuen efter salg plus opsparet lejeoverskud minus det, barnets egne penge ellers kunne være blevet til.',
    ],
  }
  if (kontant < 0)
    advarsler.push('Forældrenes salgsprovenu slipper op i perioden. Huslejen er højere, end provenuet kan bære.')
  if (f.boligydelse > 0)
    advarsler.push(
      'Boligydelse er usikker: Formue over ca. 1,1 mio. kr. skærer i den, og Udbetaling Danmark kan sætte den ned, hvis lejeaftalen er lavet efter salg af egen bolig (boligstøttelovens § 15).',
    )

  return { aar: n, forloeb: [forloeb1, forloeb2, forloeb3], barn: barnRes, advarsler }
}


export interface LaanAar {
  aar: number
  restgaeld: number // barnets gæld til forældrene ved årets slutning
  barnetsDepot: number // barnets investering af de lånte penge
  egenInvestering: number // hvis forældrene selv investerede og hævede det samme
}

export interface LaanPlan {
  aarTilIndfriet: number | null // null: ikke indfriet inden for horisonten
  maanedligUdbetaling: number
  aarListe: LaanAar[]
  // Ved slutningen af horisonten
  boafgiftMedLaan: number
  boafgiftEgenInvestering: number
  familieMedLaan: number
  familieEgenInvestering: number
  aeldrecheckBeholdt: number // ældrecheck med lånet (friværdi og lån antages ikke at tælle)
  aeldrecheckEgenInvestering: number
}

/**
 * Forældrene køber selv og låner overskuddet rentefrit til barnet som anfordringslån. Barnet betaler et fast
 * beløb hver måned som tilskud til forældrenes pension og investerer resten. Sammenlignes med, at forældrene
 * selv investerer overskuddet og hæver det samme beløb.
 */
export function laanPlan(f: ForaeldreInput, barn: Input): LaanPlan {
  const n = Math.max(1, barn.horisont)
  const husN = f.husvaerdi * Math.pow(1 + barn.aarligPrisstigning / 100, n)
  const bundfradrag = f.par ? 2 : 1
  const aarligt = f.tilbagebetalingMd * 12
  const rBarn = barn.alternativtAfkast / 100
  const rForaeldre = f.afkast / 100
  const graense = S.aeldrecheckFormuegraense.vaerdi

  let rest = f.laanTilBarn
  let depot = f.laanTilBarn
  let egen = f.laanTilBarn
  let aarTilIndfriet: number | null = null
  let checkLaan = 0
  let checkEgen = 0
  const aarListe: LaanAar[] = []
  for (let t = 1; t <= n; t++) {
    // Ældrecheck afhænger af likvid formue 1. januar. Opsparingen ud over overskuddet er den samme i begge.
    if (f.faarAeldrecheck) {
      if (f.likvidFormue <= graense) checkLaan += S.aeldrecheck.vaerdi
      if (f.likvidFormue + egen <= graense) checkEgen += S.aeldrecheck.vaerdi
    }
    const betalt = Math.min(aarligt, rest)
    rest -= betalt
    if (rest <= 0 && aarTilIndfriet === null) aarTilIndfriet = t - 1 + betalt / aarligt
    depot = depot * (1 + rBarn) - betalt
    egen = Math.max(0, egen * (1 + rForaeldre) - aarligt)
    aarListe.push({ aar: t, restgaeld: rest, barnetsDepot: depot, egenInvestering: egen })
  }
  const opsparingN = f.likvidFormue * Math.pow(1 + rForaeldre, n)
  const boLaan = husN + rest + opsparingN
  const boEgen = husN + egen + opsparingN
  const afgLaan = boafgift(boLaan, bundfradrag)
  const afgEgen = boafgift(boEgen, bundfradrag)
  // Barnet arver fordringen og skylder den til sig selv; depotet minus restgælden er barnets gevinst.
  const familieMedLaan = boLaan - afgLaan + (depot - rest) + checkLaan
  const familieEgen = boEgen - afgEgen + checkEgen
  return {
    aarTilIndfriet: aarTilIndfriet ?? (f.laanTilBarn === 0 ? 0 : null),
    maanedligUdbetaling: f.tilbagebetalingMd,
    aarListe,
    boafgiftMedLaan: afgLaan,
    boafgiftEgenInvestering: afgEgen,
    familieMedLaan,
    familieEgenInvestering: familieEgen,
    aeldrecheckBeholdt: checkLaan,
    aeldrecheckEgenInvestering: checkEgen,
  }
}

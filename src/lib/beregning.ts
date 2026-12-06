// Beregningsmotor for omvendt forældrekøb: barnet (evt. med partner) køber en bolig og lejer den ud til
// forældrene. Rene funktioner uden UI, så de kan testes isoleret.
import { satser2026 as S } from './satser'

export type Boligtype = 'hus' | 'lejlighed'

export interface Input {
  // Bolig
  koebspris: number
  boligtype: Boligtype
  grundskyld: number // kr./år
  forsikring: number // kr./år
  oevrigeUdgifter: number // kr./år: renovation, vand/afløb, ejerforening, skorsten m.m.
  vedligehold: number // kr./år
  revisor: number // kr./år
  andreKoebsomkostninger: number // advokat, lånesagsgebyrer, kurtage m.m.

  // Leje
  maanedligLeje: number // aftalt leje
  markedsleje: number // vurderet markedsleje pr. måned (det beskattes man af)

  // Finansiering
  realkreditAndel: number // % af købspris, maks. 80
  realkreditRente: number // %
  // Bidrag trappes efter belåning (andel af lånet i hvert interval af boligens værdi)
  bidrag0_40: number // %
  bidrag40_60: number // %
  bidrag60_80: number // %
  afdragsfriTillaeg0_40: number // % ekstra uden afdrag
  afdragsfriTillaeg40_60: number
  afdragsfriTillaeg60_80: number
  realkreditLoebetid: number // år
  afdragsfriAar: number
  bankRente: number // %
  bankLoebetid: number // år
  foraeldrelaan: number // rentefrit anfordringslån fra forældrene
  egneMidler: number // husstandens egne penge til udbetaling og omkostninger

  // Gaver fra forældrene
  antalGivere: 0 | 1 | 2
  gaveAar: number // antal år forældrene giver gaver
  gaverTil: 'foraeldrelaan' | 'bank'

  // Husstand
  harPartner: boolean
  gift: boolean // gift/registreret partner: rentefradragsgrænsen deles
  barnetsEjerandel: number // % (100 uden partner)
  indkomstBarn: number // personlig indkomst efter AM-bidrag, uden udlejning
  indkomstPartner: number
  kommuneskat: number // % inkl. kirkeskat

  // Forudsætninger
  aarligPrisstigning: number // %
  aarligLejestigning: number // %
  aarligOmkostningsstigning: number // %
  salgsomkostningerPct: number // % af salgspris
  alternativtAfkast: number // % efter skat, hvis pengene i stedet blev investeret
  horisont: number // år
}

export const standardInput: Input = {
  koebspris: 2_500_000,
  boligtype: 'hus',
  grundskyld: 8_000,
  forsikring: 7_000,
  oevrigeUdgifter: 9_000,
  vedligehold: 15_000,
  revisor: 6_000,
  andreKoebsomkostninger: 15_000,
  maanedligLeje: 12_000,
  markedsleje: 12_000,
  realkreditAndel: 80,
  realkreditRente: 4.0,
  // Totalkredit, fast rente, prisblad 1.7.2026
  bidrag0_40: 0.45,
  bidrag40_60: 0.85,
  bidrag60_80: 1.2,
  afdragsfriTillaeg0_40: 0,
  afdragsfriTillaeg40_60: 0.02,
  afdragsfriTillaeg60_80: 0.65,
  realkreditLoebetid: 30,
  afdragsfriAar: 0,
  bankRente: 6.5,
  bankLoebetid: 20,
  foraeldrelaan: 250_000,
  egneMidler: 150_000,
  antalGivere: 2,
  gaveAar: 5,
  gaverTil: 'bank',
  harPartner: false,
  gift: false,
  barnetsEjerandel: 100,
  indkomstBarn: 480_000,
  indkomstPartner: 420_000,
  kommuneskat: 25.0,
  aarligPrisstigning: 2,
  aarligLejestigning: 2,
  aarligOmkostningsstigning: 2,
  salgsomkostningerPct: 2,
  alternativtAfkast: 4,
  horisont: 15,
}

export interface Aar {
  aar: number
  leje: number
  skattepligtigLeje: number
  drift: number
  overskudFoerRenter: number
  skatAfOverskud: number
  renter: number // renter + bidrag
  rentefradrag: number
  afdrag: number
  likviditet: number // før gaver: positiv = overskud, negativ = egenbetaling
  gaver: number
  boligvaerdi: number
  realkreditGaeld: number
  bankGaeld: number
  foraeldrelaan: number
  egenkapital: number
}

export interface Ejer {
  navn: string
  andel: number // 0..1
  indkomst: number
}

export interface Resultat {
  ejere: Ejer[]
  tinglysning: number
  koebsomkostninger: number
  finansieringsbehov: number
  realkreditLaan: number
  bankLaan: number
  egneMidlerPct: number
  gaeldsfaktor: number
  aarligGave: number
  samledeGaver: number
  aarListe: Aar[]
  daekningsleje: number // månedlig leje der giver 0 i likviditet i år 1
  salgspris: number
  avance: number
  avanceskat: number
  nettoformue: number
  egenbetaling: number // egne midler + negativ likviditet i alt
  irr: number | null
  alternativFormue: number
  opsparetOverskud: number // positive år opsparet med det alternative afkast
  advarsler: string[]
  raad: string[]
}

const MELLEM = 0.075
const TOP = 0.075
const bund = () => S.bundskat.vaerdi / 100

export function kr(n: number): string {
  return new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' kr.'
}

/** Ydelse på et annuitetslån pr. år. */
export function annuitet(hovedstol: number, rentePct: number, aar: number): number {
  if (hovedstol <= 0 || aar <= 0) return 0
  const r = rentePct / 100
  if (r === 0) return hovedstol / aar
  return (hovedstol * r) / (1 - Math.pow(1 + r, -aar))
}

/** Del af ændringen fra `fra` til `til`, der ligger over `graense` (negativ ved fald). */
function overGraense(fra: number, til: number, graense: number): number {
  return Math.max(0, til - graense) - Math.max(0, fra - graense)
}

/**
 * Skat af et tillæg (før AM-bidrag) til personlig indkomst.
 * `grundindkomst` er personlig indkomst efter AM-bidrag uden tillægget. Negativt tillæg giver negativ skat.
 */
export function skatAfPersonligIndkomst(grundindkomst: number, tillaegFoerAm: number, kommuneskatPct: number): number {
  const am = (S.amBidrag.vaerdi / 100) * tillaegFoerAm
  const efterAm = tillaegFoerAm - am
  const ny = grundindkomst + efterAm
  return (
    am +
    efterAm * (kommuneskatPct / 100 + bund()) +
    MELLEM * overGraense(grundindkomst, ny, S.mellemskatGraense.vaerdi) +
    TOP * overGraense(grundindkomst, ny, S.topskatGraense.vaerdi)
  )
}

/**
 * Skat af positiv kapitalindkomst (fx ejendomsavance). Kapitalindkomst over bundbeløbet indgår i
 * grundlaget for mellem- og topskat.
 */
export function skatAfKapitalindkomst(
  personligIndkomst: number,
  kapital: number,
  kommuneskatPct: number,
  gift: boolean,
): number {
  if (kapital <= 0) return 0
  const bundbeloeb = (gift ? 2 : 1) * S.kapitalBundbeloeb.vaerdi
  const tilProgression = Math.max(0, kapital - bundbeloeb)
  const ny = personligIndkomst + tilProgression
  return (
    kapital * (kommuneskatPct / 100 + bund()) +
    MELLEM * overGraense(personligIndkomst, ny, S.mellemskatGraense.vaerdi) +
    TOP * overGraense(personligIndkomst, ny, S.topskatGraense.vaerdi)
  )
}

/** Skatteværdi af renteudgifter (negativ kapitalindkomst). */
export function rentefradrag(renter: number, kommuneskatPct: number, graense = S.rentefradragGraense.vaerdi): number {
  if (renter <= 0) return 0
  const lav = kommuneskatPct / 100
  const hoej = lav + S.rentefradragEkstra.vaerdi / 100
  return Math.min(renter, graense) * hoej + Math.max(0, renter - graense) * lav
}

export function irr(pengestroemme: number[]): number | null {
  const npv = (r: number) => pengestroemme.reduce((s, cf, t) => s + cf / Math.pow(1 + r, t), 0)
  let lo = -0.99
  let hi = 2
  if (npv(lo) * npv(hi) > 0) return null
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    if (npv(lo) * npv(mid) <= 0) hi = mid
    else lo = mid
  }
  return (lo + hi) / 2
}

export function ejere(inp: Input): Ejer[] {
  if (!inp.harPartner) return [{ navn: 'Barnet', andel: 1, indkomst: inp.indkomstBarn }]
  const a = Math.min(100, Math.max(0, inp.barnetsEjerandel)) / 100
  return [
    { navn: 'Barnet', andel: a, indkomst: inp.indkomstBarn },
    { navn: 'Partneren', andel: 1 - a, indkomst: inp.indkomstPartner },
  ]
}

/** Afgiftsfri gave pr. år fra forældrene til husstanden. Partneren kan modtage svigerbarnsgave. */
export function aarligGave(inp: Input): number {
  const pr = S.gaveAfgiftsfriBarn.vaerdi + (inp.harPartner ? S.gaveAfgiftsfriSvigerbarn.vaerdi : 0)
  return inp.antalGivere * pr
}

function skatAfOverskud(inp: Input, overskud: number): number {
  return ejere(inp).reduce((s, e) => s + skatAfPersonligIndkomst(e.indkomst, overskud * e.andel, inp.kommuneskat), 0)
}

function husstandensRentefradrag(inp: Input, renter: number): number {
  if (inp.harPartner && inp.gift) return rentefradrag(renter, inp.kommuneskat, 2 * S.rentefradragGraense.vaerdi)
  return ejere(inp).reduce((s, e) => s + rentefradrag(renter * e.andel, inp.kommuneskat), 0)
}

/**
 * Årligt bidrag på et realkreditlån. Lånet fordeles i intervallerne 0-40 %, 40-60 % og 60-80 % af
 * boligens værdi (købsprisen), og hvert interval har sin egen sats. Når lånet afdrages, falder
 * de dyreste dele væk først.
 */
export function bidrag(inp: Input, gaeld: number, afdragsfri: boolean): number {
  const v = inp.koebspris
  const trin: [number, number, number, number][] = [
    [0, 0.4, inp.bidrag0_40, inp.afdragsfriTillaeg0_40],
    [0.4, 0.6, inp.bidrag40_60, inp.afdragsfriTillaeg40_60],
    [0.6, 0.8, inp.bidrag60_80, inp.afdragsfriTillaeg60_80],
  ]
  return trin.reduce((sum, [fra, til, sats, tillaeg]) => {
    const del = Math.max(0, Math.min(gaeld, til * v) - fra * v)
    return sum + (del * (sats + (afdragsfri ? tillaeg : 0))) / 100
  }, 0)
}

/** Gennemsnitlig bidragssats i år 1 i procent. */
export function gnsBidragssats(inp: Input, gaeld: number): number {
  return gaeld > 0 ? (bidrag(inp, gaeld, inp.afdragsfriAar > 0) / gaeld) * 100 : 0
}

function driftAar(inp: Input, t: number): number {
  const base = inp.grundskyld + inp.forsikring + inp.oevrigeUdgifter + inp.vedligehold + inp.revisor
  return base * Math.pow(1 + inp.aarligOmkostningsstigning / 100, t - 1)
}

export function koebOgLaan(inp: Input) {
  const realkredit = Math.round((Math.min(Math.max(inp.realkreditAndel, 0), 80) / 100) * inp.koebspris)
  const pant = (beloeb: number) =>
    beloeb > 0 ? S.tinglysningPantFast.vaerdi + (S.tinglysningPantPct.vaerdi / 100) * beloeb : 0
  const skoede = S.tinglysningSkoedeFast.vaerdi + (S.tinglysningSkoedePct.vaerdi / 100) * inp.koebspris
  const foerBank = inp.koebspris + skoede + pant(realkredit) + inp.andreKoebsomkostninger
  const mangler = Math.max(0, foerBank - realkredit - inp.foraeldrelaan - inp.egneMidler)
  // Banklånet sikres typisk med pantebrev, som også udløser tinglysningsafgift (lånes med).
  const bankPant = pant(mangler)
  const bank = mangler > 0 ? mangler + bankPant : 0
  const tinglysning = skoede + pant(realkredit) + bankPant
  return {
    tinglysning,
    koebsomkostninger: tinglysning + inp.andreKoebsomkostninger,
    finansieringsbehov: foerBank + bankPant,
    realkredit,
    bank,
  }
}

/** Likviditet i år 1 ved en given aftalt månedlig leje. */
function likviditetAar1(inp: Input, realkredit: number, bank: number, maanedligLeje: number): number {
  const leje = maanedligLeje * 12
  const skattepligtig = Math.max(leje, inp.markedsleje * 12)
  const drift = driftAar(inp, 1)
  const skat = skatAfOverskud(inp, skattepligtig - drift)
  const rkRente = realkredit * (inp.realkreditRente / 100)
  const rkRenter = rkRente + bidrag(inp, realkredit, inp.afdragsfriAar >= 1)
  const bRenter = bank * (inp.bankRente / 100)
  const renter = rkRenter + bRenter
  const rkAfdrag =
    inp.afdragsfriAar >= 1
      ? 0
      : annuitet(realkredit, inp.realkreditRente, inp.realkreditLoebetid - inp.afdragsfriAar) - rkRente
  const bAfdrag = annuitet(bank, inp.bankRente, inp.bankLoebetid) - bRenter
  return leje - drift - skat - renter + husstandensRentefradrag(inp, renter) - rkAfdrag - bAfdrag
}

/**
 * Den månedlige leje, der lige præcis dækker alle udgifter inkl. renter, afdrag og skat i år 1.
 * Bemærk: man beskattes altid mindst af markedslejen.
 */
export function daekningsleje(inp: Input): number {
  const { realkredit, bank } = koebOgLaan(inp)
  let lo = 0
  let hi = 500_000
  if (likviditetAar1(inp, realkredit, bank, hi) < 0) return hi
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (likviditetAar1(inp, realkredit, bank, mid) >= 0) hi = mid
    else lo = mid
  }
  return hi
}

export function beregn(inp: Input): Resultat {
  const advarsler: string[] = []
  const raad: string[] = []
  const ej = ejere(inp)
  const { tinglysning, koebsomkostninger, finansieringsbehov, realkredit, bank: bankLaan } = koebOgLaan(inp)
  const pct = (n: number) => n.toFixed(1).replace('.', ',')

  if (inp.realkreditAndel > 80)
    advarsler.push('Realkredit kan højst udgøre 80 % af værdien for en helårsbolig. Beregningen bruger 80 %.')
  const egneMidlerPct = inp.koebspris > 0 ? (inp.egneMidler / inp.koebspris) * 100 : 0
  if (egneMidlerPct < 5)
    advarsler.push(
      `Egne midler er ${pct(egneMidlerPct)} % af prisen. Bankerne kræver mindst 5 %. Gaver tæller med, et lån fra forældrene normalt ikke.`,
    )

  const bruttoindkomst = ej.reduce((s, e) => s + e.indkomst, 0) / (1 - S.amBidrag.vaerdi / 100)
  const samletGaeld = realkredit + bankLaan + inp.foraeldrelaan
  const gaeldsfaktor = bruttoindkomst > 0 ? samletGaeld / bruttoindkomst : Infinity
  const belaaning = inp.koebspris > 0 ? (realkredit + bankLaan) / inp.koebspris : 0
  if (gaeldsfaktor > 4 && belaaning > 0.6)
    advarsler.push(
      `Gælden er ${pct(gaeldsfaktor)} gange husstandens indkomst, og belåningen er over 60 %. Så må I kun vælge fast rente eller F5 med afdrag, og banken kan sige nej.`,
    )
  if (inp.maanedligLeje < inp.markedsleje)
    advarsler.push(
      'Lejen er under markedslejen. I beskattes alligevel af markedslejen, og forskellen tæller som en gave til forældrene.',
    )
  if (inp.maanedligLeje > inp.markedsleje * 1.1)
    advarsler.push(
      'Lejen er over markedslejen. Det kan stride mod lejeloven og påvirke forældrenes boligydelse.',
    )

  const rkBelaaning = inp.koebspris > 0 ? realkredit / inp.koebspris : 0
  if (inp.afdragsfriAar > 10 && rkBelaaning > 0.6)
    advarsler.push('Over 60 % belåning kan I normalt højst få 10 afdragsfrie år. Op til 30 år kræver, at realkreditten er højst 60 %.')

  const gave = aarligGave(inp)
  // Ydelsen beregnes på rente alene. Bidraget betales oveni og fradrages som renter.
  const rkYdelse = annuitet(realkredit, inp.realkreditRente, inp.realkreditLoebetid - inp.afdragsfriAar)
  const bankYdelse = annuitet(bankLaan, inp.bankRente, inp.bankLoebetid)

  let rk = realkredit
  let bank = bankLaan
  let flaan = inp.foraeldrelaan
  let boligvaerdi = inp.koebspris
  const aarListe: Aar[] = []
  const pengestroemme: number[] = [-inp.egneMidler]
  let samledeGaver = 0
  let alternativ = inp.egneMidler
  let opsparet = 0

  for (let t = 1; t <= inp.horisont; t++) {
    const lejeFaktor = Math.pow(1 + inp.aarligLejestigning / 100, t - 1)
    const leje = inp.maanedligLeje * 12 * lejeFaktor
    const skattepligtigLeje = Math.max(leje, inp.markedsleje * 12 * lejeFaktor)
    const drift = driftAar(inp, t)
    const overskudFoerRenter = skattepligtigLeje - drift
    const skat = skatAfOverskud(inp, overskudFoerRenter)

    const afdragsfri = t <= inp.afdragsfriAar
    const rkRente = rk * (inp.realkreditRente / 100)
    const rkRenter = rkRente + bidrag(inp, rk, afdragsfri)
    const rkAfdrag = rk <= 0 || afdragsfri ? 0 : Math.min(rk, rkYdelse - rkRente)
    const bRenter = bank * (inp.bankRente / 100)
    const bAfdrag = bank <= 0 ? 0 : Math.min(bank, bankYdelse - bRenter)
    const renter = rkRenter + bRenter
    const fradrag = husstandensRentefradrag(inp, renter)
    const afdrag = rkAfdrag + bAfdrag
    const likviditet = leje - drift - skat - renter + fradrag - afdrag
    rk -= rkAfdrag
    bank -= bAfdrag

    // Gaverne er reelle overførsler, som husstanden bruger til ekstraordinært afdrag.
    let gaver = 0
    if (t <= inp.gaveAar && gave > 0) {
      let rest = gave
      const betal = (gaeld: number) => {
        const x = Math.min(rest, Math.max(0, gaeld))
        rest -= x
        return x
      }
      if (inp.gaverTil === 'foraeldrelaan') {
        flaan -= betal(flaan)
        bank -= betal(bank)
      } else {
        bank -= betal(bank)
        flaan -= betal(flaan)
      }
      gaver = gave - rest
      samledeGaver += gaver
    }

    boligvaerdi *= 1 + inp.aarligPrisstigning / 100
    aarListe.push({
      aar: t,
      leje,
      skattepligtigLeje,
      drift,
      overskudFoerRenter,
      skatAfOverskud: skat,
      renter,
      rentefradrag: fradrag,
      afdrag,
      likviditet,
      gaver,
      boligvaerdi,
      realkreditGaeld: rk,
      bankGaeld: bank,
      foraeldrelaan: flaan,
      egenkapital: boligvaerdi - rk - bank - flaan,
    })
    pengestroemme.push(likviditet)
    // Alternativ: de samme egne penge investeret med det alternative afkast.
    alternativ = alternativ * (1 + inp.alternativtAfkast / 100) + Math.max(0, -likviditet)
    opsparet = opsparet * (1 + inp.alternativtAfkast / 100) + Math.max(0, likviditet)
  }

  const sidste = aarListe[aarListe.length - 1]
  const salgspris = sidste?.boligvaerdi ?? inp.koebspris
  const salgsomkostninger = (inp.salgsomkostningerPct / 100) * salgspris
  const anskaffelse = inp.koebspris + koebsomkostninger + S.ejendomsavanceTillaeg.vaerdi * inp.horisont
  const avance = salgspris - salgsomkostninger - anskaffelse
  const avanceskat = ej.reduce(
    (s, e) => s + skatAfKapitalindkomst(e.indkomst, avance * e.andel, inp.kommuneskat, inp.harPartner && inp.gift),
    0,
  )
  // Forældrelånet indfries ved salg (eller indgår senere i arven).
  const nettoformue =
    salgspris - salgsomkostninger - avanceskat - (sidste?.realkreditGaeld ?? rk) - (sidste?.bankGaeld ?? bank) -
    (sidste?.foraeldrelaan ?? flaan)
  if (pengestroemme.length > 1) pengestroemme[pengestroemme.length - 1] += nettoformue
  const egenbetaling = inp.egneMidler + aarListe.reduce((s, a) => s + Math.max(0, -a.likviditet), 0)
  const dl = daekningsleje(inp)

  // Gode råd, der kan forbedre casen
  if (gave > 0 && inp.gaveAar > 0 && bankLaan > 0 && inp.gaverTil === 'foraeldrelaan')
    raad.push('Brug gaverne på banklånet først. Det har den højeste rente, mens forældrelånet er rentefrit.')
  if (bankLaan > 0)
    raad.push(
      `Kan forældrene låne jer ${kr(bankLaan)} mere rentefrit i stedet for banklånet, sparer I ca. ${kr(
        bankLaan * (inp.bankRente / 100) * (1 - inp.kommuneskat / 100 - S.rentefradragEkstra.vaerdi / 100),
      )} efter skat i år 1.`,
    )
  if (!inp.harPartner && gave > 0)
    raad.push(
      `Har barnet en partner, kan hver forælder også give partneren ${kr(S.gaveAfgiftsfriSvigerbarn.vaerdi)} afgiftsfrit om året.`,
    )
  if (dl > inp.markedsleje * 1.1)
    raad.push(
      `Lejen, der dækker alle udgifter (${kr(dl)}/md.), ligger over markedslejen. Overvej flere egne midler, et større rentefrit forældrelån eller afdragsfrihed, så markedslejen kan dække.`,
    )
  else if (inp.maanedligLeje > dl + 500)
    raad.push(
      `Markedslejen giver overskud. Lejen dækker allerede alle udgifter ved ${kr(dl)}/md., så gaverne kan stoppe, når lånene er bragt ned.`,
    )
  if (rkBelaaning > 0.6 && inp.foraeldrelaan + inp.egneMidler < 0.4 * inp.koebspris) {
    const ekstra = Math.round(realkredit - 0.6 * inp.koebspris)
    const sparetBidrag = bidrag(inp, realkredit, false) - bidrag(inp, 0.6 * inp.koebspris, false)
    raad.push(
      `Kan realkreditten holdes på 60 % (fx med ${kr(ekstra)} mere i rentefrit forældrelån), sparer I ca. ${kr(sparetBidrag)} i bidrag i år 1 plus renterne af beløbet. Under 60 % koster afdragsfrihed næsten intet ekstra, og grænsen på 4 × indkomst gælder ikke.`,
    )
  }
  raad.push(
    'Forældrene kan som lejere søge boligydelse. Få bekræftet hos Udbetaling Danmark, at leje fra eget barn godkendes.',
  )
  raad.push(
    `I de første 3 år kan I fradrage vedligehold og forbedringer op til ${inp.boligtype === 'hus' ? 35 : 25} % af årslejen (procentreglen).`,
  )
  if (inp.foraeldrelaan > 0)
    raad.push(
      'Forældrelånet bør være et rentefrit anfordringslån med et skriftligt gældsbrev. Skriv ikke ind, at gælden nedskrives med gaver hvert år.',
    )

  return {
    ejere: ej,
    tinglysning,
    koebsomkostninger,
    finansieringsbehov,
    realkreditLaan: realkredit,
    bankLaan,
    egneMidlerPct,
    gaeldsfaktor,
    aarligGave: gave,
    samledeGaver,
    aarListe,
    daekningsleje: dl,
    salgspris,
    avance,
    avanceskat,
    nettoformue,
    egenbetaling,
    irr: irr(pengestroemme),
    alternativFormue: alternativ,
    opsparetOverskud: opsparet,
    advarsler,
    raad,
  }
}

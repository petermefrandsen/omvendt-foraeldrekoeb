// Prototype af beregningsmodellen. Rene funktioner uden UI, så de kan testes isoleret.
import { satser2026 as S } from './satser'

export interface Input {
  // Ejendommen
  markedsvaerdi: number // vurderet handelsværdi (fx mæglervurdering)
  koebspris: number // aftalt pris mellem forældre og barn
  grundskyld: number // kr/år
  forsikringOgDrift: number // kr/år: forsikring, renovation, vand/afløb (hvis inkl. i lejen), revisor m.m.
  vedligehold: number // kr/år
  maanedligLeje: number
  aarligPrisstigning: number // %
  aarligLejestigning: number // %

  // Finansiering
  realkreditAndel: number // % af købspris, maks. 80
  realkreditRente: number // % inkl. bidrag
  realkreditLoebetid: number // år
  realkreditAfdragsfriAar: number
  bankRente: number // %
  bankLoebetid: number // år
  gaeldsbrevForaeldre: number // rentefrit anfordringslån fra forældrene
  egenOpsparing: number

  // Gaver
  antalGivere: 1 | 2
  medSvigerbarn: boolean
  gaverBrugesTil: 'gaeldsbrev' | 'bank'

  // Barnets skat
  barnetsPersonligeIndkomst: number // efter AM-bidrag, uden udlejning
  kommuneskat: number // % inkl. evt. kirkeskat
  avanceSkattesats: number // % effektiv skat på avance (kapitalindkomst)

  // Tidshorisont
  aar: number
}

export const standardInput: Input = {
  markedsvaerdi: 3_000_000,
  koebspris: 3_000_000,
  grundskyld: 9_000,
  forsikringOgDrift: 18_000,
  vedligehold: 20_000,
  maanedligLeje: 14_000,
  aarligPrisstigning: 2,
  aarligLejestigning: 2,
  realkreditAndel: 80,
  realkreditRente: 4.4,
  realkreditLoebetid: 30,
  realkreditAfdragsfriAar: 0,
  bankRente: 6.5,
  bankLoebetid: 20,
  gaeldsbrevForaeldre: 300_000,
  egenOpsparing: 150_000,
  antalGivere: 2,
  medSvigerbarn: false,
  gaverBrugesTil: 'gaeldsbrev',
  barnetsPersonligeIndkomst: 520_000,
  kommuneskat: 25.0,
  avanceSkattesats: 42,
  aar: 15,
}

export interface Aar {
  aar: number
  leje: number
  drift: number
  overskudFoerRenter: number
  skatAfOverskud: number
  renter: number
  rentefradrag: number
  afdrag: number
  likviditet: number // efter skat, før gaver
  gaver: number
  boligvaerdi: number
  realkreditGaeld: number
  bankGaeld: number
  gaeldsbrev: number
  egenkapital: number
}

export interface Resultat {
  koebsomkostninger: number
  realkreditLaan: number
  bankLaan: number
  finansieringsbehov: number
  udbetalingPct: number
  gaveIHandel: number
  aarligeGaver: number
  aarListe: Aar[]
  avance: number
  avanceskat: number
  nettoformueVedSalg: number
  samletEgenbetaling: number
  irr: number | null
  advarsler: string[]
}

/** Ydelse på et annuitetslån pr. år. */
export function annuitet(hovedstol: number, rentePct: number, aar: number): number {
  if (hovedstol <= 0 || aar <= 0) return 0
  const r = rentePct / 100
  if (r === 0) return hovedstol / aar
  return (hovedstol * r) / (1 - Math.pow(1 + r, -aar))
}

/** Marginal skat af et tillæg til personlig indkomst (efter AM), inkl. mellem- og topskat. */
export function skatAfTillaeg(grundindkomst: number, tillaegFoerAm: number, kommuneskatPct: number): number {
  const am = (S.amBidrag.vaerdi / 100) * tillaegFoerAm
  const efterAm = tillaegFoerAm - am
  const basis = (kommuneskatPct + S.bundskat.vaerdi) / 100
  const progressiv = (fra: number, til: number) =>
    Math.max(0, Math.min(til, grundindkomst + efterAm) - Math.max(fra, grundindkomst)) -
    // ved negativt tillæg: regn faldet i progressiv skat
    Math.max(0, Math.min(til, grundindkomst) - Math.max(fra, grundindkomst + efterAm))
  const mellem = 0.075 * progressiv(S.mellemskatGraense.vaerdi, Infinity)
  const top = 0.075 * progressiv(S.topskatGraense.vaerdi, Infinity)
  return am + efterAm * basis + mellem + top
}

/** Skatteværdi af renteudgifter (negativ kapitalindkomst). */
export function rentefradrag(renter: number, kommuneskatPct: number): number {
  const graense = S.rentefradragGraense.vaerdi
  const lav = kommuneskatPct / 100
  const hoej = lav + 0.08
  return Math.min(renter, graense) * hoej + Math.max(0, renter - graense) * lav
}

export function irr(pengestroemme: number[]): number | null {
  let lo = -0.99
  let hi = 1
  const npv = (r: number) => pengestroemme.reduce((s, cf, t) => s + cf / Math.pow(1 + r, t), 0)
  if (npv(lo) * npv(hi) > 0) return null
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    if (npv(lo) * npv(mid) <= 0) hi = mid
    else lo = mid
  }
  return (lo + hi) / 2
}

export function beregn(inp: Input): Resultat {
  const advarsler: string[] = []
  const realkreditLaan = Math.round((Math.min(inp.realkreditAndel, 80) / 100) * inp.koebspris)
  if (inp.realkreditAndel > 80) advarsler.push('Realkredit kan maks. udgøre 80 % af værdien for helårsboliger.')

  const koebsomkostninger =
    S.tinglysningSkoedeFast.vaerdi +
    (S.tinglysningSkoedePct.vaerdi / 100) * inp.koebspris +
    S.tinglysningPantFast.vaerdi +
    (S.tinglysningPantPct.vaerdi / 100) * realkreditLaan +
    15_000 // skøn: advokat, lånesagsgebyrer, kurtage

  const finansieringsbehov = inp.koebspris + koebsomkostninger
  const bankLaan = Math.max(0, finansieringsbehov - realkreditLaan - inp.gaeldsbrevForaeldre - inp.egenOpsparing)
  const udbetalingPct = (inp.egenOpsparing / inp.koebspris) * 100
  if (udbetalingPct < 5)
    advarsler.push('Egen opsparing er under 5 % af købsprisen. Bankerne kræver normalt mindst 5 % i egne midler.')

  const gaveIHandel = Math.max(0, inp.markedsvaerdi - inp.koebspris)
  const aarligeGaver =
    inp.antalGivere * (S.gaveAfgiftsfriBarn.vaerdi + (inp.medSvigerbarn ? S.gaveAfgiftsfriSvigerbarn.vaerdi : 0))
  if (gaveIHandel > aarligeGaver)
    advarsler.push(
      'Prisen ligger så langt under markedsværdien, at forskellen overstiger årets afgiftsfrie gave. Undersøg 15 %-reglen og gaveafgift.',
    )

  let rkGaeld = realkreditLaan
  let bankGaeld = bankLaan
  let gaeldsbrev = inp.gaeldsbrevForaeldre
  let boligvaerdi = inp.markedsvaerdi
  let leje = inp.maanedligLeje * 12
  const drift0 = inp.grundskyld + inp.forsikringOgDrift + inp.vedligehold
  const bankYdelse = annuitet(bankLaan, inp.bankRente, inp.bankLoebetid)
  const rkYdelse = annuitet(
    realkreditLaan,
    inp.realkreditRente,
    inp.realkreditLoebetid - inp.realkreditAfdragsfriAar,
  )

  const aarListe: Aar[] = []
  const pengestroemme: number[] = [-inp.egenOpsparing]

  for (let t = 1; t <= inp.aar; t++) {
    const drift = drift0 * Math.pow(1 + inp.aarligLejestigning / 100, t - 1)
    const overskudFoerRenter = leje - drift
    const skatAfOverskud = skatAfTillaeg(inp.barnetsPersonligeIndkomst, overskudFoerRenter, inp.kommuneskat)

    const rkRente = (inp.realkreditRente / 100) * rkGaeld
    const afdragsfri = t <= inp.realkreditAfdragsfriAar
    const rkAfdrag = rkGaeld <= 0 ? 0 : afdragsfri ? 0 : Math.min(rkGaeld, rkYdelse - rkRente)
    const bRente = (inp.bankRente / 100) * bankGaeld
    const bAfdrag = bankGaeld <= 0 ? 0 : Math.min(bankGaeld, bankYdelse - bRente)
    const renter = rkRente + bRente
    const fradrag = rentefradrag(renter, inp.kommuneskat)
    const afdrag = rkAfdrag + bAfdrag

    const likviditet = leje - drift - skatAfOverskud - renter + fradrag - afdrag

    rkGaeld -= rkAfdrag
    bankGaeld -= bAfdrag

    // Gaver: reelle overførsler, som barnet bruger til ekstraordinært afdrag.
    let gaver = aarligeGaver
    if (inp.gaverBrugesTil === 'gaeldsbrev') {
      const brugt = Math.min(gaver, gaeldsbrev)
      gaeldsbrev -= brugt
      const rest = gaver - brugt
      const tilBank = Math.min(rest, bankGaeld)
      bankGaeld -= tilBank
      gaver = brugt + tilBank
    } else {
      const tilBank = Math.min(gaver, bankGaeld)
      bankGaeld -= tilBank
      const rest = gaver - tilBank
      const brugt = Math.min(rest, gaeldsbrev)
      gaeldsbrev -= brugt
      gaver = tilBank + brugt
    }

    boligvaerdi *= 1 + inp.aarligPrisstigning / 100
    aarListe.push({
      aar: t,
      leje,
      drift,
      overskudFoerRenter,
      skatAfOverskud,
      renter,
      rentefradrag: fradrag,
      afdrag,
      likviditet,
      gaver,
      boligvaerdi,
      realkreditGaeld: rkGaeld,
      bankGaeld,
      gaeldsbrev,
      egenkapital: boligvaerdi - rkGaeld - bankGaeld - gaeldsbrev,
    })
    pengestroemme.push(likviditet)
    leje *= 1 + inp.aarligLejestigning / 100
  }

  const sidste = aarListe[aarListe.length - 1]
  const salgsomkostninger = 0.02 * sidste.boligvaerdi
  const anskaffelse = inp.koebspris + koebsomkostninger + S.ejendomsavanceTillaeg.vaerdi * inp.aar
  const avance = Math.max(0, sidste.boligvaerdi - salgsomkostninger - anskaffelse)
  const avanceskat = (inp.avanceSkattesats / 100) * avance
  // Gældsbrevet til forældrene indfries ved salg (eller indgår i arv).
  const nettoformueVedSalg =
    sidste.boligvaerdi - salgsomkostninger - avanceskat - sidste.realkreditGaeld - sidste.bankGaeld - sidste.gaeldsbrev
  pengestroemme[pengestroemme.length - 1] += nettoformueVedSalg

  const samletEgenbetaling =
    inp.egenOpsparing + aarListe.reduce((s, a) => s + Math.max(0, -a.likviditet), 0)

  return {
    koebsomkostninger,
    realkreditLaan,
    bankLaan,
    finansieringsbehov,
    udbetalingPct,
    gaveIHandel,
    aarligeGaver,
    aarListe,
    avance,
    avanceskat,
    nettoformueVedSalg,
    samletEgenbetaling,
    irr: irr(pengestroemme),
    advarsler,
  }
}

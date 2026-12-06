import { describe, expect, it } from 'vitest'
import { afgiftsfriGave, beregnArv, boafgift, laanPlan, standardForaeldre } from './arv'
import { standardInput } from './beregning'

describe('boafgift', () => {
  it('er 15 % over bundfradraget', () => {
    expect(boafgift(1_392_300, 1)).toBeCloseTo(150_000, 5)
  })
  it('giver to bundfradrag ved uskiftet bo', () => {
    expect(boafgift(784_600, 2)).toBe(0)
  })
})

describe('arv', () => {
  const f = { ...standardForaeldre, likvidFormue: 0 }
  const b = { ...standardInput, aarligPrisstigning: 0 }
  it('gør ingenting: boet er husets værdi', () => {
    const r = beregnArv(f, b)
    expect(r.forloeb[0].boVedDoed).toBe(f.husvaerdi)
    expect(r.forloeb[0].boafgift).toBeCloseTo((f.husvaerdi - 2 * 392_300) * 0.15, 5)
  })
  it('gaver finansieret med lån mindsker boet og boafgiften', () => {
    const r = beregnArv(f, b)
    expect(r.forloeb[1].boafgift).toBeLessThan(r.forloeb[0].boafgift)
  })
  it('stopper gaverne, når lånet i friværdien når 60 %', () => {
    const r = beregnArv({ ...f, gaverPrAar: 1_000_000 }, { ...b, horisont: 5 })
    // Første års gave er højst 60 %, derefter vokser lånet kun med renter.
    expect(r.forloeb[1].barnetsGevinst).toBeLessThan(0.6 * f.husvaerdi * 1.05 ** 5)
    expect(r.forloeb[1].boVedDoed).toBeGreaterThan(0.3 * f.husvaerdi)
  })
  it('afgiftsfri gave afhænger af antal forældre og partner', () => {
    expect(afgiftsfriGave({ ...f, par: true }, false)).toBe(161_200)
    expect(afgiftsfriGave({ ...f, par: false }, true)).toBe(80_600 + 28_200)
  })
  it('parcelhusreglen fjerner barnets avanceskat', () => {
    const uden = beregnArv(f, standardInput).forloeb[2].barnetsGevinst
    const med = beregnArv({ ...f, barnFlytterInd: true }, standardInput).forloeb[2].barnetsGevinst
    expect(med).toBeGreaterThan(uden)
  })
})

describe('forældrene køber selv', () => {
  it('giver mere til familien end at barnet køber og forældrene investerer', () => {
    const f = { ...standardForaeldre, harHus: false, likvidFormue: 0, afkast: 4 }
    const b = { ...standardInput, horisont: 20, foraeldrelaan: 0, gaveAar: 0, antalGivere: 0 as const }
    const r = beregnArv(f, b)
    expect(r.forloeb[0].navn).toBe('Forældrene køber selv')
    expect(r.forloeb[0].familienIAlt).toBeGreaterThan(r.forloeb[2].familienIAlt)
  })
})

describe('rentefrit lån med tilbagebetaling', () => {
  const f = { ...standardForaeldre, harHus: false, husvaerdi: 3_250_000, likvidFormue: 50_000, laanTilBarn: 1_500_000, tilbagebetalingMd: 7_500 }
  const b = { ...standardInput, horisont: 20 }
  it('beregner hvornår lånet er betalt', () => {
    expect(laanPlan(f, b).aarTilIndfriet).toBeCloseTo(1_500_000 / 90_000, 5)
  })
  it('restgælden falder lineært og stopper ved 0', () => {
    const p = laanPlan(f, b)
    expect(p.aarListe[0].restgaeld).toBe(1_410_000)
    expect(p.aarListe.at(-1)!.restgaeld).toBe(0)
  })
  it('beholder ældrechecken og sparer boafgift i forhold til at investere selv', () => {
    const p = laanPlan(f, b)
    expect(p.aeldrecheckBeholdt).toBeGreaterThan(p.aeldrecheckEgenInvestering)
    expect(p.boafgiftMedLaan).toBeLessThanOrEqual(p.boafgiftEgenInvestering)
    expect(p.familieMedLaan).toBeGreaterThan(p.familieEgenInvestering)
  })
  it('lånet varer længere end horisonten ved lav tilbagebetaling', () => {
    expect(laanPlan({ ...f, tilbagebetalingMd: 1_000 }, b).aarTilIndfriet).toBeNull()
  })
})

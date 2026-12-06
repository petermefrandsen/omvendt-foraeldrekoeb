import { describe, expect, it } from 'vitest'
import { afgiftsfriGave, beregnArv, boafgift, standardForaeldre } from './arv'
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

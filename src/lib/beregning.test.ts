import { describe, expect, it } from 'vitest'
import {
  aarligGave,
  annuitet,
  beregn,
  bidrag,
  daekningsleje,
  irr,
  koebOgLaan,
  rentefradrag,
  skatAfKapitalindkomst,
  skatAfPersonligIndkomst,
  standardInput,
  type Input,
} from './beregning'

const inp = (o: Partial<Input> = {}): Input => ({ ...standardInput, ...o })

describe('annuitet', () => {
  it('giver kendt ydelse', () => {
    // 1 mio. kr. over 30 år til 4 %: ca. 57.830 kr./år
    expect(annuitet(1_000_000, 4, 30)).toBeCloseTo(57_830.1, 0)
  })
  it('håndterer 0 % rente', () => {
    expect(annuitet(300_000, 0, 30)).toBe(10_000)
  })
})

describe('skat', () => {
  it('beskatter overskud under mellemskat med AM + kommune + bund', () => {
    // 10.000 kr.: 800 AM + 9.200 × (25 % + 12,01 %)
    expect(skatAfPersonligIndkomst(400_000, 10_000, 25)).toBeCloseTo(800 + 9_200 * 0.3701, 2)
  })
  it('lægger mellemskat på den del, der krydser grænsen', () => {
    const uden = skatAfPersonligIndkomst(400_000, 10_000, 25)
    const med = skatAfPersonligIndkomst(641_200, 10_000, 25)
    expect(med - uden).toBeCloseTo(9_200 * 0.075, 2)
  })
  it('giver negativ skat ved underskud', () => {
    expect(skatAfPersonligIndkomst(400_000, -10_000, 25)).toBeCloseTo(-(800 + 9_200 * 0.3701), 2)
  })
  it('giver ca. 33 % rentefradrag op til 50.000 kr. og 25 % derover', () => {
    expect(rentefradrag(50_000, 25)).toBeCloseTo(16_500, 5)
    expect(rentefradrag(60_000, 25)).toBeCloseTo(16_500 + 2_500, 5)
    expect(rentefradrag(60_000, 25, 100_000)).toBeCloseTo(19_800, 5)
  })
  it('beskatter avance som kapitalindkomst med mellemskat over bundbeløbet', () => {
    const lav = skatAfKapitalindkomst(300_000, 100_000, 25, false)
    expect(lav).toBeCloseTo(100_000 * 0.3701, 2)
    const hoej = skatAfKapitalindkomst(700_000, 100_000, 25, false)
    expect(hoej).toBeCloseTo(100_000 * 0.3701 + 45_000 * 0.075, 2)
  })
})

describe('gaver', () => {
  it('to forældre giver 2 × 80.600 kr. til barnet', () => {
    expect(aarligGave(inp({ antalGivere: 2 }))).toBe(161_200)
  })
  it('med partner kommer svigerbarnsgaven oveni', () => {
    expect(aarligGave(inp({ antalGivere: 2, harPartner: true }))).toBe(2 * (80_600 + 28_200))
  })
  it('stopper efter det valgte antal år', () => {
    const r = beregn(inp({ gaveAar: 3 }))
    expect(r.aarListe[2].gaver).toBeGreaterThan(0)
    expect(r.aarListe[3].gaver).toBe(0)
  })
  it('bruges ikke ud over gælden', () => {
    const r = beregn(inp({ gaveAar: 40, horisont: 40 }))
    expect(r.aarListe.at(-1)!.bankGaeld).toBeGreaterThanOrEqual(0)
    expect(r.aarListe.at(-1)!.foraeldrelaan).toBeGreaterThanOrEqual(0)
  })
})

describe('køb og lån', () => {
  it('begrænser realkredit til 80 %', () => {
    expect(koebOgLaan(inp({ realkreditAndel: 95 })).realkredit).toBe(2_000_000)
  })
  it('dækker resten med banklån inkl. tinglysning', () => {
    const k = koebOgLaan(inp())
    const finansieret = k.realkredit + k.bank + standardInput.foraeldrelaan + standardInput.egneMidler
    expect(finansieret).toBeCloseTo(k.finansieringsbehov, 5)
  })
  it('advarer når egne midler er under 5 %', () => {
    expect(beregn(inp({ egneMidler: 50_000 })).advarsler.join(' ')).toMatch(/5 %/)
  })
})

describe('dækningsleje', () => {
  it('giver nul likviditet i år 1', () => {
    const dl = daekningsleje(inp())
    const r = beregn(inp({ maanedligLeje: dl, markedsleje: dl }))
    expect(Math.abs(r.aarListe[0].likviditet)).toBeLessThan(5)
  })
})

describe('irr', () => {
  it('finder 10 %', () => {
    expect(irr([-100, 110])!).toBeCloseTo(0.1, 6)
  })
})

describe('partner', () => {
  it('fordeler overskuddet efter ejerandel', () => {
    const r = beregn(inp({ harPartner: true, barnetsEjerandel: 50, indkomstBarn: 400_000, indkomstPartner: 400_000 }))
    const alene = beregn(inp({ indkomstBarn: 400_000 }))
    // Samme marginalskat for begge, så skatten af overskuddet er ens
    expect(r.aarListe[0].skatAfOverskud).toBeCloseTo(alene.aarListe[0].skatAfOverskud, 0)
  })
})

describe('bidrag efter belåning', () => {
  const b = inp({ koebspris: 1_000_000 })
  it('trapper bidraget i 0-40, 40-60 og 60-80 %', () => {
    // 400.000 × 0,45 % + 200.000 × 0,85 % + 200.000 × 1,20 %
    expect(bidrag(b, 800_000, false)).toBeCloseTo(1_800 + 1_700 + 2_400, 5)
    expect(bidrag(b, 600_000, false)).toBeCloseTo(1_800 + 1_700, 5)
  })
  it('lægger tillæg for afdragsfrihed på hvert interval', () => {
    expect(bidrag(b, 800_000, true) - bidrag(b, 800_000, false)).toBeCloseTo(200_000 * 0.0002 + 200_000 * 0.0065, 5)
  })
  it('60 % realkredit med større forældrelån giver lavere egenbetaling', () => {
    const r80 = beregn(inp())
    const r60 = beregn(inp({ realkreditAndel: 60, foraeldrelaan: 750_000 }))
    expect(r60.aarListe[0].likviditet).toBeGreaterThan(r80.aarListe[0].likviditet)
  })
  it('advarer om lang afdragsfrihed over 60 %', () => {
    expect(beregn(inp({ afdragsfriAar: 20 })).advarsler.join(' ')).toMatch(/60 %/)
    expect(beregn(inp({ afdragsfriAar: 20, realkreditAndel: 60, foraeldrelaan: 750_000 })).advarsler.join(' ')).not.toMatch(/afdragsfrie år/)
  })
})

import { describe, expect, it } from 'vitest'
import { beregnOverblik, standardOverblik } from './overblik'

describe('overblik', () => {
  const r = beregnOverblik(standardOverblik)
  it('regner overskuddet efter salg, lån, køb og buffer', () => {
    // 6 mio. − 3 % − 1 mio. − 3,25 mio. − købsomkostninger − buffer
    expect(r.overskud).toBeGreaterThan(1_400_000)
    expect(r.overskud).toBeLessThan(1_600_000)
  })
  it('viser fire veje sorteret med den bedste først', () => {
    expect(r.veje).toHaveLength(4)
    for (let i = 1; i < r.veje.length; i++) expect(r.veje[i - 1].familienIAlt).toBeGreaterThanOrEqual(r.veje[i].familienIAlt)
  })
  it('har barnet der køber som den dårligste vej med jeres tal', () => {
    expect(r.veje.at(-1)!.id).toBe('barnKoeber')
  })
  it('giver intet overskud, hvis den nye bolig koster det hele', () => {
    expect(beregnOverblik({ ...standardOverblik, nyBolig: 6_000_000 }).overskud).toBe(0)
  })
})

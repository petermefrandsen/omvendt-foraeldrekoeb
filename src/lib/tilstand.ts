// Gem og del et scenarie: i URL'en (#s=...) og i localStorage.
import { standardInput, type Input } from './beregning'
import { standardForaeldre, type ForaeldreInput } from './arv'
import { standardOverblik, type OverblikInput } from './overblik'

const NOEGLE = 'omvendt-foraeldrekoeb:scenarie'

export interface Scenarie {
  barn: Input
  foraeldre: ForaeldreInput
  overblik: OverblikInput
}

function rens<T extends object>(standard: T, data: unknown): T {
  const ud = { ...standard }
  if (data && typeof data === 'object') {
    for (const k of Object.keys(standard) as (keyof T)[]) {
      const v = (data as Record<string, unknown>)[k as string]
      if (typeof v === typeof standard[k]) (ud as Record<string, unknown>)[k as string] = v
    }
  }
  return ud
}

function fraData(data: unknown): Scenarie {
  const d = (data ?? {}) as Partial<Record<'barn' | 'foraeldre' | 'overblik', unknown>>
  // Ældre links indeholdt kun barnets input direkte.
  const barn = 'barn' in d ? d.barn : data
  return {
    barn: rens(standardInput, barn),
    foraeldre: rens(standardForaeldre, d.foraeldre),
    overblik: rens(standardOverblik, d.overblik),
  }
}

export function indlaes(): Scenarie {
  try {
    const m = location.hash.match(/s=([^&]+)/)
    if (m) return fraData(JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))))
    const gemt = localStorage.getItem(NOEGLE)
    if (gemt) return fraData(JSON.parse(gemt))
  } catch {
    /* ugyldigt scenarie: brug standard */
  }
  return fraData(null)
}

export function gem(s: Scenarie): void {
  try {
    localStorage.setItem(NOEGLE, JSON.stringify(s))
  } catch {
    /* fx privat tilstand */
  }
}

export function delLink(s: Scenarie): string {
  const kode = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(s)))))
  return `${location.origin}${location.pathname}#s=${kode}`
}

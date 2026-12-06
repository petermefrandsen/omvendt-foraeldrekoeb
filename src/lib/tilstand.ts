// Gem og del et scenarie: i URL'en (#s=...) og i localStorage.
import { standardInput, type Input } from './beregning'

const NOEGLE = 'omvendt-foraeldrekoeb:scenarie'

function rens(data: unknown): Input {
  const ud: Input = { ...standardInput }
  if (data && typeof data === 'object') {
    for (const k of Object.keys(standardInput) as (keyof Input)[]) {
      const v = (data as Record<string, unknown>)[k]
      if (typeof v === typeof standardInput[k]) (ud as unknown as Record<string, unknown>)[k] = v
    }
  }
  return ud
}

export function indlaes(): Input {
  try {
    const m = location.hash.match(/s=([^&]+)/)
    if (m) return rens(JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))))
    const gemt = localStorage.getItem(NOEGLE)
    if (gemt) return rens(JSON.parse(gemt))
  } catch {
    /* ugyldigt scenarie: brug standard */
  }
  return { ...standardInput }
}

export function gem(inp: Input): void {
  try {
    localStorage.setItem(NOEGLE, JSON.stringify(inp))
  } catch {
    /* fx privat tilstand */
  }
}

export function delLink(inp: Input): string {
  const kode = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(inp)))))
  return `${location.origin}${location.pathname}#s=${kode}`
}

# Omvendt forældrekøb

Dansk web-app, der regner business casen igennem for et **omvendt forældrekøb**: et barn køber det hus, forældrene bor i, og lejer det ud til dem.

Første udgave er et **forslag** til appen (regler med kilder, beregningsmodel, funktioner, arkitektur og plan) med en tidlig prototype af beregningsmotoren. Siden udgives på GitHub Pages: https://petermefrandsen.github.io/omvendt-foraeldrekoeb/

## Udvikling

```sh
npm install
npm run dev     # lokal udvikling
npm run check   # typetjek
npm run build   # bygger til dist/
```

## Struktur

- `src/lib/satser.ts` – satser for 2026 med kildehenvisninger
- `src/lib/beregning.ts` – beregningsmodel (rene funktioner)
- `src/lib/Prototype.svelte` – interaktiv prototype
- `src/App.svelte` – forslaget
- `.github/workflows/pages.yml` – bygger og udgiver `main` på GitHub Pages

Appen er et beregningsværktøj, ikke skatte- eller juridisk rådgivning.

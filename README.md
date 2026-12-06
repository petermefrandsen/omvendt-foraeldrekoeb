# Omvendt forældrekøb

Dansk web-app, der regner business casen igennem for et **omvendt forældrekøb**: et barn køber det hus, forældrene bor i, og lejer det ud til dem.

Appen har tre faner: **Beregner** (input, månedsbudget, dækningsleje, grafer, salg og afkast, gode råd) , **Arv og boafgift** (hvad familien har tilbage efter boafgift og skat) og **Regler og model** (de danske regler for 2026 med kilder, beregningsmodel og plan). Siden udgives på GitHub Pages: https://petermefrandsen.github.io/omvendt-foraeldrekoeb/

## Udvikling

```sh
npm install
npm run dev     # lokal udvikling
npm run check   # typetjek
npm test        # tests af beregningerne
npm run build   # bygger til dist/
```

## Struktur

- `src/lib/satser.ts` – satser for 2026 med kildehenvisninger
- `src/lib/beregning.ts` – beregningsmodel (rene funktioner), testet i `beregning.test.ts`
- `src/lib/Beregner.svelte` – beregneren, `LinjeGraf`/`SoejleGraf` – grafer, `tilstand.ts` – deling og lokal lagring
- `src/lib/arv.ts` + `src/lib/Arv.svelte` – arv og boafgift: sammenligning af forløb
- `src/lib/Forslag.svelte` – regler, model og plan
- `.github/workflows/pages.yml` – bygger og udgiver `main` på GitHub Pages

Appen er et beregningsværktøj, ikke skatte- eller juridisk rådgivning.

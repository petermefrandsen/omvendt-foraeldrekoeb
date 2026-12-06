// Satser og regler for 2026. Hver sats har en kilde, så de kan efterprøves og opdateres årligt.
// Bemærk: Satser markeret "verificeres" er fundet i sekundære kilder eller er skøn.

export interface Sats {
  navn: string
  vaerdi: number
  enhed: 'kr' | '%' | '‰' | 'kr/md'
  kilde: string
  kildeUrl: string
  note?: string
  verificeres?: boolean
}

export const satser2026 = {
  gaveAfgiftsfriBarn: {
    navn: 'Afgiftsfri gave pr. forælder til barn',
    vaerdi: 80_600,
    enhed: 'kr',
    kilde: 'Skattestyrelsen: Gaver – så meget må du give i 2026',
    kildeUrl: 'https://skat.dk/borger/gaver-gevinster-og-legater/gaver-saa-meget-maa-du-give',
    note: 'Gælder pr. giver. To forældre kan altså give 2 × 80.600 kr. pr. år til hvert barn.',
  },
  gaveAfgiftsfriSvigerbarn: {
    navn: 'Afgiftsfri gave pr. forælder til svigerbarn',
    vaerdi: 28_200,
    enhed: 'kr',
    kilde: 'Skattestyrelsen: Gaver – så meget må du give i 2026',
    kildeUrl: 'https://skat.dk/borger/gaver-gevinster-og-legater/gaver-saa-meget-maa-du-give',
  },
  gaveafgift: {
    navn: 'Gaveafgift over bundfradrag (nærmeste familie)',
    vaerdi: 15,
    enhed: '%',
    kilde: 'Skattestyrelsen: Gaver – så meget må du give i 2026',
    kildeUrl: 'https://skat.dk/borger/gaver-gevinster-og-legater/gaver-saa-meget-maa-du-give',
  },
  tinglysningSkoedeFast: {
    navn: 'Tinglysning af skøde, fast afgift',
    vaerdi: 1_850,
    enhed: 'kr',
    kilde: 'TAX.DK: Tinglysningsafgift',
    kildeUrl: 'https://tax.dk/skat/tinglysningsafgift.htm',
    verificeres: true,
  },
  tinglysningSkoedePct: {
    navn: 'Tinglysning af skøde, variabel afgift',
    vaerdi: 0.6,
    enhed: '%',
    kilde: 'TAX.DK: Tinglysningsafgift',
    kildeUrl: 'https://tax.dk/skat/tinglysningsafgift.htm',
    note: 'Af købesummen, dog mindst af den senest offentliggjorte ejendomsværdi.',
  },
  tinglysningPantFast: {
    navn: 'Tinglysning af pant, fast afgift',
    vaerdi: 1_825,
    enhed: 'kr',
    kilde: 'Skattestyrelsen: Tinglysningsafgift – ny afgiftssats pr. 1. januar 2026',
    kildeUrl:
      'https://skat.dk/erhverv/afgifter-paa-varer-og-ydelser-punktafgifter/nyhedsbrev-afgifter/tinglysningsafgift-ny-afgiftssats-pr-1-januar-2026',
  },
  tinglysningPantPct: {
    navn: 'Tinglysning af pant, variabel afgift',
    vaerdi: 1.25,
    enhed: '%',
    kilde: 'Skattestyrelsen: Tinglysningsafgift – ny afgiftssats pr. 1. januar 2026',
    kildeUrl:
      'https://skat.dk/erhverv/afgifter-paa-varer-og-ydelser-punktafgifter/nyhedsbrev-afgifter/tinglysningsafgift-ny-afgiftssats-pr-1-januar-2026',
    note: 'Sænket fra 1,45 % til 1,25 % pr. 1.1.2026. Enkelte sekundære kilder angiver stadig 1,5 %.',
  },
  amBidrag: {
    navn: 'Arbejdsmarkedsbidrag',
    vaerdi: 8,
    enhed: '%',
    kilde: 'Nordea: Nye skattegrænser og fradragssatser',
    kildeUrl:
      'https://www.nordea.com/da/nyhed/nye-skattegraenser-og-fradragssatser-danskerne-faar-flere-penge-mellem-haenderne',
  },
  bundskat: {
    navn: 'Bundskat',
    vaerdi: 12.01,
    enhed: '%',
    kilde: 'Skattestyrelsen: Bundskat, mellemskat, topskat og toptopskat',
    kildeUrl: 'https://skat.dk/hjaelp/bundskat-mellemskat-topskat-og-toptopskat',
  },
  mellemskatGraense: {
    navn: 'Mellemskat (7,5 %) over',
    vaerdi: 641_200,
    enhed: 'kr',
    kilde: 'Skattestyrelsen: Bundskat, mellemskat, topskat og toptopskat',
    kildeUrl: 'https://skat.dk/hjaelp/bundskat-mellemskat-topskat-og-toptopskat',
    note: 'Personlig indkomst efter AM-bidrag.',
  },
  topskatGraense: {
    navn: 'Topskat (7,5 %) over',
    vaerdi: 777_900,
    enhed: 'kr',
    kilde: 'Skattestyrelsen: Bundskat, mellemskat, topskat og toptopskat',
    kildeUrl: 'https://skat.dk/hjaelp/bundskat-mellemskat-topskat-og-toptopskat',
  },
  rentefradragGraense: {
    navn: 'Grænse for ekstra fradragsværdi af renter (enlig)',
    vaerdi: 50_000,
    enhed: 'kr',
    kilde: 'TAX.DK: Skatteberegning 2026',
    kildeUrl: 'https://tax.dk/beregn/skat26.htm',
    note: 'Ca. 33 % fradragsværdi under grænsen, ca. 25 % over (afhænger af kommuneskat). Dobbelt grænse for ægtefæller.',
    verificeres: true,
  },
  rentefradragEkstra: {
    navn: 'Ekstra fradragsværdi for renter under grænsen',
    vaerdi: 8,
    enhed: '%',
    kilde: 'TAX.DK: Skatteberegning 2026 (nedslag for negativ nettokapitalindkomst)',
    kildeUrl: 'https://tax.dk/beregn/skat26.htm',
    note: 'Lægges oven i kommuneskatten, så fradraget er ca. 33 % op til grænsen.',
    verificeres: true,
  },
  kapitalBundbeloeb: {
    navn: 'Bundbeløb for kapitalindkomst i mellemskattegrundlaget',
    vaerdi: 55_000,
    enhed: 'kr',
    kilde: 'Skattestyrelsen: Bundskat, mellemskat, topskat og toptopskat',
    kildeUrl: 'https://skat.dk/hjaelp/bundskat-mellemskat-topskat-og-toptopskat',
    note: 'Dobbelt for ægtefæller. Bruges ved skat af avance ved salg.',
  },
  boafgiftBundfradrag: {
    navn: 'Bundfradrag for boafgift pr. dødsbo',
    vaerdi: 392_300,
    enhed: 'kr',
    kilde: 'Ældre Sagen: Boafgift og bundfradrag',
    kildeUrl: 'https://www.aeldresagen.dk/viden-og-raadgivning/vaerd-at-vide/a/arv-testamente-doedsbo-gaver/boafgift/boafgift-og-bundfradrag',
    note: 'Boafgift er 15 % af boet over bundfradraget. Ved uskiftet bo giver det sidste dødsfald to bundfradrag.',
  },
  aeldrecheck: {
    navn: 'Ældrecheck (fuld, før skat)',
    vaerdi: 26_900,
    enhed: 'kr',
    kilde: 'borger.dk: Folkepension – ældrecheck',
    kildeUrl: 'https://www.borger.dk/pension-og-efterloen/folkepension-oversigt/folkepension-aeldrecheck',
  },
  aeldrecheckFormuegraense: {
    navn: 'Grænse for likvid formue, ældrecheck',
    vaerdi: 108_000,
    enhed: 'kr',
    kilde: 'borger.dk: Folkepension – ældrecheck',
    kildeUrl: 'https://www.borger.dk/pension-og-efterloen/folkepension-oversigt/folkepension-aeldrecheck',
    note: 'Opgøres 1. januar, samlet for par. Friværdi tæller ikke. Lån til børn vurderes konkret.',
  },
  pensionistlaanRente: {
    navn: 'Rente på pensionistlån til grundskyld (efter 25 % nedslag)',
    vaerdi: 2.16,
    enhed: '%',
    kilde: 'Ældre Sagen: Pensionistlån og indefrysning af grundskyld',
    kildeUrl: 'https://www.aeldresagen.dk/viden-og-raadgivning/vaerd-at-vide/s/skat/ejendomsskat/pensionistlaan-indefrysning-grundskyld',
    note: '2,88 % i 2026 med 25 % nedslag. Lånet forfalder ved salg.',
  },
  ejendomsvaerdiskatLav: {
    navn: 'Ejendomsværdiskat, lav sats',
    vaerdi: 0.51,
    enhed: '%',
    kilde: 'Nordea: Millionærknækket sænkes i 2026',
    kildeUrl: 'https://www.nordea.com/da/nyhed/millionaerknaekket-saenkes-i-2026-flere-boligejere-skal-betale-den-hoeje-sats',
    note: 'Betales IKKE af barnet, når boligen udlejes til forældrene (skat.dk). Vises kun til sammenligning med forældrenes nuværende udgift.',
  },
  ejendomsvaerdiskatHoej: {
    navn: 'Ejendomsværdiskat, høj sats over 9.007.000 kr. (efter 20 % rabat)',
    vaerdi: 1.4,
    enhed: '%',
    kilde: 'Nordea: Millionærknækket sænkes i 2026',
    kildeUrl: 'https://www.nordea.com/da/nyhed/millionaerknaekket-saenkes-i-2026-flere-boligejere-skal-betale-den-hoeje-sats',
  },
  ejendomsavanceTillaeg: {
    navn: 'Tillæg til anskaffelsessum pr. ejerår',
    vaerdi: 10_000,
    enhed: 'kr',
    kilde: 'Skattestyrelsen: Forældrekøb',
    kildeUrl: 'https://skat.dk/borger/bolig-og-ejendomme/koeb-af-bolig/foraeldrekoeb',
  },
  boligydelseMaks: {
    navn: 'Boligydelse til folkepensionist, maks.',
    vaerdi: 5_113,
    enhed: 'kr/md',
    kilde: 'borger.dk: Boligstøtte som pensionist (2027-sats)',
    kildeUrl:
      'https://www.borger.dk/bolig-og-flytning/boligstoette-oversigt/boligstoette-i-saerlige-situationer/boligstoette-saerligt-for-dig-der-er-pensionist',
    note: 'Afhænger af husstandsindkomst, formue, areal og husleje. Leje fra eget barn skal afklares med Udbetaling Danmark.',
    verificeres: true,
  },
} satisfies Record<string, Sats>

export type SatsNoegle = keyof typeof satser2026

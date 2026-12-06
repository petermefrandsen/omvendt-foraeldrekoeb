// Overblik: forældrene sælger deres hus og køber et nyt. Fire veje sammenlignes ud fra få, letforståelige tal.
import { beregnArv, boafgift, laanPlan, standardForaeldre } from './arv'
import { standardInput } from './beregning'
import { satser2026 as S } from './satser'

export interface OverblikInput {
  salgspris: number // det nuværende hus
  restgaeld: number // lån i det nuværende hus
  nyBolig: number // pris på den nye bolig
  buffer: number // penge de beholder på kontoen (under grænsen for ældrecheck)
  tilbagebetalingMd: number // hvad barnet betaler tilbage pr. md. på det rentefri lån
  markedsleje: number // husleje pr. md., hvis barnet køber og forældrene lejer
  aar: number // hvor mange år regner vi frem
  par: boolean
}

export const standardOverblik: OverblikInput = {
  salgspris: 6_000_000,
  restgaeld: 1_000_000,
  nyBolig: 3_250_000,
  buffer: 50_000,
  tilbagebetalingMd: 7_500,
  markedsleje: 15_000,
  aar: 20,
  par: true,
}

export type VejId = 'laan' | 'huset' | 'invester' | 'barnKoeber'

export interface Vej {
  id: VejId
  titel: string
  kort: string // én sætning
  familienIAlt: number // efter boafgift og skat, inkl. ældrecheck
  boafgift: number
  maanedligePenge: string // hvad betyder det for deres månedlige økonomi
  aeldrecheck: string
  tryghed: string
  hvisEnDoer: string
  ulemper: string
}

export interface OverblikResultat {
  overskud: number
  salgsomkostninger: number
  koebsomkostninger: number
  veje: Vej[] // sorteret efter familienIAlt, bedst først
}

const kr = (n: number) => new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' kr.'
const mio = (n: number) => (n / 1e6).toFixed(1).replace('.', ',') + ' mio. kr.'
const aarTxt = (x: number) => x.toFixed(0) + ' år'

export function beregnOverblik(o: OverblikInput): OverblikResultat {
  const salgsomkostninger = o.salgspris * 0.03
  const koebsomkostninger = S.tinglysningSkoedeFast.vaerdi + (S.tinglysningSkoedePct.vaerdi / 100) * o.nyBolig + 15_000
  const overskud = Math.max(0, o.salgspris - salgsomkostninger - o.restgaeld - o.nyBolig - koebsomkostninger - o.buffer)
  const n = Math.max(1, o.aar)
  const check = S.aeldrecheck.vaerdi
  const checkMd = kr(check / 12)

  const f = {
    ...standardForaeldre,
    par: o.par,
    harHus: false,
    husvaerdi: o.nyBolig,
    likvidFormue: o.buffer,
    laanTilBarn: overskud,
    tilbagebetalingMd: o.tilbagebetalingMd,
    gaverPrAar: 0,
  }
  const barn = { ...standardInput, horisont: n }
  const plan = laanPlan(f, barn)
  const indfriet = plan.aarTilIndfriet
  const egenTomAar = plan.aarListe.find((a) => a.egenInvestering <= 0)?.aar

  // 2. Pengene i huset: en dyrere bolig (eller en større udbetaling). Friværdi tæller ikke for ældrechecken.
  //    For at få det samme beløb om måneden låner de det afdragsfrit i boligen (højst 60 %). Renterne lægges til.
  const vaerdi = (t: number) => (o.nyBolig + overskud) * Math.pow(1 + barn.aarligPrisstigning / 100, t)
  const nettoRente = (f.gaveLaanRente / 100) * (1 - (barn.kommuneskat + S.rentefradragEkstra.vaerdi) / 100)
  let husLaan = 0
  let husLaanStopAar: number | null = null
  for (let t = 1; t <= n; t++) {
    husLaan *= 1 + nettoRente
    const plads = 0.6 * vaerdi(t - 1) - husLaan
    if (plads < o.tilbagebetalingMd * 12 && husLaanStopAar === null) husLaanStopAar = t
    husLaan += Math.max(0, Math.min(o.tilbagebetalingMd * 12, plads))
  }
  const bufferN = o.buffer * Math.pow(1 + f.afkast / 100, n)
  const boHus = vaerdi(n) - husLaan + bufferN
  const afgHus = boafgift(boHus, o.par ? 2 : 1)
  const familieHus = boHus - afgHus + check * n

  // 4. Barnet køber, forældrene lejer og investerer det hele.
  const barnKoeber = beregnArv(
    { ...f, likvidFormue: overskud + o.buffer, boligydelse: 0 },
    {
      ...barn,
      koebspris: o.nyBolig,
      maanedligLeje: o.markedsleje,
      markedsleje: o.markedsleje,
      foraeldrelaan: 0,
      antalGivere: 0,
      gaveAar: 0,
    },
  )
  const v4 = barnKoeber.forloeb[2]
  // For at sammenligne lige hæver forældrene også det samme beløb om måneden af deres penge.
  const r = f.afkast / 100
  const haevet = o.tilbagebetalingMd * 12 * (r === 0 ? n : (Math.pow(1 + r, n) - 1) / r)
  const bo4 = v4.boVedDoed - haevet
  const afg4 = boafgift(bo4, o.par ? 2 : 1)
  const familie4 = bo4 - afg4 + v4.barnetsGevinst
  const egenbetalingBarn = -barnKoeber.barn.aarListe[0].likviditet / 12

  const veje: Vej[] = [
    {
      id: 'laan',
      titel: 'Køb selv, og lån overskuddet rentefrit til jeres barn',
      kort: `I køber den nye bolig kontant. De ca. ${mio(overskud)}, der er tilbage, låner I rentefrit til jeres barn, som betaler ${kr(o.tilbagebetalingMd)} tilbage hver måned.`,
      familienIAlt: plan.familieMedLaan,
      boafgift: plan.boafgiftMedLaan,
      maanedligePenge: `I får ${kr(o.tilbagebetalingMd)} om måneden oven i pensionen${indfriet === null ? ` i hele perioden på ${n} år` : ` i ca. ${aarTxt(indfriet)}`}.`,
      aeldrecheck: `I beholder sandsynligvis ældrechecken (ca. ${checkMd} om måneden før skat), fordi pengene ikke står på jeres konto. Skal bekræftes.`,
      tryghed: 'I ejer jeres bolig. Lånet er et anfordringslån: I kan til enhver tid kræve resten betalt tilbage, fx til pleje.',
      hvisEnDoer:
        'Den længstlevende arver alt afgiftsfrit og kan sidde i uskiftet bo. Lånet og de månedlige betalinger fortsætter som før.',
      ulemper:
        'Pengene står hos jeres barn. Går det galt for barnet økonomisk, kan det være svært at få dem tilbage. Kræver et ordentligt gældsbrev og at betalingerne faktisk sker.',
    },
    {
      id: 'huset',
      titel: 'Køb selv, og læg pengene i boligen',
      kort: `I bruger overskuddet på en dyrere bolig (ca. ${mio(o.nyBolig + overskud)}) og låner så pengene til hverdagen i boligen, når I får brug for dem.`,
      familienIAlt: familieHus,
      boafgift: afgHus,
      maanedligePenge: `For at få ${kr(o.tilbagebetalingMd)} om måneden låner I afdragsfrit i boligen (højst 60 % af værdien). Renterne lægges til lånet${husLaanStopAar ? `, og efter ca. ${husLaanStopAar} år er der ikke mere at låne` : ''}.`,
      aeldrecheck: `I beholder ældrechecken (ca. ${checkMd} om måneden før skat), fordi værdien af boligen ikke tæller som formue.`,
      tryghed: 'Alt er jeres, og intet afhænger af jeres barns økonomi. Men I er afhængige af, at banken vil låne jer pengene.',
      hvisEnDoer: 'Den længstlevende arver alt afgiftsfrit og bliver boende.',
      ulemper:
        'Pengene er bundet i boligen. Lånet koster renter, og banken skal sige ja. Hele værdistigningen kommer med i boafgiften.',
    },
    {
      id: 'invester',
      titel: 'Køb selv, og investér overskuddet',
      kort: `I køber den nye bolig kontant og sætter de ca. ${mio(overskud)} i banken eller i investeringer. I hæver ${kr(o.tilbagebetalingMd)} om måneden.`,
      familienIAlt: plan.familieEgenInvestering,
      boafgift: plan.boafgiftEgenInvestering,
      maanedligePenge: `I hæver ${kr(o.tilbagebetalingMd)} om måneden${egenTomAar ? ` i ca. ${aarTxt(egenTomAar)}, så er pengene brugt` : ''}.`,
      aeldrecheck: `I mister ældrechecken (ca. ${checkMd} om måneden før skat), så længe I har over ${kr(S.aeldrecheckFormuegraense.vaerdi)} på kontoen. Afkastet kan også sænke pensionstillægget.`,
      tryghed: 'Pengene er jeres egne og kan bruges med det samme.',
      hvisEnDoer: 'Den længstlevende arver alt afgiftsfrit.',
      ulemper: 'Hele beløbet og afkastet kommer med i boafgiften, og ældrechecken forsvinder i mange år.',
    },
    {
      id: 'barnKoeber',
      titel: 'Jeres barn køber boligen, og I lejer den',
      kort: `Jeres barn køber den nye bolig med lån. I betaler ca. ${kr(o.markedsleje)} i husleje om måneden, investerer hele salgssummen og hæver ${kr(o.tilbagebetalingMd)} om måneden.`,
      familienIAlt: familie4,
      boafgift: afg4,
      maanedligePenge: `I betaler ${kr(o.markedsleje)} i husleje i stedet for ca. ${kr((f.grundskyld + f.ejendomsvaerdiskat + f.forsikring + f.vedligehold + f.oevrige) / 12)} som ejere. Jeres barn skal selv lægge ca. ${kr(Math.max(0, egenbetalingBarn))} om måneden det første år.`,
      aeldrecheck: 'I mister ældrechecken, fordi I har mange penge på kontoen. Boligydelse får I næppe af samme grund.',
      tryghed: 'Som lejere er I godt beskyttet af lejeloven, men I ejer ikke jeres bolig.',
      hvisEnDoer: 'Den længstlevende fortsætter lejemålet. Hvis jeres barn dør, ejes boligen af barnets dødsbo, men lejekontrakten gælder fortsat.',
      ulemper:
        'Jeres barn betaler ca. 42 % i skat af lejeoverskuddet og skat af en gevinst ved salg. Det koster familien langt mere, end der spares i boafgift.',
    },
  ]
  veje.sort((a, b) => b.familienIAlt - a.familienIAlt)
  return { overskud, salgsomkostninger, koebsomkostninger, veje }
}

export interface Undersoeg {
  hvad: string
  hvorfor: string
  hvem: string
}

export const tjekliste: Undersoeg[] = [
  {
    hvad: 'Tæller et rentefrit lån til jeres barn som formue ved ældrechecken?',
    hvorfor: 'Hele fordelen ved lånet afhænger af, at I beholder ældrechecken. Reglen er, at det vurderes konkret.',
    hvem: 'Udbetaling Danmark, Pension (kontakt via borger.dk)',
  },
  {
    hvad: 'Hvor meget får I i folkepension, pensionstillæg og ældrecheck i dag, og hvad sker der, hvis I får renteindtægter?',
    hvorfor: 'Renter og afkast tæller som indkomst og kan sænke pensionstillægget.',
    hvem: 'Udbetaling Danmark og jeres pensionsoversigt på borger.dk',
  },
  {
    hvad: 'Gældsbrev for det rentefri anfordringslån',
    hvorfor: 'Lånet skal være skriftligt og kunne kræves tilbage når som helst. Det må ikke stå, at gælden nedskrives med gaver.',
    hvem: 'Advokat (fx jeres egen eller en familieadvokat)',
  },
  {
    hvad: 'Testamente og uskiftet bo',
    hvorfor: 'Sikrer at den længstlevende kan blive siddende, og at lånet behandles som I ønsker, når I begge er gået bort.',
    hvem: 'Advokat',
  },
  {
    hvad: 'Salgspris, salgsomkostninger og pris på den nye bolig',
    hvorfor: 'Overskuddet styrer alle beregninger. Appen regner med 3 % i salgsomkostninger.',
    hvem: 'Ejendomsmægler og boligadvokat',
  },
  {
    hvad: 'Mulighed for lån i friværdien senere (afdragsfrit, højst 60 %)',
    hvorfor: 'Hvis pengene lægges i boligen, er det sådan, I får fat i dem igen.',
    hvem: 'Jeres bank eller realkreditinstitut',
  },
  {
    hvad: 'Kan jeres barn betale det aftalte beløb hver måned i mange år?',
    hvorfor: 'Betalingerne er jeres tilskud til pensionen. Barnet skal kunne betale, også hvis det bliver arbejdsløst.',
    hvem: 'Jeres barn og barnets bank',
  },
  {
    hvad: 'Hvis jeres barn skal købe: lån, skat af udlejning og markedsleje',
    hvorfor: 'Kun relevant, hvis I overvejer den vej. Lejen skal være markedsleje, og barnet skal føre regnskab.',
    hvem: 'Barnets bank og en revisor',
  },
]

export const ordforklaring: [string, string][] = [
  ['Boafgift', `Afgift på arv. 15 % af det, der er tilbage, når man har trukket ${kr(S.boafgiftBundfradrag.vaerdi)} fra pr. dødsbo (2026). Ægtefæller betaler ingen boafgift.`],
  ['Uskiftet bo', 'Når den ene dør, kan den længstlevende overtage det hele uden at dele arven med børnene. Ved det sidste dødsfald får man så to bundfradrag.'],
  ['Ældrecheck', `Et ekstra beløb til folkepensionister med få penge på kontoen, op til ${kr(S.aeldrecheck.vaerdi)} om året før skat (2026). Man må højst have ${kr(S.aeldrecheckFormuegraense.vaerdi)} i "likvid formue" den 1. januar.`],
  ['Likvid formue', 'Penge på konto, aktier, obligationer og lignende. Værdien af ens bolig tæller ikke med.'],
  ['Anfordringslån', 'Et lån, som långiver kan kræve betalt tilbage når som helst.'],
  ['Gældsbrev', 'Et skriftligt bevis på lånet: hvem der skylder hvad, og på hvilke vilkår.'],
  ['Friværdi', 'Boligens værdi minus gælden i den.'],
  ['Markedsleje', 'Den husleje, en fremmed lejer ville betale for boligen.'],
]

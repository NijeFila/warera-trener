export interface GuidePoint {
  title: string;
  body: string;
}

import type { GameConfigResponse, PriceMap } from "../api/warera/types";

export interface FormulaCard {
  title: string;
  formula: string;
  example: string;
}

export interface CostRoadmapRow {
  step: number;
  phase: "Jezgro" | "Eko širenje" | "Pun eko plan";
  action: string;
  concreteCost: number;
  steelCost: number;
  investmentActions: number;
  dailyPpGain: number;
  /** Break-room rows add places for employees instead of automation output. */
  employeeSlotsGain: number;
  estimatedGold: number | null;
  goldPerDailyPp: number | null;
}

type RoadmapRules = Pick<GameConfigResponse, "company" | "upgradesConfig">;

export const whatsNew: GuidePoint[] = [
  {
    title: "Regrutovanje košta energiju, zaposlenje ne",
    body: "Tri kandidata koštaju 10 energije, a nova trojka još 10. Kandidat pokazuje sve podatke i platu, a zaposlenje je besplatno. Besplatnih dnevnih lista više nema.",
  },
  {
    title: "Liderstvo je sada deo menadžmenta",
    body: "Menadžment pored +2% proizvodnje zaposlenih daje i bolje karte na treningu, bolje kandidate i veću šansu za dobre događaje. Za početnika i dalje nije prioritet.",
  },
  {
    title: "Porez manje kvari sreću",
    body: "Porez na platu oduzima zaposlenima porez² ÷ 60 sreće: 10% poreza košta 1,67 sreće, a 30% košta 15. Svaki poen odgovornosti zaposlenog dodaje 3 sreće.",
  },
  {
    title: "Strateški resursi dižu veštine",
    body: "Država ili alijansa koja drži strateške resurse daje građanima bonus po nivou: retke zemlje +3 proizvodnje, litijum +10 energije, zlato +1 menadžmenta. To direktno diže samostalni rad.",
  },
  {
    title: "Više novca iz misija, manje iz kalendara",
    body: "Završen set dnevnih misija nosi 25 novca, nedeljni 80, a mesečni 50 i 5 kutija. Dnevni kalendar je prepolovljen: 5 do 50 novca dnevno.",
  },
  {
    title: "Novac za nove igrače",
    body: "Vodiči u igri plaćaju 2 novca po koraku, najviše 98. Igrači od nivoa 15 mogu novajlijama od nivoa 2 do 10, u prvih 7 dana, da pošalju 10 do 30 novca i 20 XP.",
  },
  {
    title: "Nedeljna liga",
    body: "Svake nedelje se takmičiš u šteti sa desetak igrača svog nivoa, a računa se svaki udarac, i onaj iz misija. Prva tri mesta nose 150, 105 i 75 novca uz kutije, a mesta od 4. do 9. od 54 do 12 novca.",
  },
  {
    title: "Isključene firme stoje",
    body: "Kada imaš više firmi nego što ti Broj kompanija dozvoljava, višak se isključi. Isključena firma ne proizvodi, a zaposleni u njoj ne rade, ne treniraju i ne stare.",
  },
  {
    title: "Alat radi u svakoj firmi, craft od nivoa 7",
    body: "Svaki alat sada radi u svakoj firmi. Craft se otvara na nivou 7, a alat se pravi od tool scrapova i čelika.",
  },
  {
    title: "Mastery umesto prestiža",
    body: "Najviši nivo je 70. Od nivoa 51 svaki nivo daje mastery poen umesto skill poena, a prestiž više ne postoji.",
  },
];

export const beginnerMistakes: GuidePoint[] = [
  {
    title: "Full ratni skilovi na startu",
    body: "Ako si prve poene potrošio na rat, iskoristi skill reset i prebaci ih u energiju i proizvodnju. Bez njih ćeš kasnije stalno ostajati bez para.",
  },
  {
    title: "Puna energija koja stoji",
    body: "Energija se puni 10% na sat i staje kada je puna. Ako ne uđeš u igru ceo dan, izgubiš više od polovine dnevnog samostalnog rada.",
  },
  {
    title: "Neuloženi skill poeni",
    body: "Poen koji čeka ne radi ništa. Svaki poen u energiju ili proizvodnju odmah diže samostalni rad, a mesto za firmu kupuj tek kada ti plan traži novu firmu.",
  },
  {
    title: "Otvaranje kutija prerano",
    body: "Kutije su kocka. Na početku ih sačuvaj ili prodaj, jer će ti zlato za firme više značiti od nasumičnog loota.",
  },
  {
    title: "Jedenje skupe hrane bez razloga",
    body: "Jedi kada ti treba za misiju ili nešto što si već isplanirao. Skupa hrana ti na početku samo pojede zlato.",
  },
  {
    title: "Ignorisanje misija",
    body: "Preskočen dnevni ili nedeljni XP ne možeš da vratiš. Bez njega sporije dobijaš skill poene i kasnije otključavaš bolje firme.",
  },
  {
    title: "Zaboravljene prekretnice",
    body: "Prekretnice se ispune same, ali XP dobijaš tek kada ih preuzmeš. Nakupljeni nivoi ume da budu vredniji od celog dnevnog seta misija.",
  },
  {
    title: "Rano trošenje u ratu Srbije",
    body: "To što je država u ratu ne znači da odmah treba da potrošiš sve na pucanje. Bez naloga i opreme koji to mogu da isprate, dobićeš vrlo malo zauzvrat.",
  },
  {
    title: "Multi nalozi",
    body: "Nemoj ni da pokušavaš. Igra dobro prepoznaje povezane naloge, pa lako možeš da dobiješ ban na svakom od njih.",
  },
];
export const betterMoves: GuidePoint[] = [
  {
    title: "Pitaj ljude na Discordu",
    body: "Na Discordu ćeš najbrže dobiti odgovor, naročito ako tačno napišeš šta te muči oko firme, marketa ili misije.",
  },
  {
    title: "Rerolaj jednu besplatnu lošu misiju",
    body: "Ako je misija preskupa za nov nalog, recimo traži da pojedeš skupu ribu, potroši besplatan reroll.",
  },
  {
    title: "Pucaj bez opreme ili sa sivom",
    body: "Na početku pucaj zbog misije ili loota, bez skupe opreme. Zlato ti je tada potrebnije za firme.",
  },
];

export const quickIntro: GuidePoint[] = [
  {
    title: "WarEra ukratko",
    body: "U WarEra-i vodiš građanina kroz ekonomiju, rat i politiku. Nov nalog prvo treba da stane na noge kroz firme.",
  },
  {
    title: "Šta zapravo radiš na eko buildu",
    body: "Gradiš firme i ono što zarade ulažeš u sledeće proširenje. Kada ekonomija proradi, lakše plaćaš opremu i zalihe za rat.",
  },
];

export const missionFocus: GuidePoint[] = [
  {
    title: "XP ti stiže iz tri izvora",
    body: "Misije, dnevna nagrada i prekretnice. Samostalni rad ti donosi proizvodnju, ali ne i XP, pa nemoj da računaš na njega za nivo.",
  },
  {
    title: "Ne preskači misije",
    body: "Dnevne i nedeljne misije su najveći redovan izvor XP-a. Više XP-a znači više skill poena, a oni ti ranije otključavaju firme koje više proizvode.",
  },
  {
    title: "Mesečne misije su najveći paket",
    body: "Mesečni set traje ceo mesec i nosi najviše XP-a od svih. Nemoj da ga ostaviš za poslednji dan, jer neki zadaci traže dane rada.",
  },
  {
    title: "Prekretnice se pune same",
    body: "Prekretnice broje koliko si puta proizveo, rastavio, jeo ili otvorio kutiju. Svaki novi nivo prekretnice nosi 10 XP puta redni broj tog nivoa, pa kasniji nivoi vrede sve više. Ne zaboravi da ih preuzmeš.",
  },
  {
    title: "Dnevnu nagradu uzimaj svaki dan",
    body: "Nagrada ide u nizu od sedam dana. XP je isti svakog dana, ali novac, kutije i gemovi rastu kako niz odmiče. Ako preskočiš dan, niz se vraća na početak.",
  },
  {
    title: "Market se otključava na nivou 5",
    body: "Na nivou 5 otključavaš market. Do tada ne troši XP prilike, jer ti market daje mnogo više izbora za kupovinu i prodaju.",
  },
];

export const economyLoop: GuidePoint[] = [
  {
    title: "Prve dve firme: gvožđe i čelik",
    body: "Igra ti daje firmu za gvožđe, a početnih 100 betona gradi drugu za čelik. Podigni ih na automatizaciju 3 i svaki dan troši energiju na samostalni rad.",
  },
  {
    title: "Zatim krečnjak i beton",
    body: "Beton gradi svaku sledeću firmu. Kada ti treba više firmi, dodaj krečnjak i beton ili beton kupi na marketu.",
  },
  {
    title: "Popuni mesta za zaposlene",
    body: "Svaka firma ima mesto za jednog zaposlenog. Tri kandidata koštaju 10 energije, a break room 2 dodaj kada je firma na automatizaciji 4.",
  },
  {
    title: "Ponavljaj do 6 firmi sa automatizacijom 5",
    body: "Dodaj nove firme i podiži automatizaciju čim možeš. Prva veća stanica je 6 firmi sa automatizacijom 5, a na aktivnom nalogu stižeš do nje oko nivoa 18.",
  },
];

export const skillBasics: GuidePoint[] = [
  {
    title: "Energija",
    body: "100, plus 10 po nivou. Troši se po 10 na samostalni rad, regrutovanje i trening zaposlenih, a puni se 10% na sat.",
  },
  {
    title: "Proizvodnja",
    body: "Koliko PP dobijaš po jednom samostalnom radu: 30, plus 3 po nivou. Sa energijom zajedno određuje tvoj dnevni rad, pa ih diži naizmenično.",
  },
  {
    title: "Broj kompanija",
    body: "Ova veština određuje koliko firmi možeš da imaš. Dodaj poene kada plan traži sledeću fabriku, ne ranije.",
  },
  {
    title: "Menadžment",
    body: "Daje +2% proizvodnje zaposlenih po poenu, bolje karte na treningu i bolje kandidate, i osnova je plate menadžera. Na početku vredi manje od energije i proizvodnje.",
  },
];

export const faqCards: GuidePoint[] = [
  {
    title: "Kako se obnavlja energija?",
    body: "Svakog sata dobiješ 10% maksimalne energije. Kada je bar pun, sledeća obnova propada.",
  },
  {
    title: "Koliko košta skill reset?",
    body: "Cena je broj potrošenih skill poena podeljen sa 2.",
  },
  {
    title: "Šta mi znači MU?",
    body: "Headquarters tvoje vojne jedinice daje bonus na damage u borbi, najviše 20%.",
  },
  {
    title: "Šta je bounty?",
    body: "Bounty je nagrada za pucanje. Ako piše 0.1g, dobijaš 0.1g na svakih 1000 DMG. Oko 0.7g i više se obično smatra dobrim.",
  },
  {
    title: "Koliko košta zapošljavanje?",
    body: "Tri kandidata koštaju 10 energije, a nova trojka još 10. Samo zaposlenje je besplatno.",
  },
  {
    title: "Kada zaposleni daju otkaz?",
    body: "Ispod 30 sreće zaposleni svakog sata može da ode, i to verovatnije što je nesrećniji. Sreću obaraju porez, pun magacin, neplaćena plata, selidba firme i napad na region.",
  },
  {
    title: "Šta je break room?",
    body: "Unapređenje firme koje određuje broj zaposlenih: nivo 1 je jedan zaposleni, nivo 2 dva za 20 čelika, nivo 3 tri za 80 čelika.",
  },
  {
    title: "Kada se nalog vodi kao neaktivan?",
    body: "Posle 3 dana, odnosno 72 sata bez aktivnosti.",
  },
  {
    title: "Kako se računa development nacije?",
    body: "Formula je ((population × avgLevel) / 20) × 0.95. Population ovde znači broj aktivnih igrača level 3+ u državi.",
  },
];

export const homeAndTaxes: GuidePoint[] = [
  {
    title: "Matična regija",
    body: "Firma u matičnoj regiji tvoje države daje zaposlenima +5%, a porez sa njihovih plata ide tvojoj državi. Ako firma ima besplatnu selidbu, trener to piše na njenoj kartici.",
  },
  {
    title: "Porez na platu i sreća",
    body: "Država uzima porez sa plata zaposlenih. Zaposleni gube porez² ÷ 60 sreće, a svaki poen sreće ispod 50 je 1% manje proizvodnje.",
  },
  {
    title: "Strateški resursi",
    body: "Daju bonus svim građanima države ili alijanse koja ih drži: 1, 4 i 9 primeraka daju nivo 1, 2 i 3. Za ekonomiju su važne retke zemlje (+3 proizvodnje), litijum (+10 energije) i zlato (+1 menadžmenta).",
  },
  {
    title: "Vrsta vlade",
    body: "Države sada biraju vrstu vlade umesto etike stranke. Ona menja prihode i ratne bonuse države, ali ne i tvoj dnevni plan na početku.",
  },
];

export const warNotes: GuidePoint[] = [
  {
    title: "Pilula",
    body: "Pilula daje 60% više damage-a tokom 8 sati, pa zatim 80% manje tokom 16 sati. Koristi je u dogovoru sa komandirima, najčešće između 12:00 i 18:00.",
  },
  {
    title: "Tok buff/debuff ciklusa",
    body: "Pre pilule napuni health i hunger. Tokom buffa ispucaj zalihe i ono što ti se obnovi. Prvih 6 sati debuffa koristi samo nož ili nešto veoma jeftino, a posle puni barove za sledeći ciklus.",
  },
  {
    title: "Bonus redosled",
    body: "Pre većeg pucanja sačekaj order od MU i države, HQ bonus, sworn enemy i alliance bonus. Bez tih bonusa ista oprema pravi manje štete.",
  },
];

export const gearNotes: GuidePoint[] = [
  {
    title: "Rukavice i čizme",
    body: "Rukavice podižu precision, a čizme dodge. Precision ciljaj oko 95 do 100%. Dodge obično nema smisla dizati mnogo preko 60.",
  },
  {
    title: "Armor i kaciga",
    body: "Armor na pantalonama i panciru obično nema smisla dizati preko 60. Kaciga postaje važnija na višim nivoima, kada već imaš dovoljno precisiona i crit podrške.",
  },
  {
    title: "Craft i stash",
    body: "Možeš da kupuješ scrap i craftuješ bolju opremu, ali rezultat je nasumičan. Zadrži ono što ti odgovara, a višak ponudi prvo svojim igračima.",
  },
  {
    title: "Oprema ispod scrap vrednosti",
    body: "Ako armor ili oružje košta manje od scrap-a koji dobijaš rastavljanjem, razlika može da bude zarada. Fee plaća kupac i već je u ceni opreme koju vidi na marketu.",
  },
];

export const ppFormulas: FormulaCard[] = [
  {
    title: "Samostalni rad dnevno",
    formula: "Energija × 0,1 × 24 ÷ 10 × Proizvodnja",
    example: "Primer: 100 × 0,1 × 24 ÷ 10 × 30 = 720 PP dnevno",
  },
  {
    title: "Vrednost samostalnog rada",
    formula: "PP dnevno × vrednost PP",
    example: "Primer: 720 × 0,10 = 72g dnevno",
  },
  {
    title: "Zaposleni: proizvodnja i plata",
    formula: "Proizvodnja ÷ 4 PP na sat; plata = to × vrednost PP × očekivanje (0,7 do 1,3)",
    example: "Primer: proizvodnja 3 daje 18 PP dnevno, a plata je oko 1,8g dnevno",
  },
  {
    title: "Plata menadžera",
    formula: "Stopa po poenu × poeni menadžmenta, po satu, minus porez",
    example: "Primer: 0,03 × 4 = 0,12g na sat, oko 2,9g dnevno",
  },
];

export const incomeSources: GuidePoint[] = [
  {
    title: "Samostalni rad",
    body: "Najveći izvor za skoro svakog igrača. Prvih nedelja daje preko 80% dnevne proizvodnje, a i kasnije više od polovine.",
  },
  {
    title: "Automatizacija kompanija",
    body: "Automatizacija radi i dok nisi online. Svaki nivo dodaje 24 PP dnevno, oko 2,4g.",
  },
  {
    title: "Zaposleni",
    body: "Plata pokrije osnovni rad, a zarada je u bonusima: menadžment, sreća, alat, dani na istom proizvodu i matična regija. Malo donose, ali daju misije i prekretnice.",
  },
  {
    title: "Posao menadžera",
    body: "Od nivoa 10 vodiš tuđu firmu za malu platu po poenu menadžmenta. Ne troši energiju, pa ide uz samostalni rad.",
  },
  {
    title: "Preprodaja, članci i craft",
    body: "Na marketu možeš da obrćeš jeftinu opremu ili resurse sa malom razlikom u ceni. Počni malim iznosom i ne diraj novac koji čuvaš za firmu.",
  },
];

function steelBetweenLevels(rules: RoadmapRules, fromLevel: number, toLevel: number) {
  let total = 0;
  for (let level = fromLevel + 1; level <= toLevel; level += 1) {
    total += rules.upgradesConfig.automatedEngine.levels[String(level)]?.steelCost ?? 0;
  }
  return total;
}

function breakRoomSteelBetween(rules: RoadmapRules, fromLevel: number, toLevel: number) {
  let total = 0;
  for (let level = fromLevel + 1; level <= toLevel; level += 1) {
    total += rules.upgradesConfig.breakRoom?.levels[String(level)]?.steelCost ?? 0;
  }
  return total;
}

function breakRoomSlotsBetween(rules: RoadmapRules, fromLevel: number, toLevel: number) {
  const levels = rules.upgradesConfig.breakRoom?.levels;
  const slots = (level: number) => levels?.[String(level)]?.stats.maxWorkers ?? level;
  return Math.max(0, slots(toLevel) - slots(fromLevel));
}

function dailyPpBetweenLevels(rules: RoadmapRules, fromLevel: number, toLevel: number) {
  const levels = rules.upgradesConfig.automatedEngine.levels;
  const from = fromLevel <= 0 ? 0 : (levels[String(fromLevel)]?.stats.dailyProd ?? 0);
  const to = levels[String(toLevel)]?.stats.dailyProd ?? from;
  return Math.max(0, to - from);
}

export function buildCostRoadmap(rules: RoadmapRules, prices: PriceMap): CostRoadmapRow[] {
  const constructionStep = rules.company.constructionCostIncreasePerCompany;
  const concretePrice = prices.concrete ?? null;
  const steelPrice = prices.steel ?? null;
  const stages: Array<{
    phase: CostRoadmapRow["phase"];
    action: string;
    companyNumber?: number;
    companyCount: number;
    fromLevel: number;
    toLevel: number;
    breakRoom?: true;
  }> = [
    { phase: "Jezgro", action: "Podigni prvu firmu na AE2", companyCount: 1, fromLevel: 1, toLevel: 2 },
    { phase: "Jezgro", action: "Podigni prvu firmu na AE3", companyCount: 1, fromLevel: 2, toLevel: 3 },
    { phase: "Jezgro", action: "Napravi firmu 2 i odmah je podigni na AE3", companyNumber: 2, companyCount: 1, fromLevel: 0, toLevel: 3 },
    { phase: "Jezgro", action: "Napravi firmu 3 i odmah je podigni na AE3", companyNumber: 3, companyCount: 1, fromLevel: 0, toLevel: 3 },
    { phase: "Jezgro", action: "Podigni prve 3 firme sa AE3 na AE4", companyCount: 3, fromLevel: 3, toLevel: 4 },
    { phase: "Jezgro", action: "Napravi firmu 4 i odmah je podigni na AE4", companyNumber: 4, companyCount: 1, fromLevel: 0, toLevel: 4 },
    { phase: "Jezgro", action: "Napravi firmu 5 i odmah je podigni na AE4", companyNumber: 5, companyCount: 1, fromLevel: 0, toLevel: 4 },
    { phase: "Jezgro", action: "Napravi firmu 6 i odmah je podigni na AE4", companyNumber: 6, companyCount: 1, fromLevel: 0, toLevel: 4 },
    { phase: "Jezgro", action: "Break room 2 u prvih 6 firmi", companyCount: 6, fromLevel: 1, toLevel: 2, breakRoom: true },
    { phase: "Jezgro", action: "Podigni prvih 6 firmi sa AE4 na AE5", companyCount: 6, fromLevel: 4, toLevel: 5 },
    { phase: "Eko širenje", action: "Napravi firmu 7 i odmah je podigni na AE5", companyNumber: 7, companyCount: 1, fromLevel: 0, toLevel: 5 },
    { phase: "Eko širenje", action: "Napravi firmu 8 i odmah je podigni na AE5", companyNumber: 8, companyCount: 1, fromLevel: 0, toLevel: 5 },
    { phase: "Eko širenje", action: "Napravi firmu 9 i odmah je podigni na AE5", companyNumber: 9, companyCount: 1, fromLevel: 0, toLevel: 5 },
    { phase: "Eko širenje", action: "Napravi firmu 10 i odmah je podigni na AE5", companyNumber: 10, companyCount: 1, fromLevel: 0, toLevel: 5 },
    { phase: "Eko širenje", action: "Podigni prvih 10 firmi sa AE5 na AE6", companyCount: 10, fromLevel: 5, toLevel: 6 },
    { phase: "Eko širenje", action: "Break room 2 u firmama 7-10", companyCount: 4, fromLevel: 1, toLevel: 2, breakRoom: true },
    { phase: "Eko širenje", action: "Break room 3 u prvih 10 firmi", companyCount: 10, fromLevel: 2, toLevel: 3, breakRoom: true },
    { phase: "Pun eko plan", action: "Napravi firmu 11 i odmah je podigni na AE6", companyNumber: 11, companyCount: 1, fromLevel: 0, toLevel: 6 },
    { phase: "Pun eko plan", action: "Napravi firmu 12 i odmah je podigni na AE6", companyNumber: 12, companyCount: 1, fromLevel: 0, toLevel: 6 },
    { phase: "Pun eko plan", action: "Podigni svih 12 firmi sa AE6 na AE7", companyCount: 12, fromLevel: 6, toLevel: 7 },
  ];

  return stages.map((stage, index) => {
    const concreteCost = stage.companyNumber ? constructionStep * stage.companyNumber : 0;
    if (stage.breakRoom) {
      const steelCost = breakRoomSteelBetween(rules, stage.fromLevel, stage.toLevel) * stage.companyCount;
      return {
        step: index + 1,
        phase: stage.phase,
        action: stage.action,
        concreteCost,
        steelCost,
        investmentActions: (stage.toLevel - stage.fromLevel) * stage.companyCount,
        dailyPpGain: 0,
        employeeSlotsGain: breakRoomSlotsBetween(rules, stage.fromLevel, stage.toLevel) * stage.companyCount,
        estimatedGold: steelPrice === null ? null : steelCost * steelPrice,
        goldPerDailyPp: null,
      };
    }
    const steelCost = steelBetweenLevels(rules, stage.fromLevel, stage.toLevel) * stage.companyCount;
    const investmentActions = stage.companyNumber
      ? 1 + Math.max(0, stage.toLevel - 1)
      : Math.max(0, stage.toLevel - stage.fromLevel) * stage.companyCount;
    const dailyPpGain = dailyPpBetweenLevels(rules, stage.fromLevel, stage.toLevel) * stage.companyCount;
    const estimatedGold = concretePrice === null || steelPrice === null ? null : concreteCost * concretePrice + steelCost * steelPrice;

    return {
      step: index + 1,
      phase: stage.phase,
      action: stage.action,
      concreteCost,
      steelCost,
      investmentActions,
      dailyPpGain,
      employeeSlotsGain: 0,
      estimatedGold,
      goldPerDailyPp: estimatedGold === null || dailyPpGain <= 0 ? null : estimatedGold / dailyPpGain,
    };
  });
}

import type { GameConfigResponse, PlayerProfile } from "../../api/warera/types";
import { activeCompanies, isBeginnerPlanComplete, labelSkill, type SkillCode, type SkillRoadmapStep, type SkillTarget, type TrainerAdvice } from "./recommend";

// Management has no step in the beginner roadmap, so it is shown but never planned.
export type DisplaySkillCode = SkillCode | "management";

const SKILL_DISPLAY_ORDER: DisplaySkillCode[] = ["production", "energy", "companies", "management"];

function displaySkillLabel(code: DisplaySkillCode): string {
  if (code === "management") return "Menadžment";
  return labelSkill(code);
}

// The game value behind a skill level, e.g. PP per work action rather than the level itself.
function displaySkillValue(code: DisplaySkillCode, profile: PlayerProfile, rules: GameConfigResponse | undefined): number {
  if (code === "companies") return profile.companyLimit;
  if (code === "management") return profile.managementValue;
  return rules?.skills[code]?.levels[String(profile.skills[code])]?.value ?? profile.skills[code];
}

// A first chain is a raw material plus the product made from it: iron and steel (the WarEra
// tutorial) or limestone and concrete.
const FIRST_CHAIN_PAIRS: Array<[string, string]> = [
  ["iron", "steel"],
  ["limestone", "concrete"],
];

function firstChainCount(products: Set<string>) {
  return Math.max(...FIRST_CHAIN_PAIRS.map(([raw, product]) => Number(products.has(raw)) + Number(products.has(product))));
}

export type ProgressSnapshot = {
  capturedAt: string;
  level: number;
  wealth: number;
  companyCount: number;
  automationTotal: number;
};

export type ProgressChange = {
  level: number;
  wealth: number;
  companies: number;
  automation: number;
};

export type GoalId = "market" | "first-chain" | "eco-core" | "eco-10" | "company-space" | "level" | "wealth" | "complete";

export type TrainerGoal = {
  id: GoalId;
  label: string;
  plainReason: string;
  currentLabel: string;
  progress: number;
  complete: boolean;
  etaDays: number | null;
};

export type TrainerAchievement = {
  id: string;
  label: string;
  body: string;
  earned: boolean;
};

export type TrainerLesson = {
  id: string;
  minLevel: number;
  title: string;
  body: string;
  question: string;
  answers: string[];
  correctAnswer: number;
  explanation: string;
};

export type ProgressReport = {
  days: number;
  start: ProgressSnapshot | null;
  end: ProgressSnapshot;
  change: ProgressChange | null;
};

export function createProgressSnapshot(profile: PlayerProfile, capturedAt = new Date()): ProgressSnapshot {
  const companies = activeCompanies(profile);
  return {
    capturedAt: capturedAt.toISOString(),
    level: profile.level,
    wealth: profile.wealth.total,
    companyCount: companies.length,
    automationTotal: companies.reduce((sum, company) => sum + company.aeLevel, 0),
  };
}

export function upsertDailySnapshot(snapshots: ProgressSnapshot[], snapshot: ProgressSnapshot) {
  const byDay = new Map<string, ProgressSnapshot>();
  for (const item of [...snapshots, snapshot]) {
    const day = item.capturedAt.slice(0, 10);
    const current = byDay.get(day);
    if (!current || item.capturedAt > current.capturedAt) byDay.set(day, item);
  }
  return [...byDay.values()]
    .sort((left, right) => left.capturedAt.localeCompare(right.capturedAt))
    .slice(-90);
}

export function compareProgress(previous: ProgressSnapshot, current: ProgressSnapshot): ProgressChange {
  return {
    level: current.level - previous.level,
    wealth: current.wealth - previous.wealth,
    companies: current.companyCount - previous.companyCount,
    automation: current.automationTotal - previous.automationTotal,
  };
}

// The latest snapshot not taken on `now`'s date: change since the previous visit, not since this
// morning.
export function latestPriorDaySnapshot(snapshots: ProgressSnapshot[], now = new Date()): ProgressSnapshot | null {
  const today = now.toISOString().slice(0, 10);
  const prior = snapshots.filter((snapshot) => snapshot.capturedAt.slice(0, 10) !== today);
  return prior.at(-1) ?? null;
}

export type OtherSkillSummary = {
  code: DisplaySkillCode;
  label: string;
  value: number;
  currentLevel: number;
  targetLevel: number | null;
  nextLabel: string | null;
};

// Every skill except the focused one: its level, the game value at that level and the next planned
// step, if any.
export function otherSkills(
  profile: PlayerProfile,
  rules: GameConfigResponse | undefined,
  skillRoadmap: SkillRoadmapStep[],
  focusedCode: SkillCode,
): OtherSkillSummary[] {
  return SKILL_DISPLAY_ORDER.filter((code) => code !== focusedCode).map((code) => {
    const next = skillRoadmap.find((step) => step.code === code && step.status !== "done");
    return {
      code,
      label: displaySkillLabel(code),
      value: displaySkillValue(code, profile, rules),
      currentLevel: profile.skills[code],
      targetLevel: next ? next.level : null,
      nextLabel: next ? next.label : null,
    };
  });
}

// The skill to raise next, in the same shape as otherSkills(). It has no next-step note because
// advice.nextSkillReason covers it.
export function focusSkillSummary(
  profile: PlayerProfile,
  rules: GameConfigResponse | undefined,
  nextSkill: SkillTarget,
): OtherSkillSummary {
  const code = nextSkill.code;
  return {
    code,
    label: displaySkillLabel(code),
    value: displaySkillValue(code, profile, rules),
    currentLevel: profile.skills[code],
    targetLevel: nextSkill.level,
    nextLabel: null,
  };
}

export function estimatedAffordabilityDays(shortfall: number | null, dailyNet: number | null) {
  if (shortfall === null || dailyNet === null || shortfall <= 0 || dailyNet <= 0) return null;
  return Math.ceil(shortfall / dailyNet);
}

export function buildTrainerGoals(profile: PlayerProfile, advice: TrainerAdvice, marketMinLevel = 5): TrainerGoal[] {
  if (isBeginnerPlanComplete(profile)) {
    return [{
      id: "complete",
      label: "Početni plan je završen",
      plainReason: "Nema više obaveznih koraka u početničkom ekonomskom planu.",
      currentLabel: "Sve završeno",
      progress: 1,
      complete: true,
      etaDays: null,
    }];
  }
  const companies = activeCompanies(profile);
  const dailyNet = advice.economySummary.planningIncomePerDay;
  const products = new Set(companies.map((company) => company.itemCode));
  const chainCount = firstChainCount(products);
  const upgradedToFive = companies.filter((company) => company.aeLevel >= 5).length;
  const upgradedToSix = companies.filter((company) => company.aeLevel >= 6).length;
  const coreProgress = Math.min(1, (Math.min(companies.length, 6) / 6 + Math.min(upgradedToFive, 6) / 6) / 2);
  const tenCompanyProgress = Math.min(1, (Math.min(companies.length, 10) / 10 + Math.min(upgradedToSix, 10) / 10) / 2);
  const nextLevelTarget = profile.level >= marketMinLevel ? [10, 15, 20, 25].find((target) => target > profile.level) ?? null : null;
  const wealthTarget = [500, 1_000, 5_000, 10_000, 25_000, 50_000].find((target) => target > profile.wealth.total) ?? 100_000;

  const goals: TrainerGoal[] = [
    {
      id: "market",
      label: "Otključaj market",
      plainReason: "Market ti daje mnogo više mogućnosti za kupovinu i prodaju.",
      currentLabel: profile.level >= marketMinLevel ? "Market je otključan" : `Nivo ${profile.level} od ${marketMinLevel}`,
      progress: Math.min(1, profile.level / marketMinLevel),
      complete: profile.level >= marketMinLevel,
      etaDays: null,
    },
    {
      id: "first-chain",
      label: "Napravi prvi lanac: gvožđe i čelik",
      plainReason: "Firma za sirovinu hrani firmu za proizvod, pa lanac radi i pre marketa. Čelik plaća sva unapređenja.",
      currentLabel: `${chainCount}/2 potrebne firme`,
      progress: chainCount / 2,
      complete: chainCount >= 2,
      etaDays: null,
    },
    {
      id: "eco-core",
      label: "6 firmi sa automatizacijom 5",
      plainReason: "Tih šest firmi može da plati sledeća proširenja.",
      currentLabel: `${Math.min(companies.length, 6)}/6 firmi, ${Math.min(upgradedToFive, 6)}/6 spremno`,
      progress: coreProgress,
      complete: companies.length >= 6 && upgradedToFive >= 6,
      etaDays: null,
    },
    {
      id: "eco-10",
      label: "10 firmi sa automatizacijom 6",
      plainReason: "To je sledeća velika ekonomska prekretnica posle prvih šest firmi.",
      currentLabel: `${Math.min(companies.length, 10)}/10 firmi, ${Math.min(upgradedToSix, 10)}/10 spremno`,
      progress: tenCompanyProgress,
      complete: companies.length >= 10 && upgradedToSix >= 10,
      etaDays: null,
    },
    {
      id: "company-space",
      label: `Popuni svih ${profile.companyLimit} mesta za firme`,
      plainReason: "Iskoristi mesta koja si već otključao pre nego što juriš novi limit.",
      currentLabel: `${companies.length} od ${profile.companyLimit} aktivnih firmi`,
      progress: profile.companyLimit > 0 ? Math.min(1, companies.length / profile.companyLimit) : 1,
      complete: companies.length >= profile.companyLimit,
      etaDays: null,
    },
    ...(nextLevelTarget ? [{
      id: "level" as GoalId,
      label: `Dostigni nivo ${nextLevelTarget}`,
      plainReason: "Novi nivoi donose skill poene i otključavaju sledeće korake razvoja.",
      currentLabel: `Nivo ${profile.level} od ${nextLevelTarget}`,
      progress: Math.min(1, profile.level / nextLevelTarget),
      complete: false,
      etaDays: null,
    }] : []),
    {
      id: "wealth",
      label: `Dostigni ukupnu vrednost od ${wealthTarget.toLocaleString("sr-RS")} G`,
      plainReason: "Ukupna vrednost pokazuje koliko ti nalog stvarno raste.",
      currentLabel: `${profile.wealth.total.toLocaleString("sr-RS", { maximumFractionDigits: 0 })} od ${wealthTarget.toLocaleString("sr-RS")} G`,
      progress: Math.min(1, profile.wealth.total / wealthTarget),
      complete: profile.wealth.total >= wealthTarget,
      etaDays: dailyNet && dailyNet > 0 ? Math.ceil(Math.max(0, wealthTarget - profile.wealth.total) / dailyNet) : null,
    },
  ];
  const coreComplete = companies.length >= 6 && upgradedToFive >= 6;
  return goals.filter((goal) => {
    if (goal.complete) return false;
    if (goal.id === "first-chain" && profile.level > 20) return false;
    if (goal.id === "eco-10" && !coreComplete) return false;
    if (goal.id === "company-space" && profile.level < marketMinLevel) return false;
    return true;
  });
}

export function suggestedGoalId(profile: PlayerProfile, marketMinLevel = 5): GoalId {
  if (isBeginnerPlanComplete(profile)) return "complete";
  const companies = activeCompanies(profile);
  if (profile.level < marketMinLevel) return "market";
  const products = new Set(companies.map((company) => company.itemCode));
  if (profile.level <= 20 && firstChainCount(products) < 2) return "first-chain";
  const upgradedToFive = companies.filter((company) => company.aeLevel >= 5).length;
  if (companies.length < 6 || upgradedToFive < 6) return "eco-core";
  if (profile.level < 25) return "level";
  const upgradedToSix = companies.filter((company) => company.aeLevel >= 6).length;
  if (companies.length < 10 || upgradedToSix < 10) return "eco-10";
  return "wealth";
}

export function buildAchievements(
  profile: PlayerProfile,
  learning: { completedDays: number; masteredLessons: number; journeyComplete: boolean } = { completedDays: 0, masteredLessons: 0, journeyComplete: false },
  marketMinLevel = 5,
): TrainerAchievement[] {
  const products = new Set(profile.companies.map((company) => company.itemCode));
  const automationFive = profile.companies.filter((company) => company.aeLevel >= 5).length;
  return [
    { id: "first-company", label: "Prva firma", body: "Napravio si prvi korak ka sopstvenoj ekonomiji.", earned: profile.companies.length >= 1 },
    { id: "level-three", label: "Nivo 3", body: "Početni koraci su završeni i nalog već dobija svoj pravac.", earned: profile.level >= 3 },
    { id: "market", label: "Market je otvoren", body: "Sada možeš lakše da kupuješ i prodaješ resurse.", earned: profile.level >= marketMinLevel },
    { id: "first-learning-day", label: "Prvi trening znanja", body: "Završio si prvi dnevni set pitanja u treneru.", earned: learning.completedDays >= 1 },
    { id: "first-chain", label: "Prvi samostalni lanac", body: "Sirovina i proizvod od nje sada rade zajedno.", earned: firstChainCount(products) >= 2 },
    { id: "level-ten", label: "Nivo 10", body: "Stigao si do prve velike početničke prekretnice.", earned: profile.level >= 10 },
    { id: "three-companies", label: "Tri firme", body: "Tvoja ekonomija više ne zavisi od samo jedne firme.", earned: profile.companies.length >= 3 },
    { id: "automation-three", label: "Automatizacija 3", body: "Najmanje tri firme rade na automatizaciji 3 ili više.", earned: profile.companies.filter((company) => company.aeLevel >= 3).length >= 3 },
    { id: "level-fifteen", label: "Nivo 15", body: "Završio si veći deo ranog razvoja naloga.", earned: profile.level >= 15 },
    { id: "five-learning-days", label: "Pet dana učenja", body: "Pet puta si završio dnevni set pitanja.", earned: learning.completedDays >= 5 },
    { id: "six-companies", label: "Šest firmi", body: "Osnovna mreža firmi je postavljena.", earned: profile.companies.length >= 6 },
    { id: "automation-five", label: "Stabilna automatizacija", body: "Šest firmi je stiglo do automatizacije 5.", earned: automationFive >= 6 },
    { id: "level-twenty", label: "Nivo 20", body: "Početnička ekonomija sada treba da ima stabilnu osnovu.", earned: profile.level >= 20 },
    { id: "wealth-thousand", label: "Prvih 1.000 G", body: "Ukupna vrednost naloga je prešla 1.000 G.", earned: profile.wealth.total >= 1_000 },
    { id: "wealth-five-thousand", label: "Ukupna vrednost 5.000 G", body: "Ulaganja u firme počinju jasno da se vide.", earned: profile.wealth.total >= 5_000 },
    { id: "level-twenty-five", label: "Nivo 25", body: "Završio si početnički put WarEra Trenera.", earned: profile.level >= 25 },
    { id: "learning-journey", label: "Završen put učenja", body: `Savladao si ceo početnički program: ${learning.masteredLessons} lekcija.`, earned: profile.level >= 25 && learning.journeyComplete },
    { id: "ten-companies", label: "Deset firmi", body: "Izgradio si ozbiljnu ekonomsku mrežu.", earned: profile.companies.length >= 10 },
    { id: "automation-six", label: "Automatizacija 6", body: "Deset firmi je stiglo do automatizacije 6.", earned: profile.companies.filter((company) => company.aeLevel >= 6).length >= 10 },
  ];
}

export function buildLesson(profile: PlayerProfile, advice: TrainerAdvice): TrainerLesson {
  const products = new Set(profile.companies.map((company) => company.itemCode));
  const missingRaw = FIRST_CHAIN_PAIRS.find(([raw, product]) => products.has(product) && !products.has(raw));
  if (missingRaw) {
    const [raw, product] = missingRaw;
    const rawLabel = raw === "iron" ? "gvožđe" : "krečnjak";
    const productLabel = product === "steel" ? "čelik" : "beton";
    return {
      id: `${raw}-chain`,
      minLevel: 0,
      title: `Zašto ti treba firma za ${rawLabel}?`,
      body: `${productLabel[0].toUpperCase()}${productLabel.slice(1)} troši ${rawLabel}. Ako ga sam praviš, manje zavisiš od marketa i proizvodnja lakše radi svaki dan.`,
      question: `Šta je glavni razlog za firmu koja pravi ${rawLabel}?`,
      answers: [`Da ${productLabel} ne ostane bez materijala`, "Da odmah pojačaš ratni damage", "Da otključaš novu državu"],
      correctAnswer: 0,
      explanation: `Tako je. Sopstveni ${rawLabel} drži firmu za ${productLabel} u radu bez stalne kupovine na marketu.`,
    };
  }

  const marketLevel = advice.unlocks?.market ?? 5;
  if (profile.level < marketLevel) {
    return {
      id: "missions-market",
      minLevel: 0,
      title: "Zašto su misije sada najvažnije?",
      body: `Misije daju XP. XP podiže nivo, a nivo ${marketLevel} otključava market i mnogo više mogućnosti za razvoj.`,
      question: "Šta ti najbrže otključava market?",
      answers: ["Skupljanje opreme", "XP iz misija", "Promena države"],
      correctAnswer: 1,
      explanation: "Tako je. Prvo pokupi XP iz dostupnih misija, pa se onda bavi ostalim.",
    };
  }

  return {
    id: "reinvest",
    minLevel: 7,
    title: "Zašto rano vraćaš novac u firme?",
    body: "Firma i automatizacija proizvode svakog dana. Keš koji samo stoji ne donosi ti ništa.",
    question: "Šta je obično najbolji rani potez sa viškom novca?",
    answers: ["Skupa oprema", "Nasumične kutije", advice.nextInvestment?.label ?? "Sledeće poboljšanje firme"],
    correctAnswer: 2,
    explanation: "Da. Izdvojio sam ulaganje koje ti trenutno najviše pomaže.",
  };
}

export function buildLessons(profile: PlayerProfile, advice: TrainerAdvice): TrainerLesson[] {
  const stageMin = profile.level < 7 ? 0 : profile.level < 13 ? 7 : profile.level < 19 ? 13 : 19;
  const contextual = { ...buildLesson(profile, advice), minLevel: stageMin };
  const lessons: TrainerLesson[] = [
    contextual,
    {
      id: "energy-basics",
      minLevel: 0,
      title: "Zašto ne ostavljaš punu energiju?",
      body: "Energija se obnavlja 10% na sat i napuni se za 10 sati. Kada je već puna, nova obnova propada i gubiš samostalni rad koji je mogao da donese proizvodnju.",
      question: "Šta je pametno kada ti je energija puna?",
      answers: ["Potroši je na samostalni rad", "Čekaj još ceo dan", "Odmah kupi skupu opremu"],
      correctAnswer: 0,
      explanation: "Tako je. Potroši energiju pre nego što sledeća obnova propadne.",
    },
    {
      id: "self-work-energy",
      minLevel: 0,
      title: "Gde ide tvoja energija?",
      body: "Samostalni rad, regrutovanje i trening zaposlenih troše istu energiju, po 10 za svaku akciju. Tri kandidata koštaju 10 energije, a samo zaposlenje je besplatno. Samostalni rad ti daje proizvodnju odmah, a zaposleni i trening se isplate tek vremenom.",
      question: "Koliko energije košta da vidiš tri nova kandidata?",
      answers: ["10", "100", "Ništa"],
      correctAnswer: 0,
      explanation: "Da. Tri kandidata koštaju kao jedan samostalni rad, a zaposlenje posle toga je besplatno.",
    },
    {
      id: "automation-basics",
      minLevel: 7,
      title: "Šta radi automatizacija?",
      body: "Automatizovana firma proizvodi i kada nisi online. Zato rano vredi više od sitnih kupovina koje ti ne vraćaju novac.",
      question: "Zašto trener rano preporučuje automatizaciju?",
      answers: ["Daje političke glasove", "Pomaže firmi da redovno proizvodi", "Otključava novu državu"],
      correctAnswer: 1,
      explanation: "Da. Automatizovana firma proizvodi i kada nisi online.",
    },
    {
      id: "skill-points",
      minLevel: 0,
      title: "Zašto ne čuvaš skill poene?",
      body: "Svaki poen u energiju ili proizvodnju odmah povećava samostalni rad. Poen koji čeka ne radi ništa, a besplatan reset ti dozvoljava da ispraviš raspored.",
      question: "Šta radiš sa novim skill poenom?",
      answers: ["Uložiš ga odmah po planu", "Čuvaš ga nedeljama", "Uložiš ga u rat"],
      correctAnswer: 0,
      explanation: "Tako je. Uloži ga odmah, a ako pogrešiš, besplatan reset ti vraća poene.",
    },
    {
      id: "market-price",
      minLevel: 7,
      title: "Najniža cena nije uvek najbolji potez",
      body: "Resurs je koristan samo ako pomaže tvom sledećem cilju. Jeftina stvar koja ti ne treba i dalje zaključava novac.",
      question: "Kada ima smisla kupiti resurs?",
      answers: ["Kad je bilo šta na popustu", "Kad pomaže sledećem planiranom potezu", "Kad drugi igrači kupuju"],
      correctAnswer: 1,
      explanation: "Tako je. Dobra cena ne znači mnogo ako ti taj resurs sada ne treba.",
    },
    {
      id: "scrap-flip",
      minLevel: 7,
      title: "Kada je jeftina oprema prilika?",
      body: "Armor i oružje možeš da pretvoriš u scrap. Ako scrap vredi više od cene koju si platio za item, razlika ostaje tebi. Market fee plaća kupac.",
      question: "Koju cenu porediš sa cenom opreme?",
      answers: ["Neto vrednost scrap-a", "Cenu najskupljeg oružja", "Ukupnu vrednost naloga"],
      correctAnswer: 0,
      explanation: "Da. Gledaš koliko dobijaš za scrap i porediš to sa ukupnom cenom opreme. Fee je već u ceni koju kupac vidi.",
    },
    {
      id: "resource-flip",
      minLevel: 13,
      title: "Kako mala razlika u ceni donosi zaradu?",
      body: "Kod čelika, betona i drugih resursa zarada po komadu često je mala. Dodaj fee na kupovinu pre nego što računaš profit. Veća količina pravi razliku, ali ti je keš zauzet dok čekaš.",
      question: "Šta moraš da odbiješ pre nego što kažeš da je obrt profitabilan?",
      answers: ["Market fee", "Nivo kompanije", "Dnevni XP"],
      correctAnswer: 0,
      explanation: "Tako je. Dodaj fee na kupovinu pre nego što računaš profit. Razlika između buy i sell cene sama po sebi nije zarada.",
    },
    {
      id: "war-spending",
      minLevel: 0,
      title: "Zašto rat nije prvi veliki trošak?",
      body: "Nov nalog još nema ekonomiju koja lako nadoknađuje municiju, hranu i opremu. Rano pucaj za misije i učenje, a kapital čuvaj za rast.",
      question: "Kada početnik rano puca?",
      answers: ["Za misije i osnovno učenje", "Kad god ima malo novca", "Samo sa najskupljom opremom"],
      correctAnswer: 0,
      explanation: "Da. Pucaj kada dobijaš XP, loot ili znanje, a ne samo zato što možeš.",
    },
    {
      id: "bottleneck",
      minLevel: 13,
      title: "Šta znači usko grlo?",
      body: "Usko grlo je resurs koji nedostaje i zbog kog druga firma ne može normalno da radi. Prvo rešavaš najveći manjak.",
      question: "Šta prvo radiš kada lanac nema dovoljno jednog resursa?",
      answers: ["Ignorišeš manjak", "Rešavaš resurs koji zaustavlja proizvodnju", "Kupuješ novu opremu"],
      correctAnswer: 1,
      explanation: "Tako je. Nadoknadi resurs koji nedostaje i pokrenućeš firme koje od njega zavise.",
    },
    {
      id: "daily-missions",
      minLevel: 0,
      title: "Zašto dnevne misije ne čekaš?",
      body: "Dnevne misije se obnavljaju. Ako ih preskočiš, taj XP ne možeš kasnije da vratiš.",
      question: "Šta gubiš kada preskočiš dnevne misije?",
      answers: ["Samo izgled profila", "XP koji se tog dana mogao osvojiti", "Mesto za firmu"],
      correctAnswer: 1,
      explanation: "Da. Današnji XP ne možeš da nadoknadiš sutra.",
    },
    {
      id: "mission-reroll",
      minLevel: 0,
      title: "Kada koristiš besplatnu promenu misije?",
      body: "Ako početna misija traži preskup ili nerazuman potez, besplatna promena može da sačuva novac.",
      question: "Koju misiju je pametno promeniti?",
      answers: ["Misiju koja je preskupa za novi nalog", "Svaku laku misiju", "Misiju koja daje XP"],
      correctAnswer: 0,
      explanation: "Tako je. Reroll sačuvaj za misiju koja je stvarno preskupa za tvoj nalog.",
    },
    {
      id: "cash-before-market",
      minLevel: 0,
      title: "Šta radiš sa novcem pre marketa?",
      body: "Pre marketa nemaš mnogo dobrih kupovina. Čuvaj novac za prvu firmu umesto da ga trošiš nasumično.",
      question: "Šta je bezbedniji izbor pre marketa?",
      answers: ["Nasumična kutija", "Čuvanje novca za planiranu firmu", "Skupa ratna oprema"],
      correctAnswer: 1,
      explanation: "Da. Firma će ti proizvoditi svakog dana, a kutija možda neće dati ništa korisno.",
    },
    {
      id: "first-company-product",
      minLevel: 0,
      title: "Zašto počinješ sa gvožđem i čelikom?",
      body: "Igra ti daje firmu za gvožđe, a druga pravi čelik od tog gvožđa. Čelik plaća automatizaciju, break room i skladište, pa lanac radi i pre marketa.",
      question: "Šta ti čelik najviše plaća na početku?",
      answers: ["Unapređenja firmi", "Ratnu opremu", "Promenu države"],
      correctAnswer: 0,
      explanation: "Da. Čelik je novac za unapređenja, a beton za nove firme.",
    },
    {
      id: "market-unlock",
      minLevel: 7,
      title: "Šta se menja kada otključaš market?",
      body: "Na marketu kupuješ ulaz koji nedostaje i prodaješ višak koji ti trenutno ne treba.",
      question: "Za šta početnik prvo koristi market?",
      answers: ["Za resurse potrebne trenutnom planu", "Za svaku jeftinu stvar", "Samo za opremu"],
      correctAnswer: 0,
      explanation: "Tako je. Na marketu prvo kupi ono bez čega ti firma ne može da radi.",
    },
    {
      id: "company-limit",
      minLevel: 7,
      title: "Šta znači limit kompanija?",
      body: "Limit određuje koliko firmi možeš da imaš. Novi limit ti ne pomaže dok ne popuniš već otvorena mesta.",
      question: "Kada juriš novi limit kompanija?",
      answers: ["Pre prve firme", "Kada su postojeća mesta popunjena", "Kad god imaš jedan skill poen"],
      correctAnswer: 1,
      explanation: "Da. Napravi firme na slobodnim mestima pre nego što uložiš poen u novi limit.",
    },
    {
      id: "storage-full",
      minLevel: 7,
      title: "Zašto pun magacin zaustavlja firmu?",
      body: "Kada nema mesta za novi proizvod, firma ne može normalno da nastavi rad.",
      question: "Šta prvo proveravaš kada je magacin pun?",
      answers: ["Da li treba prodati ili potrošiti višak", "Političke izbore", "Ratni damage"],
      correctAnswer: 0,
      explanation: "Tako je. Prodaj ili potroši višak, a magacin proširi ako se često puni.",
    },
    {
      id: "price-signal",
      minLevel: 7,
      title: "Kako koristiš istoriju cena?",
      body: "Jedna današnja cena ne govori da li je resurs obično skup ili jeftin. Više dnevnih zapisa daje bolji kontekst.",
      question: "Zašto ti čuvam cenu više dana?",
      answers: ["Da bi video pravac i poređenje", "Da bi promenio proizvod firme", "Da bi povećao nivo"],
      correctAnswer: 0,
      explanation: "Da. Nekoliko dana cena govori više od jednog dana.",
    },
    {
      id: "company-order",
      minLevel: 7,
      title: "Zašto redosled firmi postoji?",
      body: "Rani redosled sprečava da napraviš proizvode koji troše ulaze koje još nemaš.",
      question: "Šta dolazi posle gvožđa i čelika u osnovnom planu?",
      answers: ["Krečnjak i beton za nove firme", "Oprema", "Politički ured"],
      correctAnswer: 0,
      explanation: "Tako je. Beton gradi svaku sledeću firmu, a krečnjak ga hrani.",
    },
    {
      id: "gross-vs-net",
      minLevel: 13,
      title: "Bruto izlaz nije isto što i stvarna zarada",
      body: "Firma može da napravi vredan proizvod, ali deo vrednosti odlazi na ulaze koje moraš da kupiš.",
      question: "Šta bolje pokazuje koliko ti ostaje?",
      answers: ["Samo vrednost izlaza", "Neto posle potrebnih ulaza", "Broj slova u imenu firme"],
      correctAnswer: 1,
      explanation: "Da. Neto oduzima cenu resursa koje proizvodnja potroši.",
    },
    {
      id: "own-inputs",
      minLevel: 13,
      title: "Zašto sam praviš važne ulaze?",
      body: "Kada sam praviš resurs koji druge firme troše, manje zavisiš od skokova cena na marketu.",
      question: "Šta dobijaš sopstvenim ulazom?",
      answers: ["Stabilniji proizvodni lanac", "Besplatne nivoe", "Veći ratni rank"],
      correctAnswer: 0,
      explanation: "Tako je. Kada sam praviš ulaz, manje te pogađaju promene cena na marketu.",
    },
    {
      id: "company-bonus",
      minLevel: 13,
      title: "Zašto je bitno gde ti je firma?",
      body: "Lokacija ne daje bonus automatizaciji, ali zaposleni u matičnoj regiji tvoje države rade 5% više, a porez sa njihove plate ide tvojoj državi.",
      question: "Gde treba da ti stoji firma?",
      answers: ["U matičnoj regiji tvoje države", "U regionu sa najjeftinijom hranom", "Svejedno je"],
      correctAnswer: 0,
      explanation: "Da. Kod kuće zaposleni rade 5% više i pune budžet tvoje države.",
    },
    {
      id: "employee-wage",
      minLevel: 7,
      title: "Kako zaposleni donosi zaradu?",
      body: "Plata je otprilike ono što radnik napravi bez bonusa. Zaradu donose bonusi: menadžment, sreća iznad 50, alat, specijalizacija do +20% i matična regija +5%.",
      question: "Odakle dolazi zarada od zaposlenog?",
      answers: ["Iz bonusa na njegovu proizvodnju", "Iz same plate", "Iz broja firmi"],
      correctAnswer: 0,
      explanation: "Tako je. Bez bonusa radnik samo pokrije svoju platu.",
    },
    {
      id: "manager-job",
      minLevel: 7,
      title: "Šta radi menadžer?",
      body: "Od nivoa 10 možeš da vodiš tuđu firmu. Plata je po poenu menadžmenta, posao ne troši energiju, a zaposlenima u toj firmi daješ +2% proizvodnje po poenu.",
      question: "Da li posao menadžera troši energiju?",
      answers: ["Ne, ide uz samostalni rad", "Da, 10 po satu", "Da, svu energiju"],
      correctAnswer: 0,
      explanation: "Tako je. Posao menadžera je dodatak, a ne zamena za samostalni rad.",
    },
    {
      id: "upgrade-priority",
      minLevel: 13,
      title: "Nova firma ili unapređenje?",
      body: "Poredim koliko potez košta i šta dobijaš zauzvrat. Nekad više vredi nova firma, a nekad unapređenje postojeće.",
      question: "Kako biraš između firme i unapređenja?",
      answers: ["Po onome što sada više pomaže", "Nasumično", "Uvek biraš skuplje"],
      correctAnswer: 0,
      explanation: "Tako je. Biraj ono što sada više pomaže tvom lancu.",
    },
    {
      id: "wealth-vs-cash",
      minLevel: 13,
      title: "Novac i ukupna vrednost nisu isto",
      body: "Novac je ono što možeš odmah da potrošiš. Ukupna vrednost uključuje i firme, predmete i opremu.",
      question: "Šta pokazuje koliko možeš odmah da potrošiš?",
      answers: ["Raspoloživ novac", "Ukupna vrednost", "Broj firmi"],
      correctAnswer: 0,
      explanation: "Da. Firme i oprema vrede, ali samo raspoloživim novcem možeš odmah nešto da kupiš.",
    },
    {
      id: "six-company-core",
      minLevel: 13,
      title: "Zašto je šest firmi važna prekretnica?",
      body: "Sa šest firmi na automatizaciji 5 već imaš ekonomiju koja može da plaća dalje širenje.",
      question: "Koji je osnovni cilj prvog većeg ekonomskog bloka?",
      answers: ["6 firmi sa automatizacijom 5", "1 firma bez automatizacije", "Samo ratne veštine"],
      correctAnswer: 0,
      explanation: "Tako je. Najpre dovrši tih šest firmi, pa tek onda širi dalje.",
    },
    {
      id: "ten-company-core",
      minLevel: 19,
      title: "Šta dolazi posle prvih šest firmi?",
      body: "Posle prvih šest ideš ka deset firmi i podižeš ih na automatizaciju 6. Postojeće lance ostavi da rade.",
      question: "Koja je sledeća velika ekonomska etapa?",
      answers: ["10 firmi sa automatizacijom 6", "Brisanje svih firmi", "Kupovina kutija"],
      correctAnswer: 0,
      explanation: "Da. Dodaješ nove firme na ono što već radi.",
    },
    {
      id: "sellable-surplus",
      minLevel: 19,
      title: "Šta je višak za prodaju?",
      body: "To je proizvod koji ostaje tek nakon što pokriješ potrebe svojih firmi. Prodaja pre toga može da zaustavi lanac.",
      question: "Kada je proizvod bezbedan za prodaju?",
      answers: ["Kada ostaje posle interne potrošnje", "Čim se pojavi", "Pre nego što firme rade"],
      correctAnswer: 0,
      explanation: "Tako je. Prvo ostavi dovoljno za svoje firme, a ostatak prodaj.",
    },
    {
      id: "employee-happiness",
      minLevel: 13,
      title: "Šta pokreće sreću zaposlenih?",
      body: "Sreća počinje na 50 i svaki poen iznad ili ispod menja proizvodnju za 1%. Porez na platu oduzima porez² ÷ 60 sreće, svaki poen odgovornosti dodaje 3, a pun magacin, neplaćena plata i selidba firme obaraju je za 10. Ispod 30 zaposleni mogu da daju otkaz.",
      question: "Šta se dešava ispod 30 sreće?",
      answers: ["Zaposleni može da da otkaz", "Dobija bonus", "Ništa"],
      correctAnswer: 0,
      explanation: "Da. Pazi na pun magacin i plate, jer ih zaposleni prvi osete.",
    },
    {
      id: "market-buffer",
      minLevel: 19,
      title: "Zašto držiš malu rezervu važnog ulaza?",
      body: "Mala rezerva sprečava da firma odmah stane kada cena skoči ili market nema dobru ponudu.",
      question: "Čemu služi mala rezerva ulaza?",
      answers: ["Da lanac preživi kratku promenu marketa", "Da blokira magacin", "Da podigne nivo"],
      correctAnswer: 0,
      explanation: "Tako je. Drži dovoljno za kratak zastoj, ali nemoj ceo keš pretvoriti u zalihe.",
    },
    {
      id: "ready-for-war",
      minLevel: 19,
      title: "Kada ekonomija može da podrži više rata?",
      body: "Tek kada firme i dnevni višak mogu da nadoknade hranu, municiju i opremu bez zaustavljanja razvoja.",
      question: "Šta pokazuje da možeš više da trošiš na rat?",
      answers: ["Stabilan ekonomski višak", "Jedna srećna kutija", "Pun magacin bez plana"],
      correctAnswer: 0,
      explanation: "Da. Više troši na rat tek kada firme mogu redovno da nadoknade taj trošak.",
    },
    {
      id: "trainer-handoff",
      minLevel: 19,
      title: "Kada ti više ne treba početnički trener?",
      body: "Kada razumeš misije, firme, ulaze, automatizaciju, market i možeš sam da objasniš svoj sledeći cilj.",
      question: "Šta je pravi znak da si završio početnički put?",
      answers: ["Možeš sam da doneseš obrazloženu odluku", "Znaš samo jedan redosled napamet", "Više nikad ne proveravaš podatke"],
      correctAnswer: 0,
      explanation: "Upravo tako. Moj posao je da ti objasnim odluke, ne da zauvek biraš napamet po mom redosledu.",
    },
  ];

  const maxUnlockedLevel = Math.min(profile.level, 25);
  return lessons
    .filter((lesson) => lesson.minLevel <= maxUnlockedLevel)
    .filter((lesson, index, unlocked) => unlocked.findIndex((candidate) => candidate.id === lesson.id) === index);
}

function lessonSeed(value: string) {
  let seed = 0;
  for (const char of value) seed = (seed * 31 + char.charCodeAt(0)) >>> 0;
  return seed;
}

function rotatedLessons(lessons: TrainerLesson[], offset: number, count: number) {
  if (!lessons.length) return [];
  return Array.from({ length: Math.min(count, lessons.length) }, (_, index) => lessons[(offset + index) % lessons.length]);
}

export function buildDailyLessons(profile: PlayerProfile, advice: TrainerAdvice, dateKey: string, count = 3) {
  const unlocked = buildLessons(profile, advice);
  const stageMin = profile.level < 7 ? 0 : profile.level < 13 ? 7 : profile.level < 19 ? 13 : 19;
  const currentStage = unlocked.filter((lesson) => lesson.minLevel === stageMin);
  const review = unlocked.filter((lesson) => lesson.minLevel < stageMin);
  const seed = lessonSeed(`${profile.userId}:${dateKey}`);
  const selected = [
    ...rotatedLessons(currentStage, seed % Math.max(1, currentStage.length), Math.min(2, count)),
    ...rotatedLessons(review.length ? review : currentStage, (seed + 3) % Math.max(1, (review.length ? review : currentStage).length), 1),
  ];
  for (const lesson of rotatedLessons(unlocked, seed % Math.max(1, unlocked.length), unlocked.length)) {
    if (selected.length >= count) break;
    if (!selected.some((item) => item.id === lesson.id)) selected.push(lesson);
  }
  return selected.filter((lesson, index) => selected.findIndex((candidate) => candidate.id === lesson.id) === index).slice(0, count);
}

export function buildProgressReport(snapshots: ProgressSnapshot[], current: ProgressSnapshot, days: number): ProgressReport {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1_000;
  const currentDay = current.capturedAt.slice(0, 10);
  const earlierSnapshots = snapshots.filter((snapshot) => snapshot.capturedAt.slice(0, 10) !== currentDay);
  const start = earlierSnapshots.find((snapshot) => new Date(snapshot.capturedAt).getTime() >= cutoff) ?? earlierSnapshots.at(0) ?? null;
  return { days, start, end: current, change: start ? compareProgress(start, current) : null };
}

export function buildShareSummary(profile: PlayerProfile, advice: TrainerAdvice, affordabilityDays: number | null, goal?: TrainerGoal | null) {
  const activeCount = activeCompanies(profile).length;
  const inactiveCount = Math.max(0, profile.companies.length - activeCount);
  const lines = [
    `${profile.username}, nivo ${profile.level}`,
    `Sledeći potez: ${advice.headline}`,
    `Glavno usko grlo: ${advice.resourceFlow.find((row) => row.status === "bottleneck")?.label ?? "nema kritičnog manjka"}`,
    `Sledeća veština: ${advice.nextSkillLabel}`,
    `Aktivne firme: ${activeCount}/${profile.companyLimit}${inactiveCount > 0 ? `, neaktivne: ${inactiveCount}` : ""}`,
  ];
  if (goal) lines.push(`Moj cilj: ${goal.label} (${goal.currentLabel})`);
  if (affordabilityDays !== null) lines.push(`Procena do kupovine: oko ${affordabilityDays} dana`);
  return lines.join("\n");
}

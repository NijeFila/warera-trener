// Explanations of the Ekonomija view's figures and table columns. General game terms live in
// src/lib/glossary.ts.
export const ECONOMY_HELP = {
  selfWork:
    "Vrednost dana samostalnog rada u tvojim firmama kada potrošiš svu energiju koja se obnovi. Od v0.27 to je najveći dnevni izvor proizvodnje za većinu igrača.",
  sellableNet:
    "Vrednost proizvoda koji ostaju kada tvoje firme uzmu ono što im treba. Taj višak možeš da prodaš bez prekidanja proizvodnog lanca.",
  missingInput:
    "Dnevna vrednost resursa koje lanac ne proizvodi dovoljno. Taj manjak moraš da kupiš na tržištu ili pokriješ dodatnom proizvodnjom.",
  grossOutput:
    "Ukupna tržišna vrednost svega što firma ili ceo lanac proizvede, pre troška potrebnih resursa. Pokazuje obim proizvodnje, ali nije isto što i profit.",
  coveredInput:
    "Vrednost resursa koje tvoje firme proizvode i druge tvoje firme potroše. Što više ulaza pokrivaš sam, manje zavisiš od tržišta.",
  marketInput:
    "Tržišna vrednost svih resursa koje bi ova firma morala da kupi da bi ostvarila prikazani bruto izlaz.",
  standaloneNet:
    "Bruto izlaz umanjen za ulaz sa tržišta. Koristan je za poređenje firmi pojedinačno, ali ne meri koliko firma pomaže ostatku tvog lanca.",
  produced: "Količina resursa koju sve tvoje aktivne firme zajedno naprave za jedan dan.",
  used: "Količina koju druge tvoje firme potroše kao ulaz u svojoj proizvodnji tokom jednog dana.",
  balance:
    "Razlika između proizvodnje i potrošnje. Plus je višak, minus je manjak koji može da zaustavi lanac ili zahteva kupovinu.",
  standaloneVsChain:
    "Samostalni neto ocenjuje firmu kao da sve ulaze kupuje sama. U lancu firma može biti veoma važna i sa manjim netom ako snabdeva druge firme i sprečava zastoj.",
} as const;

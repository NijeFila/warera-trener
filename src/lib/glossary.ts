export type GlossaryTerm = "automatizacija" | "pp" | "scrap" | "maticnaRegija" | "prestiz";

export const GLOSSARY: Record<GlossaryTerm, { label: string; body: string }> = {
  automatizacija: {
    label: "Automatizacija",
    body: "Nivo firme koji određuje koliko proizvodi bez tvog rada. Viši nivo znači veći dnevni izlaz.",
  },
  pp: {
    label: "Proizvodni poeni",
    body: "Jedinica proizvodnje. Prave je samostalni rad, automatizacija i zaposleni, a igra joj od v0.27 daje tržišnu vrednost.",
  },
  scrap: {
    label: "Scrap",
    body: "Rastavljanje opreme na materijal. Ako oprema košta manje od materijala, isplati se rastaviti.",
  },
  maticnaRegija: {
    label: "Matična regija",
    body: "Region koji je od početka pripadao tvojoj državi. Zaposleni u firmi koja stoji tu rade 5% više, a porez sa plata ide tvojoj državi.",
  },
  prestiz: {
    label: "Prestiž",
    body: "Nivo koji množi XP koji dobijaš. Trener ga koristi kada procenjuje datume narednih nivoa.",
  },
};

export function toFlagEmoji(countryCode: string | null) {
  if (!countryCode || countryCode.length !== 2) {
    return null;
  }

  return countryCode
    .toUpperCase()
    .split("")
    .map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join("");
}

export function itemLabel(itemCode: string) {
  switch (itemCode) {
    case "concrete":
      return "beton";
    case "limestone":
      return "krečnjak";
    case "iron":
      return "gvožđe";
    case "steel":
      return "čelik";
    case "petroleum":
      return "petrolej";
    case "oil":
      return "nafta";
    case "wood":
      return "drvo";
    case "paper":
      return "papir";
    case "grain":
      return "žito";
    case "bread":
      return "hleb";
    case "livestock":
      return "stoka";
    case "steak":
      return "odrezak";
    case "lead":
      return "olovo";
    case "lightAmmo":
      return "laka municija";
    case "ammo":
      return "municija";
    case "heavyAmmo":
      return "teška municija";
    case "fish":
      return "riba";
    case "cookedFish":
      return "pečena riba";
    case "coca":
      return "koka";
    case "cocain":
      return "kokain";
    case "scraps":
      return "scrap";
    case "case1":
      return "mala kutija";
    case "case2":
      return "velika kutija";
    default:
      return itemCode;
  }
}

export function itemImageUrl(itemCode: string) {
  return proxyImageUrl(`https://spywarera.com/images/items/${encodeURIComponent(itemCode)}.png`);
}

export function useItemImageFallback(event: { currentTarget: HTMLImageElement }) {
  const image = event.currentTarget;
  if (image.dataset.fallback === "true") {
    image.style.visibility = "hidden";
    return;
  }
  image.dataset.fallback = "true";
  image.src = "/item-fallback.svg";
}

export function proxyImageUrl(sourceUrl: string) {
  if (import.meta.env.DEV) return sourceUrl;
  return `/api/image?url=${encodeURIComponent(sourceUrl)}`;
}

export function companyLabel(name: string, index: number) {
  const trimmed = name.trim();
  if (!trimmed) {
    return `Kompanija ${index + 1}`;
  }

  return trimmed;
}

/** Serbian count agreement: 1 firma, 2-4 firme, 5 and up (and 11-14) firmi. */
export function companyNoun(count: number) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (last === 1 && lastTwo !== 11) return "firma";
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return "firme";
  return "firmi";
}

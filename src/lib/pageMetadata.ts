import { useEffect } from "react";

const SITE_ORIGIN = "https://trener.e-srbija.org";

function setMeta(name: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.name = name;
    document.head.append(element);
  }
  element.content = content;
}

export function usePageMetadata({ title, description, path, robots = "index,follow" }: { title: string; description: string; path: string; robots?: string }) {
  useEffect(() => {
    document.title = title;
    setMeta("description", description);
    setMeta("robots", robots);
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = `${SITE_ORIGIN}${path}`;
  }, [description, path, robots, title]);
}

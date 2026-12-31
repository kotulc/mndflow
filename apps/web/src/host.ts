/** Where the app is served, and the page it sits in when a site holds it. */

import { useEffect, useRef } from "react";
import { held as page, wear } from "mndmap/library";
import type { IconName } from "@mnd/glyphs";

const asked = new URLSearchParams(typeof location === "undefined" ? "" : location.search);

/** Wear the theme of the page holding the app: `?theme=` says it on opening, and the page tells of each change (mndsite's
 *  `layout: app`). Alone, it is the one last chosen in the suite. */
export function useHostTheme(): void {
  useEffect(() => {
    let kept: string | null = null;
    try { kept = localStorage.getItem("mnd.theme"); } catch { /* the usual one */ }
    wear(asked.get("theme") ?? kept ?? "dark");
    const hear = (e: MessageEvent) => { if ((e.origin === location.origin || e.source === parent) && e.data?.type === "mnd:theme") wear(e.data.theme); };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
}

/** What a search found in the app, as the page's search box lists it. */
export type Found = { id: string; label: string; detail?: string; icon?: IconName };

/** **The page's search, reaching into the app**: the page tells what is typed (`mnd:find`), is answered with what the
 *  app holds of it (`mnd:found`), and says which was chosen (`mnd:pick`). `typed` and `pick` are called for each. */
export function useHostFind(find: (words: string) => Found[], typed: (words: string) => void, pick: (id: string) => void) {
  const held = useRef({ find, typed, pick });
  held.current = { find, typed, pick };
  useEffect(() => {
    if (parent === window || !page.site) return;
    const hear = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== parent) return;
      if (e.data?.type === "mnd:pick" && typeof e.data.id === "string") held.current.pick(e.data.id);
      if (e.data?.type !== "mnd:find" || typeof e.data.words !== "string") return;
      held.current.typed(e.data.words);
      parent.postMessage({ type: "mnd:found", words: e.data.words, items: held.current.find(e.data.words) }, location.origin);
    };
    window.addEventListener("message", hear);
    parent.postMessage({ type: "mnd:finds" }, location.origin);
    return () => window.removeEventListener("message", hear);
  }, []);
}

/** A control over the content, by its icon. */
export type Tool = { icon: IconName; title: string; run: () => void };

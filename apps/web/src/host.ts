/** Where the app is served, and the page it sits in when a site holds it. */

import { useEffect, useRef, useState } from "react";
import { GRID, paths, type IconName } from "@mnd/glyphs";

/** The suite's themes (`mndmap/theme.css`): a host may ask for any of them. */
const SUITE = ["light", "dark", "modern", "neo"];

/** An address of the app's own (`/samples/example.json`), under wherever its files are served. */
export function at(path: string): string {
  return /^\/(?!\/)/.test(path) ? import.meta.env.BASE_URL + path.slice(1) : path;
}

/** The theme of the page holding the app, or null when it stands alone: `?theme=` says it on
 *  opening, and the page tells of each change (mndsite's `layout: app`). */
export function useHostTheme(): string | null {
  const [theme, set_theme] = useState<string | null>(() => suited(new URLSearchParams(location.search).get("theme")));
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== "mnd:theme") return;
      const said = suited(e.data.theme);
      if (said) set_theme(said);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  return theme;
}

const suited = (name: unknown): string | null => typeof name === "string" && SUITE.includes(name) ? name : null;

/** What a search found in the app, as the page's search box lists it. */
export type Found = { id: string; label: string; detail?: string; icon?: IconName };

/** **The page's search, reaching into the app**: the page tells what is typed (`mnd:find`), is answered with what the
 *  app holds of it (`mnd:found`), and says which was chosen (`mnd:pick`). `typed` and `pick` are called for each. */
export function useHostFind(find: (words: string) => Found[], typed: (words: string) => void, pick: (id: string) => void) {
  const held = useRef({ find, typed, pick });
  held.current = { find, typed, pick };
  useEffect(() => {
    if (parent === window) return;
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

/** A control in the app's bar, by its icon. */
export type Tool = { icon: IconName; title: string; disabled?: boolean; run: () => void };

/** **The bar handed to the page holding the app**, as data: whether the page draws it (mndsite's
 *  ribbon, where it has room; `components/AppBar.jsx` lists the messages). `?bar=host` says so on
 *  opening, and the page tells of each change. */
export function useHostBar(title: string, detail: string, tools: Tool[]): boolean {
  const framed = parent !== window;
  const [taken, set_taken] = useState(() => framed && new URLSearchParams(location.search).get("bar") === "host");
  const said = JSON.stringify({ type: "mnd:bar", title, detail,
    tools: tools.map((t) => ({ id: t.icon, label: t.title, icon: paths(t.icon), grid: GRID, disabled: !!t.disabled })) });
  useEffect(() => { if (framed) parent.postMessage(JSON.parse(said), location.origin); }, [framed, said]);

  const held = useRef(tools);
  held.current = tools;
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (!framed || e.origin !== location.origin || e.source !== parent) return;
      if (e.data?.type === "mnd:bar-taken") set_taken(!!e.data.taken);
      if (e.data?.type === "mnd:press") held.current.find((t) => t.icon === e.data.id && !t.disabled)?.run();
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [framed]);
  return taken;
}

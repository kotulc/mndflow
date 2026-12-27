/** Where the app is served, and the page it sits in when a site holds it. */

import { useEffect, useState } from "react";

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

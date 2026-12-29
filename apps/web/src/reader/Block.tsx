/** A block of the side panel, in the suite's look (`mndmap/theme.css`, `.mnd-block`): it folds, and one folded stays so, on
 *  every card and every page of the site that holds the reader. */
import type { ReactNode } from "react";

/** The names of those folded, kept in the browser; mndsite's sidebar reads and writes the same. */
const KEPT = "mnd.folded";
const folded = (): string[] => { try { const got = JSON.parse(localStorage.getItem(KEPT) ?? "[]") as unknown; return Array.isArray(got) ? got as string[] : []; } catch { return []; } };
function keep(name: string, open: boolean) {
  const others = folded().filter((n) => n !== name);
  try { localStorage.setItem(KEPT, JSON.stringify(open ? others : [...others, name])); } catch { /* it is only not kept */ }
}

export function Block({ name, count, children }: { name: string; count?: number; children: ReactNode }) {
  return (
    <details className="mnd-block" open={!folded().includes(name)} onToggle={(e) => keep(name, e.currentTarget.open)}>
      <summary><span className="mnd-block-name">{name}</span>{count !== undefined && <span className="mnd-count">{count}</span>}</summary>
      {children}
    </details>
  );
}

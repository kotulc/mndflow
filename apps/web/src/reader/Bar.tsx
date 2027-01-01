/** What stands over the drawing, as over a page: the way here, then the ways to show the place, a search where no page has one,
 *  and what there is to do. */
import { useEffect, useRef } from "react";
import type { Entry } from "@mnd/cards";
import type { Tool } from "../host";
import { Glyph, inked } from "./marks";

/** Where another page holds the drawing: the same place in MndFlow, and the way back to the picture, unless what holds it has one. */
export type Out = { href: () => string };
export type Step = { label: string; run: () => void };
/** One that was found. */
export type Hit = Pick<Entry, "id" | "name" | "icon" | "ink" | "parent">;
/** What is searched for and what holds it; `name`, what a card is called by its id, and `what`, what is looked for where it is no card. */
export type Find = { what?: string; words: string; hits: readonly Hit[]; name: (id: string) => string; onWords: (words: string) => void; onPick: (id: string) => void };

const MOST = 8;

/** One of the ways to show the place. */
export type Tab = { id: string; label: string; title: string; pressed: boolean; run: () => void };

export function Bar({ trail, tabs, tools, find, out }: { trail: readonly Step[]; tabs: readonly Tab[]; tools: readonly Tool[]; find: Find; out?: Out | undefined }) {
  // A site that holds this has its own name and search over it
  const alone = parent === window;
  return <header className="rd-bar">
    <nav className="mnd-crumbs" aria-label="Where you are"><ol>{trail.map((s, i) => <li key={i}>{i < trail.length - 1 ? <button type="button" onClick={s.run}>{s.label}</button> : <span aria-current="location">{s.label}</span>}</li>)}</ol></nav>
    {tabs.length > 1 && <div className="rd-views" role="group" aria-label="Shown as">
      {tabs.map((t) => <button key={t.id} type="button" aria-pressed={t.pressed} title={t.title} onClick={t.run}>{t.label}</button>)}
    </div>}
    {alone && <Search {...find} />}
    {tools.map((t) => <button key={t.icon} type="button" className="rd-tool" onClick={t.run} title={t.title} aria-label={t.title}><Glyph icon={t.icon} /></button>)}
    {out && <a className="rd-out" href={out.href()} target="_top" rel="noopener" title="This place in MndFlow, with everything beside it">Open in MndFlow</a>}
  </header>;
}

function Search({ what = "card", words, hits, name, onWords, onPick }: Find) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const press = (e: KeyboardEvent) => { if (e.key === "/" && !(e.target as Element).matches?.("input, textarea")) { e.preventDefault(); field.current?.focus(); } };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);
  return <div className="rd-find">
    <Glyph icon="about_search" />
    <input ref={field} type="search" value={words} onChange={(e) => onWords(e.target.value)} placeholder={`Find a ${what}`} aria-label={`Find a ${what}`}
      onKeyDown={(e) => { if (e.key === "Escape") { onWords(""); field.current?.blur(); } if (e.key === "Enter" && hits[0]) { onPick(hits[0].id); field.current?.blur(); } }} />
    {words.trim() && <ul role="listbox" aria-label="Found">{hits.slice(0, MOST).map((c) => <li key={c.id}><button type="button" role="option" aria-selected={false} style={inked(c.ink)} onClick={() => onPick(c.id)}>
      <Glyph icon={c.icon} /><b>{c.name}</b>{c.parent && <small>in {name(c.parent)}</small>}</button></li>)}{!hits.length && <li className="rd-none">No {what} says that</li>}</ul>}
  </div>;
}

/** What a card says, in the side of the window a page of a site has its own in (a sheet from the foot of a phone). It tells of
 *  the card, and leaves what is inside it to the drawing and the outline. */
import { useEffect, useRef } from "react";
import { short, slides_in, type Entry, type System } from "@mnd/cards";
import { Block } from "./Block";
import { Glyph, inked, Mark, Pile, Present, tag_ink, web } from "./marks";
import { Markdown } from "./Markdown";
import { opens } from "./pages";
import { thing_id, type Thing } from "./things";

export type PanelProps = { system: System; card: Entry; onPick: (id: string) => void; onEnter: (id: string) => void; onTag: (tag: string) => void; onPlay: (card: Entry) => void;
  /** Where one was picked, to put it away; `here` when it is the card the drawing is inside. */
  onClose?: () => void; here?: boolean;
  /** What gives it and takes it, for one that passes between cards. */
  thing?: Thing;
  /** The system's own address, which its cards' pages are given from. */
  home?: string };

/** What the drawing is of, where no one card holds it. */
export function Overview({ system, of, onPlay }: { system: System; of: System; onPlay: () => void }) {
  return <aside className="rd-panel mnd-side" aria-label={system.title}>
    <header className="mnd-side-head"><div><h2>{system.title}</h2></div></header>
    {system.description && <p className="rd-said">{system.description}</p>}
    <div className="rd-acts"><button type="button" className="rd-stack" title={`Play the presentation of ${system.title}`} onClick={onPlay}><Pile count={slides_in(of)} /></button></div>
  </aside>;
}

export function Panel({ system, card, onPick, onEnter, onTag, onPlay, onClose, home, here, thing }: PanelProps) {
  const top = useRef<HTMLElement>(null);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [card.id]);
  const by = (id: string) => system.cards.find((c) => c.id === id)!;
  const lines = system.lines.filter((l) => l.from === card.id || l.to === card.id);
  const page = home && card.page && new URL(card.page, home).href;
  const links = ([["Page", page, "data_document"], ["Website", card.url, "about_globe"], ["Source code", card.repo, "code_module"]] as const).filter(([, url]) => web(url));
  const said = ([["Purpose", card.purpose], ["Maintains", card.maintains.join(", ")], ...card.facts.map((f) => [f.name, f.value])] as [string, string?][]).filter(([, v]) => v);
  return (
    <aside className="rd-panel mnd-side" ref={top} style={inked(card.ink)} aria-label={card.name}>
      <header className="mnd-side-head">
        <Glyph icon={card.icon} />
        <div><h2>{card.name}</h2><Mark card={card} show={system.show?.includes("status") ? undefined : ["type"]} /></div>
        {onClose && <button type="button" className="rd-tool" onClick={onClose} aria-label="Close" title="Close (Esc)"><Glyph icon="remove" /></button>}
      </header>
      {card.tags.length > 0 && <ul className="rd-chips">{card.tags.map((t) => <li key={t}><button type="button" style={tag_ink(system, t)} onClick={() => onTag(t)}>{t}</button></li>)}</ul>}
      {card.description && <p className="rd-said">{card.description}</p>}
      {card.outside && <p className="rd-quiet">Named by other cards. It has no card of its own yet.</p>}
      {(!here && !(card.is && !opens(card)) || card.slides || web(card.deck)) && <div className="rd-acts">
        {!here && !(card.is && !opens(card)) && <button type="button" onClick={() => onEnter(card.id)}><Glyph icon="to_right" />{opens(card) ? "Open" : "Show connections"}</button>}
        <Present card={card} onPlay={onPlay} />
      </div>}
      {said.length > 0 && <Block name="About"><dl className="rd-said-of">{said.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></Block>}
      {thing && ([["Made by", thing.gives], ["Used by", thing.takes]] as const).map(([name, ids]) => ids.length > 0 && <Block key={name} name={name} count={ids.length}><ul className="mnd-rows">{ids.map((id) => { const o = by(id);
        return <li key={id}><button type="button" style={inked(o.ink)} onClick={() => onPick(id)}><Glyph icon={o.icon} /><span><b>{o.name}</b>{o.parent && <small>in {by(o.parent).name}</small>}</span></button></li>; })}</ul></Block>)}
      {([["Inputs", card.inputs], ["Outputs", card.outputs]] as const).map(([name, all]) => all.length > 0 && <Block key={name} name={name} count={all.length}><ul className="mnd-rows">{all.map((x) => <li key={x}><button type="button" onClick={() => onPick(thing_id(x))}><span>{x}</span></button></li>)}</ul></Block>)}
      {lines.length > 0 && <Block name="Related" count={lines.length}><ul className="mnd-rows">{lines.map((l) => {
        const out = l.from === card.id;
        const o = by(out ? l.to : l.from);
        const how = l.kind === "mention" ? out ? "is named here" : "names it" : l.kind === "link" ? out ? "links to" : "links here" : l.kind === "data" ? `${out ? "gets" : "gives"} ${short(l.label)}` : l.label ? out ? short(l.label) : `${short(l.label)} it` : "";
        return <li key={`${l.from}>${l.to}`}><button type="button" style={inked(o.ink)} onClick={() => onPick(o.id)}>
          <Glyph icon={o.icon} /><span>{out && (l.kind === "said" || l.kind === "link") ? <>{how} <b>{o.name}</b></> : <><b>{o.name}</b> {how}</>}</span></button></li>;
      })}</ul></Block>}
      {card.body && card.body !== card.description && <Block name="Notes"><Markdown text={card.body} /></Block>}
      {card.is === "page" ? card.sections.length > 0 && <Block name="Sections" count={card.sections.length}><ul className="rd-said-of">{card.sections.map((s, i) => <li key={i}>{s.title}</li>)}</ul></Block> : card.sections.map((s) => <Block key={s.title} name={s.title}><Markdown text={s.body} /></Block>)}
      {links.length > 0 && <Block name="Links" count={links.length}><ul className="mnd-rows">{links.map(([name, url, icon]) =>
        <li key={name}><a href={url} target="_top" rel="noopener"><Glyph icon={icon} /><span>{name}</span></a></li>)}</ul></Block>}
    </aside>
  );
}

/** What the picked card says, all of it: the reader's side panel (a sheet from the foot of a phone). */
import { useEffect, useRef } from "react";
import { short, type Entry, type System } from "@mnd/cards";
import { Markdown } from "@mnd/theme";
import { Block } from "./Block";
import { Glyph, inked, Mark, Present, tag_ink, web } from "./marks";
import { opens } from "./pages";

export type PanelProps = { system: System; card: Entry; onPick: (id: string) => void; onEnter: (id: string) => void; onTag: (tag: string) => void; 
  /** Where one was picked, to put it away; `here` when it is the card the drawing is inside. */
  onClose?: () => void; here?: boolean;
  /** The system's own address, which its cards' pages are given from. */
  home?: string };

/** What the drawing is of, while no card of it is picked and none holds it. */
export function Overview({ system, onPick }: { system: System; onPick: (id: string) => void }) {
  return <aside className="rd-panel mnd-side" aria-label={system.title}>
    <header className="mnd-side-head"><div><h2>{system.title}</h2></div></header>
    {system.description && <p className="rd-said">{system.description}</p>}
    <Rows name="Inside" cards={system.cards.filter((c) => !c.parent && !c.outside)} onPick={onPick} />
  </aside>;
}

function Rows({ name, cards, onPick }: { name: string; cards: Entry[]; onPick: (id: string) => void }) {
  return cards.length > 0 && <Block name={name} count={cards.length}><ul className="mnd-rows">{cards.map((k) =>
    <li key={k.id}><button type="button" style={inked(k.ink)} onClick={() => onPick(k.id)}><Glyph icon={k.icon} /><span>{k.name}{k.type && <small>{k.type}</small>}</span></button></li>)}</ul></Block>;
}

export function Panel({ system, card, onPick, onEnter, onTag, onClose, home, here }: PanelProps) {
  const top = useRef<HTMLElement>(null);
  useEffect(() => { top.current?.scrollTo(0, 0); }, [card.id]);
  const by = (id: string) => system.cards.find((c) => c.id === id)!;
  const lines = system.lines.filter((l) => l.from === card.id || l.to === card.id);
  const kids = card.kids.map(by);
  const page = home && card.page && new URL(card.page, home).href;
  const links = ([["Read its page", page, "data_document"], ["Open its site", card.url, "about_globe"], ["See its source", card.repo, "code_module"]] as const).filter(([, url]) => web(url));
  const said = ([["Purpose", card.purpose], ...card.facts.map((f) => [f.name, f.value])] as [string, string?][]).filter(([, v]) => v);
  const passes = ([["Goes in", card.inputs], ["Comes out", card.outputs], ["Maintains", card.maintains]] as const).filter(([, all]) => all.length);
  return (
    <aside className="rd-panel mnd-side" ref={top} style={inked(card.ink)} aria-label={card.name}>
      <header className="mnd-side-head">
        <Glyph icon={card.icon} />
        <div><h2>{card.name}</h2><Mark card={card} /></div>
        {onClose && <button type="button" className="rd-tool" onClick={onClose} aria-label="Close" title="Close (Esc)"><Glyph icon="remove" /></button>}
      </header>
      {card.tags.length > 0 && <ul className="rd-chips">{card.tags.map((t) => <li key={t}><button type="button" style={tag_ink(system, t)} onClick={() => onTag(t)}>{t}</button></li>)}</ul>}
      {card.description && <p className="rd-said">{card.description}</p>}
      {card.outside && <p className="rd-quiet">Named by other cards. It has no card of its own yet.</p>}
      {(opens(card) && !here || web(card.deck)) && <div className="rd-acts">
        {opens(card) && !here && <button type="button" onClick={() => onEnter(card.id)}><Glyph icon="to_right" />Open {card.name}</button>}
        <Present card={card} />
      </div>}
      {said.length > 0 && <Block name="About"><dl className="rd-said-of">{said.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></Block>}
      <Rows name="Inside" cards={kids.filter((k) => !k.is)} onPick={onPick} />
      <Rows name="Pages" cards={kids.filter((k) => k.is && k.icon !== "role_note")} onPick={onPick} />
      {passes.length > 0 && <Block name="In and out"><dl className="rd-said-of">{passes.map(([name, all]) => <div key={name}><dt>{name}</dt>{all.map((x) => <dd key={x}>{x}</dd>)}</div>)}</dl></Block>}
      {lines.length > 0 && <Block name="Works with" count={lines.length}><ul className="mnd-rows">{lines.map((l) => {
        const out = l.from === card.id;
        const o = by(out ? l.to : l.from);
        const how = l.kind === "mention" ? out ? "is named here" : "names it" : l.kind === "link" ? out ? "is linked from here" : "links here" : l.kind === "data" ? `${out ? "gets" : "gives"} ${short(l.label)}` : l.label ? out ? short(l.label) : `${short(l.label)} it` : "";
        return <li key={`${l.from}>${l.to}`}><button type="button" style={inked(o.ink)} onClick={() => onPick(o.id)}>
          <Glyph icon={o.icon} /><span>{l.kind === "said" && out ? <>{how} <b>{o.name}</b></> : <><b>{o.name}</b> {how}</>}</span></button></li>;
      })}</ul></Block>}
      {card.body && card.body !== card.description && <Block name="Notes"><Markdown className="rd-prose" text={card.body} /></Block>}
      {card.sections.map((s) => <Block key={s.title} name={s.title}><Markdown className="rd-prose" text={s.body} /></Block>)}
      {links.length > 0 && <Block name="Links" count={links.length}><ul className="mnd-rows">{links.map(([name, url, icon]) =>
        <li key={name}><a href={url} target="_top" rel="noopener"><Glyph icon={icon} /><span>{name}</span></a></li>)}</ul></Block>}
    </aside>
  );
}

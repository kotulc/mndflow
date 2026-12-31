/** What a drawing is made of: a card, the frame of the card that holds them, what goes in and comes out, and the lines. */
import type { CSSProperties, MouseEvent } from "react";
import { BaseEdge, EdgeLabelRenderer, Handle, Position, type Edge, type EdgeProps, type Node, type NodeProps } from "@xyflow/react";
import type { End, Entry, Ink, Line, System } from "@mnd/cards";
import { Glyph, inked, Mark, Present, web } from "./marks";
import { opens } from "./pages";
import { path, shows, WITHIN, type Point } from "./place";
import { counted } from "./places";

export type CardNode = Node<{ card: Entry; show: System["show"]; kids: Entry[]; near: boolean; of?: string; look: string; inks: CSSProperties[]; onPick: (id: string) => void; onEnter: (id: string) => void; onPlay: (card: Entry) => void }, "card">;
export type FrameNode = Node<{ card: Entry; look: string; onPlay: (card: Entry) => void }, "frame">;
export type EndNode = Node<{ end: End; look: string }, "end">;
export type LineEdge = Edge<{ line: Line; points: Point[]; name?: { x: number; y: number; w: number; text: string }; look: string }, "line">;

/** A card shown here is lit, quiet (out of the light) or neither. */
export const lookOf = (lit: Set<string> | null, id: string, picked: string | null) => id === picked ? "picked" : !lit ? "" : lit.has(id) ? "lit" : "quiet";

export function Card({ data: { card, show, kids, near, of, look, inks, onPick, onEnter, onPlay } }: NodeProps<CardNode>) {
  const held = shows(show, "parts") ? kids : [];
  // One more than fit, and the last place says how many are left
  const drawn = held.length > WITHIN ? held.slice(0, WITHIN - 1) : held;
  const pages = shows(show, "parts") ? card.pages : undefined;
  // Its pages are counted once, whether or not they are drawn among what it holds
  const parts = held.filter((k) => !k.is).length;
  const read = pages?.count ?? held.length - parts;
  const alone = (go: () => void) => (e: MouseEvent) => { e.stopPropagation(); go(); };
  return (
    <div className={`rd-card ${look}${near ? " near" : ""}${card.outside ? " outside" : ""}${edge_of(card)}`} style={inked(card.ink)}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <div className="rd-head"><div><b>{card.name}</b><Mark card={card} show={show} {...(of && { of })} /></div><Glyph icon={card.icon} /></div>
      {card.description && shows(show, "description") && <p>{card.description}</p>}
      {card.tags.length > 0 && shows(show, "tags") && <div className="rd-tags">{card.tags.slice(0, 3).map((t, i) => <span key={t} style={inks[i]}>{t}</span>)}</div>}
      {held.length > 0 && <div className="rd-within">
        {drawn.map((k) => <button key={k.id} type="button" className="nodrag" style={inked(k.ink)} title={k.description ?? k.name} onClick={alone(() => onPick(k.id))}><Glyph icon={k.icon} /><span>{k.name}</span></button>)}
        {held.length > drawn.length && <button type="button" className="nodrag" onClick={alone(() => onEnter(card.id))}>{held.length - drawn.length} more</button>}
      </div>}
      {(held.length > 0 || pages || card.deck || card.slides) && <div className="rd-foot">
        {(held.length > 0 || pages) && <button type="button" className="rd-in nodrag" onClick={alone(() => onEnter(card.id))}>{[parts && counted(parts, "component"), read && counted(read, "page")].filter(Boolean).join(", ")}{!web(card.deck) && <Glyph icon="to_right" />}</button>}
        <Present card={card} onPlay={onPlay} />
      </div>}
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  );
}

/** The one mark a card's edge has: it opens (`deep`), or it is a presentation and no more (`deck`). */
export const edge_of = (card: Entry) => opens(card) ? " deep" : web(card.deck) ? " deck" : "";

/** Round the cards of a layer, the card that holds them. */
function Frame({ data: { card, look, onPlay } }: NodeProps<FrameNode>) {
  return <div className={`rd-frame ${look}`} style={inked(card.ink)}><Glyph icon={card.icon} /><b>{card.name}</b><Present card={card} onPlay={onPlay} /></div>;
}

/** What goes into a flow, or comes out of it. */
function Ending({ data: { end, look } }: NodeProps<EndNode>) {
  return <div className={`rd-end ${look}`}>
    <Handle type="target" position={Position.Left} isConnectable={false} />{end.name}<Handle type="source" position={Position.Right} isConnectable={false} /></div>;
}

/** A coloured line's head is a marker of its own: a marker cannot take its line's colour in every browser. */
export const ink_name = (ink: Ink) => "hue" in ink ? `h${ink.hue}` : `c${ink.colour}`;

function Wire({ id, data }: EdgeProps<LineEdge>) {
  const { points, line, name, look } = data!;
  return <>
    <BaseEdge id={id} path={path(points)} className={`rd-line ${line.kind} ${look}`} style={inked(line.ink)} markerEnd={`url(#rd-${line.ink ? ink_name(line.ink) : look === "lit" ? "lit" : "head"})`} />
    {name && <EdgeLabelRenderer><span className={`rd-name ${look}`} style={{ transform: `translate(${name.x}px, ${name.y}px)`, width: name.w }}>{name.text}</span></EdgeLabelRenderer>}
  </>;
}
export const NODES = { card: Card, frame: Frame, end: Ending };
export const EDGES = { line: Wire };

/** What a card wears in the reader: its icon and colour, its type, and its presentation. */
import type { CSSProperties } from "react";
import { drawn, ID_HUES, key, paths, STATUS_ICON, type Entry, type IconName, type Ink, type System } from "@mnd/cards";

export function Glyph({ icon, name }: { icon: IconName; name?: string }) {
  return <svg className={name ?? "rd-icon"} viewBox="0 0 24 24" aria-hidden dangerouslySetInnerHTML={{ __html: drawn(icon) }} />;
}

/** A colour as CSS. */
export const ink_of_card = (ink: Ink): string => "hue" in ink ? `oklch(var(--mnd-id-l) var(--mnd-id-c) ${ink.hue})` : `var(--mnd-id-${ink.colour}, oklch(.62 .09 ${ID_HUES[ink.colour - 1]}))`;

/** A colour as the custom property its card, chip or row is drawn in. */
export function inked(ink: Ink | undefined): CSSProperties | undefined {
  if (!ink) return undefined;
  return { "--rd-id": ink_of_card(ink) } as CSSProperties;
}

/** Only a web page, or one of the site's own. */
export const web = (url: string | undefined): url is string => !!url && /^(https?:\/\/|\/(?!\/))/.test(url);

/** What a presentation is called on its button: a small stack of slides, and how many. */
export const Pile = ({ count }: { count?: number }) => <><svg className="rd-pile" viewBox="0 0 24 24" aria-hidden><path d="M4 6.75h16v10.5H4zM8.25 3.5H23v9.75M1 10.75v9.75h14.75" /></svg>{count ? `${count} slides` : "Slides"}</>;

/** What plays a card's presentation, where it has one: a small stack of slides. The walk through what it holds plays here, and an author's on its own page. */
export function Present({ card, onPlay }: { card: Entry; onPlay: (card: Entry) => void }) {
  if (card.slides) return <button type="button" className="rd-play rd-stack nodrag" title={`Play the presentation of ${card.name}`} onClick={(e) => { e.stopPropagation(); onPlay(card); }}><Pile count={card.slides} /></button>;
  return web(card.deck) ? <a className="rd-play rd-stack nodrag" href={card.deck} title={`Play the presentation of ${card.name}`} target="_top" rel="noopener" onClick={(e) => e.stopPropagation()}><Pile /></a> : null;
}

/** A tag's own colour, where the look gives it one; else none, whatever the card's is. */
export function tag_ink(system: System, tag: string): CSSProperties {
  return inked(system.tags.find((r) => key(r.name) === key(tag))?.ink) ?? { "--rd-id": "initial" } as CSSProperties;
}

/** Its type, the line under its name, and its status where the look asks for it (`show`); `of`, what it is part of where that is not plain. */
export function Mark({ card, show, of }: { card: Entry; show?: System["show"]; of?: string }) {
  if (card.outside) return <span className="rd-mark">outside</span>;
  const [status, type] = [(!show || show.includes("status")) && card.status, (!show || show.includes("type")) && card.type];
  if (!status && !type && !of) return null;
  return <span className="rd-mark">{status && <svg viewBox="0 0 24 24" role="img" aria-label={status}><title>{status}</title><path d={paths(STATUS_ICON[status])} /></svg>}{[type, of && `in ${of}`].filter(Boolean).join(" ")}</span>;
}

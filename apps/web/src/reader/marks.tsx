/** What a card wears in the reader: its icon and colour, its status and type. */
import type { CSSProperties } from "react";
import { drawn, ID_HUES, key, paths, STATUS_ICON, type Entry, type IconName, type Ink, type System } from "@mnd/cards";

export function Glyph({ icon, name }: { icon: IconName; name?: string }) {
  return <svg className={name ?? "rd-icon"} viewBox="0 0 24 24" aria-hidden dangerouslySetInnerHTML={{ __html: drawn(icon) }} />;
}

/** A colour as the custom property its card, chip or row is drawn in. */
export function inked(ink: Ink | undefined): CSSProperties | undefined {
  if (!ink) return undefined;
  return { "--rd-id": "hue" in ink ? `oklch(var(--mnd-id-l) .14 ${ink.hue})` : `var(--mnd-id-${ink.colour}, oklch(.62 .14 ${ID_HUES[ink.colour - 1]}))` } as CSSProperties;
}

/** Only a web page, or one of the site's own. */
export const web = (url: string | undefined): url is string => !!url && /^(https?:\/\/|\/(?!\/))/.test(url);

/** What plays a card's presentation, where it has one. */
export function Present({ card }: { card: Entry }) {
  return web(card.deck) ? <a className="rd-play nodrag" href={card.deck} target="_top" rel="noopener" onClick={(e) => e.stopPropagation()}><Glyph icon="about_slides" />Present</a> : null;
}

/** A tag's own colour, where the look gives it one; else none, whatever the card's is. */
export function tag_ink(system: System, tag: string): CSSProperties {
  return inked(system.tags.find((r) => key(r.name) === key(tag))?.ink) ?? { "--rd-id": "initial" } as CSSProperties;
}

/** Its status and type, the line under its name; `show`, what the look lets a face show, when it is one. */
export function Mark({ card, show }: { card: Entry; show?: System["show"] }) {
  if (card.outside) return <span className="rd-mark">outside</span>;
  const [status, type] = [(!show || show.includes("status")) && card.status, (!show || show.includes("type")) && card.type];
  if (!status && !type) return null;
  return <span className="rd-mark">{status && <svg viewBox="0 0 24 24" role="img" aria-label={status}><title>{status}</title><path d={paths(STATUS_ICON[status])} /></svg>}{type}</span>;
}

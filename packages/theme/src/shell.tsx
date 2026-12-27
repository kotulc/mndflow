/** Graph-agnostic workspace chrome: header, tray frame, and which region the keys go to. */

import { useState, type CSSProperties, type MouseEvent, type ReactNode,
         type SyntheticEvent } from "react";
import { Icon } from "./icons";

export type WorkspaceHeaderProps = {
  /** Product name — rendered as the header title when a string. None where the page round it
   *  already says it. */
  brand?: ReactNode;
  /** Session / source folder label beside the brand. */
  where?: ReactNode;
  /** Header tools (undo, export, theme, …). */
  children?: ReactNode;
};

/** Top chrome, the suite's app bar (`mndmap/theme.css`): identity on the left, tools (each a
 *  `mnd-tool`) on the right. */
export function WorkspaceHeader({ brand, where, children }: WorkspaceHeaderProps) {
  return (
    <header className="mnd-appbar">
      <span className="mnd-identity">
        {typeof brand === "string" ? <h1>{brand}</h1> : brand}
        {where}
      </span>
      {children ? <span className="mnd-tools">{children}</span> : null}
    </header>
  );
}

/** **A side panel folded**: a rail at the edge it is docked to, its chevron pointing the way it
 *  opens and its name down it. The whole rail opens it. */
export function Rail({ at, name, tip, onOpen }: {
  at: "left" | "right"; name: string; tip: string; onOpen: () => void;
}) {
  return (
    <button type="button" className="rail" title={tip} aria-label={tip} aria-expanded={false}
            onClick={onOpen}>
      <span className="rail-chevron"><Icon name={at === "left" ? "to_right" : "to_left"} /></span>
      <span className="rail-name">{name}</span>
    </button>
  );
}

/** The tab names are the host's own, so it hands them back exactly as typed. */
export type TrayFrameProps<T extends string = string> = {
  open: boolean;
  onOpen: (open: boolean) => void;
  /** **Which edge it is docked to**, which it folds to: the foot, a bar under the canvas, else the
   *  right side, a rail down the canvas's right. */
  dock?: "foot" | "side";
  /** Full-height body; omitted when the host has no expand control. */
  big?: boolean;
  onBig?: (big: boolean) => void;
  /** Context word (e.g. "definition", "usage"), drawn as a tag after the name and carried as
   *  `data-word`, so a host may dress each of its words apart. */
  word: string;
  name?: string;
  note?: string;
  /** **An element's identity row**, which replaces the word: its kind after the name, its role —
   *  a filled *definition* badge in its colour, or a quiet *use* — its colour edge, and its facts
   *  strip. */
  kind?: string;
  role?: "definition" | "use";
  tint?: { "data-family"?: string; style?: Record<string, string> };
  facts?: ReactNode;
  tabs: readonly T[];
  /** Tabs that do not apply here: drawn faint and inert, never hidden. */
  off?: readonly T[];
  tab: T;
  onTab: (tab: T) => void;
  /** Extra controls in the bar (counts, expand). */
  tools?: ReactNode;
  /** Extra controls on the tab strip (e.g. reset style). */
  tabTools?: ReactNode;
  children?: ReactNode;
  /** **Held at the tray's foot**, under the scrolling body, on every tab: the player. */
  foot?: ReactNode;
};

/** Collapsible tray shell: bar, tabs, and a body slot — no graph types. */
export function TrayFrame<T extends string>({
  open, onOpen, dock = "foot", big = false, onBig, word, name, note, kind, role, tint, facts, tabs, off = [], tab, onTab,
  tools, tabTools, children, foot,
}: TrayFrameProps<T>) {
  if (dock === "side" && !open) {
    return (
      <section className="tray shut side" aria-label="Context">
        <Rail at="right" name={name ?? word} tip="open the tray" onOpen={() => onOpen(true)} />
      </section>
    );
  }
  const on_bar = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    onOpen(!open);
  };

  return (
    <section className={["tray", open ? "open" : "shut", open && big ? "big" : ""]
               .filter(Boolean).join(" ")} aria-label="Context">
      <div className="tray-bar" onClick={on_bar}
           title={open ? "shut the tray" : "open the tray"}>
        <button type="button" className="tray-chevron" aria-expanded={open}
                aria-label={open ? "shut the tray" : "open the tray"} onClick={() => onOpen(!open)}>
          <Icon name={dock === "side" ? "to_right" : open ? "more" : "less"} />
        </button>
        <span className="tray-context" {...(tint?.["data-family"]
                ? { "data-family": tint["data-family"] } : {})}
              style={(tint?.style ?? {}) as CSSProperties}>
          {tint ? <span className="tray-edge" aria-hidden /> : null}
          {name ? <span className="name">{name}</span> : null}
          {role ? (
            <>
              {kind ? <span className="kind">{kind}</span> : null}
              <span className={`role ${role}`}>{role}</span>
            </>
          ) : <span className="word" data-word={word}>{word}</span>}
          {note ? <span className="note">{note}</span> : null}
          {facts ? <span className="tray-facts">{facts}</span> : null}
        </span>
        <span className="tray-tools">
          {tools}
          {open && onBig ? (
            <button className={big ? "on" : ""}
                    title={big ? "give the stage its room back" : "take the full height"}
                    onClick={() => onBig(!big)}>
              <Icon name={big ? "collapse" : "expand"} />
            </button>
          ) : null}
        </span>
      </div>

      {open ? (
        <div className="tray-body">
          <div className="tray-tabs">
            {tabs.map((t) => (
              <button key={t} className={tab === t ? "on" : off.includes(t) ? "off" : ""}
                      disabled={off.includes(t)} onClick={() => onTab(t)}>
                {t}
              </button>
            ))}
            {tabTools ? <span className="tab-tools">{tabTools}</span> : null}
          </div>
          {children}
        </div>
      ) : null}
      {open && foot ? <div className="tray-foot">{foot}</div> : null}
    </section>
  );
}

/** A region of the page the keys may go to. */
export type Zone = "explorer" | "canvas" | "tray";

/** Each region by the element that draws it. */
const ZONES: readonly [string, Zone][] = [
  [".explorer", "explorer"], [".stage", "canvas"], [".tray", "tray"],
];

/** **The keys go to one region at a time**: the one last pressed or focused in, which the page
 *  outlines. Spread `bind` on the element holding every region. */
export function useZone(first: Zone = "canvas") {
  const [zone, set_zone] = useState<Zone>(first);
  const enter = (e: SyntheticEvent) => {
    const el = e.target instanceof Element ? e.target : null;
    const hit = ZONES.find(([at]) => el?.closest(at));
    if (hit) set_zone(hit[1]);
  };
  return { zone, bind: { "data-zone": zone, onPointerDownCapture: enter, onFocusCapture: enter } };
}

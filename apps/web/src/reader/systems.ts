/** Systems read from an address, or from a person's own files. */
import { graph_of, is_card_file, read_system, type System } from "@mnd/cards";

/** A system on show; `home`, its own address, which its pages are read against. */
export type Shown = { system: System; home?: string };

const LONG = 12_000;

/** The system in a file at `from`, or null. */
export async function system_from(from: string, wait = LONG): Promise<Required<Shown> | null> {
  const got = graph_of(await fetch(from, { signal: AbortSignal.timeout(wait) }).then((r) => r.ok ? r.json() as unknown : null).catch(() => null));
  if (!got?.cards.length) return null;
  // A presentation is named from the system's own address, which the drawing may not be at
  const whole = (at: string) => { try { return new URL(at, from).href; } catch { return at; } };
  return { home: from, system: { ...got, cards: got.cards.map((c) => c.deck ? { ...c, deck: whole(c.deck) } : c) } };
}

/** What is at an address a person gives: a file as it is, else the system of the network or the site there, or why there is none. */
export async function system_at(address: string): Promise<Shown | string> {
  let at: URL;
  try { at = new URL(/^[a-z]+:|^\//i.test(address) ? address : `https://${address}`, location.href); } catch { return "That is not an address"; }
  if (!/^https?:$/.test(at.protocol)) return "That is not an address";
  const tries = /\.json$|\/api\/system$/.test(at.pathname) ? [at.href] : ["api/system", "system.json", "pages.json"].map((p) => new URL(p, at.href.replace(/[?#].*$/, "").replace(/\/*$/, "/")).href);
  for (const from of tries) { const got = await system_from(from); if (got) return got; }
  return `No system was found at ${at.host}. It may have no cards, or not let other sites read them`;
}

/** What the reader's own files hold: a folder's cards (Markdown, with its look), else a system or a graph as JSON. */
export async function system_of_files(files: readonly File[]): Promise<Shown | string> {
  const json = files.find((f) => /\.json$/i.test(f.name));
  const cards = files.filter((f) => is_card_file(f.webkitRelativePath || f.name) && !/(^|\/)(node_modules|\.[^/]+)\//.test(f.webkitRelativePath ?? ""));
  if (cards.length) {
    const system = read_system(await Promise.all(cards.map(async (f) => ({ name: f.webkitRelativePath || f.name, text: await f.text() }))), { title: (cards[0]!.webkitRelativePath ?? "").split("/")[0] || cards[0]!.name.replace(/\.mdx?$/i, "") });
    const wrong = system.notes.find((n) => n.level === "error");
    return system.cards.length ? { system } : `There are no cards in ${files.length > 1 ? "those files" : files[0]!.name}. ${wrong?.text ?? ""}`;
  }
  if (!json) return "Choose Markdown cards (.md), or a system or graph (.json)";
  let system: System | null = null;
  try { system = graph_of(JSON.parse(await json.text())); } catch { /* told below */ }
  return system?.cards.length ? { system } : `${json.name} holds no cards`;
}

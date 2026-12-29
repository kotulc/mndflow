/** Words: ids, lists and names as a person writes them. */

/** A name as an id: `Search Index` is `search-index`. */
export function slug(name: string): string {
  return name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "card";
}

/** A name to compare by: case, spaces and dashes aside. */
export function key(name: string): string {
  return slug(name).replace(/-/g, "");
}

/** What passes between two cards, without what is said of it in brackets: `docs (system cards)` is `docs`. */
export function thing(text: string): string {
  return line(text.replace(/\s*\([^()]*\)/g, "")) || line(text);
}

/** Words cut at commas, or semicolons where there are any; one inside brackets is part of its word. */
export function items(text: string): string[] {
  const out: string[] = [""];
  const cut = /;(?![^(]*\))/.test(text) ? ";" : ",";
  let deep = 0;
  for (const c of text) {
    if ("([".includes(c)) deep++;
    if (")]".includes(c)) deep = Math.max(0, deep - 1);
    if (c === cut && !deep) out.push("");
    else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim().replace(/^and\s+/i, "").replace(/\.$/, "").trim()).filter(Boolean);
}

/** Text on one line. */
export function line(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Markdown as plain words: a link is its text. */
export function plain(text: string): string {
  return line(text.replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|`)(.+?)\1/g, "$2").replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,;:!?]|$)/g, "$1$2"));
}

/** The first sentence of a text. */
export function sentence(text: string): string {
  const said = plain(text);
  return /^.*?[.!?](?=\s+["“(]?\p{Lu}|$)/u.exec(said)?.[0] ?? said;
}

/** The name in `names` nearest to `said`, where it is near enough to be a slip of the hand. */
export function nearest(said: string, names: readonly string[]): string | undefined {
  const from = key(said);
  const far = (to: string) => {
    let row = Array.from({ length: to.length + 1 }, (_, i) => i);
    for (let i = 1; i <= from.length; i++) {
      const next = [i];
      for (let j = 1; j <= to.length; j++) {
        next[j] = Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (from[i - 1] === to[j - 1] ? 0 : 1));
      }
      row = next;
    }
    return row[to.length]!;
  };
  const best = names.map((n) => ({ n, d: far(key(n)) })).sort((a, b) => a.d - b.d)[0];
  return best && best.d > 0 && best.d <= Math.max(1, Math.floor(from.length / 4)) ? best.n : undefined;
}

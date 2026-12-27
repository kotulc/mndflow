/** A source folder: a package on disk — definitions, diagram files and card sources — collected
 *  into one package, or into the workspace. **Read one way**: a folder becomes a package file,
 *  never the reverse.
 *
 *  `package.json`, where there is one, holds the package's graph, its library on its root, and
 *  the packages it `imports`, each by the name it is written by here; every other `.json` file
 *  under the folder is **one definition**, filed under the folder its directory names. Every
 *  `.yaml` file holds **diagram files**, one or more split by `---`, and every `.md` file is a
 *  **card source** — one schema, a card source a diagram file with a body — each one block and
 *  its layer, named rather than identified: its ids are minted from its names, so adding a block
 *  leaves the others' alone, and its names read here. **A file sees its own package, its
 *  imports and `base`**, and states no definition. Every directory is a folder, but one named as
 *  a file beside it, which holds that file's parts; a top folder holding only definitions files
 *  them. A definition said twice is a clash, and refused. A definition, type or tag a file names
 *  and nothing in scope holds is made here — a definition's attributes the union of what its
 *  usages answer, each type read off the values. */

import { parseAllDocuments } from "yaml";
import { read_card } from "./card";
import { base_of, block_base, def_at, dir_of, has_trait, is_model, is_notation, package_of,
         setting_of, traits_of } from "./defs";
import { edge_of, long_form, type Edge, type Entry, type FileSpec,
         type LongForm } from "./diagram";
import { renamed, write } from "./file";
import { has_lifelines, holders_in, is_grid, is_group, is_participant, layer_of } from "./holders";
import { all_constraints, all_interfaces, all_tags, all_types, is_form,
         library_map } from "./library";
import { component_hits, def_hits, def_ref, fits_domain, is_path, package_named, path_to, STEP,
         steps_of } from "./refs";
import { presentations_of } from "./present";
import { children, is_direction, is_reference, ports_on, subtree } from "./tree";
import type { Leaf } from "./ports";
import { BASE_PACKAGE, FORMS, type AboutGroup, type Library, type Attribute, type Block, type Components, type Constraint, type Flow,
         type Form, type Graph,
         type Id, type Interface, type Presentation, type Relation, type Side, type Tag, type Type,
         type Value } from "./types";
import { forget } from "./memo";
import { unreadable } from "./components";

/** What collecting came to: the package file, what it had to make, the files saying a definition
 *  already said, which it refused, and what it could not read or find. */
export type Collected = { text: string; made: string[]; clashes: string[]; notes: string[] };

/** How a source folder is read: `bare` keeps definition files' ids as written, as `base`'s are;
 *  `root` collects into that root — the workspace's — rather than a package of its own. */
export type Collecting = { bare?: boolean; root?: Id };

/** The file a source folder keeps its package's graph in. */
export const DEFINITIONS = "package.json";

const MARKDOWN = /\.(md|mdx)$/i;
const YAML_FILE = /\.ya?ml$/i;
const JSON_FILE = /\.json$/i;

/** One diagram read: where it lands, its block's id, what it says spelled out, the id each of its
 *  blocks takes, in file order, and whether its file holds others. */
type Read = { path: string; dir: string[]; id: Id; form: LongForm; ids: Id[]; shared?: boolean };

/** What a file's names are read against: its package, then `base`, for a bare name (`within`);
 *  its imports for a qualified one, each by the name it is written by here (`aliases`). */
type Ctx = { graph: Graph; slug: Id; pre: string; made: Map<string, Id>; notes: string[];
             file: Read; within: Id[]; imports: Id[]; aliases: ReadonlyMap<string, Id> };

/** The named components a package's library holds, by kind, as said before their ids. */
type LibrarySaid = { types: Record<string, unknown>[]; tags: Record<string, unknown>[];
                     interfaces: Record<string, unknown>[];
                     constraints: Record<string, unknown>[] };

/** A file's order prefix (`1-checkout`), which its block's name leaves out. */
const ORDERED = /^\d+-/;

/** What a package says and a file never does: definitions, the library, imports. */
const PACKAGE_KEYS = ["def", "library", "packages", "imports"];


/** A source folder's files as a package file, read against what `over` already holds. */
export function collect(name: string, leaves: readonly Leaf[], over: Graph,
                        { bare = false, root }: Collecting = {}): Collected {
  /** A package is called what its `package.json` says, else what its folder is called. */
  const slug = root ?? slug_of(declared(leaves) ?? name);
  /** Ids under the workspace go unprefixed, as a workspace's own do. */
  const pre = root ? "" : `${slug}.`;
  /** Collected again, a package replaces what was loaded of it, relationships and all. */
  const mine = (id: Id) => package_of(over, id) === slug;
  const graph: Graph = { root: over.root,
    blocks: Object.fromEntries(Object.entries(over.blocks).filter(([id]) => !mine(id))),
    edges: Object.fromEntries(Object.entries(over.edges)
      .filter(([, e]) => !mine(e.from) && !mine(e.to))) };
  forget(graph);
  graph.blocks[slug] = { id: slug, parent: null, name: over.blocks[slug]?.name ?? name };
  const sorted = [...leaves].sort(by_order);
  const files = sorted.filter((l) => l.path !== DEFINITIONS && JSON_FILE.test(l.path));
  const text = sorted.find((l) => l.path === DEFINITIONS)?.text;
  const { filed, clashes, named: called, unnamed } = defined(graph, slug, text, files, bare, pre);
  /** The package file names its root, the workspace's too. */
  if (called) graph.blocks[slug]!.name = called;
  const notes: string[] = [...unnamed];
  /** **A file sees its package, its imports and `base`**: each import by the name it is written
   *  by here, which may be its own. */
  const imports = Object.entries(imports_of(text));
  const aliases = new Map(imports.map(([pkg, as]) => [as, pkg_of(pkg)]));
  const within = [slug];
  const imported = [...aliases.values()];
  for (const [pkg] of imports) {
    if (!graph.blocks[pkg_of(pkg)]) notes.push(`${DEFINITIONS}: imports ${pkg}, which is not loaded`);
  }
  /** What a file's kind says of how it is written, read off the kind its block names. */
  const spec_of = (type: unknown): FileSpec => {
    const kind = typeof type === "string"
      ? def_ref(graph, spelled(aliases, type), { within, imports: imported }) : undefined;
    return (kind ? setting_of(graph, kind, "diagram")["file"] ?? {} : {}) as FileSpec;
  };

  const orders = new Map<Id, number>();
  const next = (parent: Id) => { orders.set(parent, (orders.get(parent) ?? 0) + 1);
                                 return orders.get(parent)!; };
  /** Every diagram file and card source, spelled out; a card a diagram file draws in by its
   *  `source` is read there, not on its own. */
  const reads = read_all(sorted, pre, notes, spec_of);
  const drawn = sourced(reads);
  const own = reads.filter((r) => !drawn.has(r.path));
  const places = places_of(own);
  /** A directory named as a file beside it is that file's block: what it holds are its parts.
   *  Under it, a directory may name a block the file writes at its top, by its name's slug. A
   *  file of several diagrams owns none. */
  const owners = new Map(own.filter((r) => !r.shared)
    .map((r) => [[...r.dir, stem_of(r.path)].join("/"), r]));
  const owned = (r: Read, part: string): Id | undefined => {
    const i = r.form.blocks.findIndex((e) => e.under === undefined && !e.parent
      && slug_of(e.name) === slug_of(part));
    return i < 0 ? undefined : r.ids[i];
  };

  /** What lands in a block a file wrote, in path order: it is ordered after that file's parts. */
  const placed: Id[] = [];
  const in_block = (parent: Id) => parent !== slug && !parent.startsWith(`${pre}dir.`);

  /** The folder a directory names, made the first time it is met — or, for a usage, the block it
   *  is. A definition is never a part, so its directories are always folders. */
  const tops = new Set<Id>();
  const folder = (parts: readonly string[], blocks = true): Id => {
    let parent = slug;
    /** The file whose block the directory above is, if it is one. */
    let above: Read | undefined;
    for (const [n, part] of parts.entries()) {
      const file = blocks ? owners.get(parts.slice(0, n + 1).join("/")) : undefined;
      const block = file?.id ?? (above ? owned(above, part) : undefined);
      above = file;
      if (block) { parent = block; continue; }
      const id = `${pre}dir.${parts.slice(0, n + 1).join(".")}`;
      if (!graph.blocks[id] && in_block(parent)) placed.push(id);
      graph.blocks[id] ??= { id, parent, name: part, type: "folder", order: next(parent) };
      if (n === 0) tops.add(id);
      parent = id;
    }
    return parent;
  };
  /** A definition file sits in its directory's folder, after what is there. */
  for (const [path, id] of filed) {
    const parent = folder(path.split("/").filter(Boolean).slice(0, -1), false);
    forget(graph);
    graph.blocks[id] = { ...graph.blocks[id]!, parent, order: next(parent) };
  }

  const made = new Map<string, Id>();
  const answers = new Map<Id, Value[][]>();
  const counters: Record<string, number> = { ...over.blocks[slug]?.counters };
  const alias = (kind: string) => (counters[kind] = (counters[kind] ?? 0) + 1);

  /** Every block, interface and named component is laid first, so a name in one file finds what
   *  another says. */
  for (const r of own) {
    const parent = folder(r.dir);
    if (in_block(parent)) placed.push(r.id);
    /** **A diagram file in no other file's block is a model**: a definition of its package,
     *  extending what its `type` names. A card source is a usage, always. */
    else if (YAML_FILE.test(r.path)) r.form.top.def = {};
    lay(graph, r, parent, next(parent));
  }
  const after = new Map<Id, number>();
  for (const id of placed) {
    const b = graph.blocks[id]!;
    const up = b.parent!;
    if (!after.has(up)) {
      after.set(up, Math.max(0, ...Object.values(graph.blocks)
        .filter((o) => o.parent === up && !placed.includes(o.id)).map((o) => o.order ?? 0)));
    }
    after.set(up, after.get(up)! + 1);
    b.order = after.get(up)!;
  }
  /** A file's list orders the parts it names first, the rest after as they were. */
  for (const [file, list] of places) {
    const rest = Object.values(graph.blocks).filter((b) => b.parent === file
      && !list.includes(b.id)).sort((a, z) => (a.order ?? 0) - (z.order ?? 0));
    [...list.map((id) => graph.blocks[id]!), ...rest].forEach((b, i) => (b.order = i + 1));
  }
  forget(graph);
  const ctx_of = (r: Read): Ctx => ({ graph, slug, pre, made, notes, file: r, within,
                                      imports: imported, aliases });
  /** What each definition extends comes first: whether a name is a relation is read off the chain
   *  it heads. */
  for (const r of own) {
    for (const [id, e] of entries_of(r)) {
      const type = e.def && e.type ? extended(ctx_of(r), e.type) : undefined;
      if (type) graph.blocks[id]!.type = type;
    }
  }
  /** A model carries *is model* beside the traits of what it extends, a list stated whole.
   *  **The library holds structure** (2026-11-20): a file typed by a kind of a package
   *  (`code.component`), not a model, is a library definition holding parts, never a model. */
  for (const r of own) {
    const b = graph.blocks[r.id]!;
    if (!b.def || has_trait(graph, b.type ?? "block", "is_model")) continue;
    if (b.type && def_at(graph, b.type) && package_of(graph, b.type) !== BASE_PACKAGE) continue;
    b.traits = [...traits_of(graph, b.type ?? "block"), "is_model"];
  }
  for (const r of own) {
    const ctx = ctx_of(r);
    const entries = entries_of(r);
    for (const [id, e] of entries) {
      const type = resolve_block(ctx, id, e);
      if (type && !e.def) answers.set(type, [...(answers.get(type) ?? []), e.values]);
      const b = graph.blocks[id]!;
      if (!b.def) b.alias ??= alias(block_base(graph, b.type));
    }
    const said = new Map(entries);
    for (const [id, e] of entries) seat(ctx, id, e, said);
    for (const [id, e] of entries) extent(graph, id, e);
  }
  /** Lines come once every block is typed, so an end names a port another file's block wears
   *  through its definition. */
  for (const r of own) {
    const ctx = ctx_of(r);
    const edge_ids = minted(r.form.relations.map((e) =>
      `${r.id}.r.${slug_of(`${e.from} ${e.type ?? ""} ${e.to}`)}`));
    for (const [i, e] of r.form.relations.entries()) {
      const edge = relation(ctx, edge_ids[i]!, e);
      if (edge) graph.edges[edge.id] = { ...edge, alias: alias("relation"), order: i };
    }
    /** A block is in the groups it names, each a group on its own layer. */
    for (const [id, e] of entries_of(r)) {
      const groups = (e.groups ?? []).flatMap((name) => {
        const hit = holders_in(graph, layer_of(graph, id))
          .find((g) => is_group(graph, g.id) && g.name === name);
        if (!hit) {
          ctx.notes.push(`${r.path}: ${e.name || id} is in "${name}", no group on its layer`);
        }
        return hit ? [hit.id] : [];
      });
      if (groups.length) graph.blocks[id]!.groups = groups;
    }
    /** A note written on a block is tied to it, or to the port it was written on. */
    for (const [i, e] of r.form.blocks.entries()) {
      if (e.tied === undefined) continue;
      const id = `${r.ids[i]}.tie`;
      const to = e.tied < 0 ? r.id : r.ids[e.tied]!;
      const port = e.port ? graph.blocks[to]?.ports?.find((p) => p.name === e.port) : undefined;
      graph.edges[id] = { id, from: r.ids[i]!, to, ...(port ? { toPort: port.id } : {}),
                          type: "tie", alias: alias("relation") };
    }
  }
  /** **A message may join two participants directly, its row its list place** (sequence.md,
   *  agreed 3): a grid with lifelines holds a row for each of its messages. */
  for (const r of own) {
    for (const g of [r.id, ...subtree(graph, r.id)]) {
      const b = graph.blocks[g];
      if (!b?.grid || !has_lifelines(graph, g)) continue;
      const mine = new Set(children(graph, g).map((c) => c.id));
      const said = Object.values(graph.edges).filter((e) => mine.has(e.from) && mine.has(e.to));
      const direct = said.some((e) => is_participant(graph, e.from) && is_participant(graph, e.to));
      if (direct) b.grid = { ...b.grid, rows: Math.max(b.grid.rows, said.length + 1) };
    }
  }
  /** **A block said by its name alone, repeating an actor or external an enclosing layer
   *  holds**, is a new block, never that one: said, so a file meaning the actor its model
   *  declares lets a line's end find it outward, or writes `{of: …}`. A step named for a part
   *  it runs is its own block, and not said. */
  for (const r of own) {
    for (const [i, e] of r.form.blocks.entries()) {
      const id = r.ids[i]!;
      const b = graph.blocks[id];
      const bare = Object.entries(e).every(([k, v]) => k === "name" || v === undefined
        || (Array.isArray(v) && !v.length));
      if (!b || !bare || e.under !== undefined || is_reference(graph, id)) continue;
      let hit: Block | undefined;
      for (let at = graph.blocks[r.id]?.parent; at && !hit; at = graph.blocks[at]?.parent) {
        hit = children(graph, at).find((c) => c.id !== r.id && c.name === e.name && !c.def
          && ["actor", "external"].includes(base_of(graph, c.id)));
      }
      if (hit) {
        notes.push(`${r.path}: "${e.name}" is a new block here, not the ${base_of(graph, hit.id)} `
          + `"${e.name}" ${graph.blocks[hit.parent!]?.name ?? hit.parent} holds: drop it from `
          + `blocks (a line's end finds that one), or write {of: ${e.name}}`);
      }
    }
  }
  /** A model's overview is read once every block and line is: its names may be anywhere in it. */
  for (const r of own) overview(ctx_of(r), r.id, r.form.top);
  /** A stop's `into` names a presentation of the model its block uses, read by now. */
  for (const r of own) {
    for (const p of graph.blocks[r.id]?.presentations ?? []) {
      for (const s of p.stops) {
        if (s.into && !presentations_of(graph, s.at).some((x) => x.name === s.into)) {
          notes.push(`${r.path}: ${p.name} / ${s.title} leads into ${s.into}, `
            + "no presentation of the model its block uses");
        }
      }
    }
  }
  if (root) graph.blocks[slug]!.counters = counters;
  /** **A package file's edge names its ends by path** (2026-11-21): folders, definition and
   *  parts by name from the package's root (`hc.accounts.views`), read once every file is laid,
   *  wherever each part is written. One reaching no block (moved, renamed) is said. */
  for (const e of Object.values(graph.edges)) {
    if (!e.id.startsWith(`${slug}.`)) continue;
    for (const end of ["from", "to"] as const) {
      if (!graph.blocks[e[end]]) e[end] = path_to(graph, e[end], slug) ?? e[end];
    }
    const lost = [e.from, e.to].filter((x) => !graph.blocks[x]);
    if (lost.length) notes.push(`${DEFINITIONS}: edge ${e.id.slice(slug.length + 1)} joins `
      + `${lost.join(", ")}, which nothing in the package is called; write its end as the path `
      + "of names to the block now (`hc.accounts.views`) or drop it");
  }

  /** A made definition declares what its usages answer. */
  for (const [type, sets] of answers) {
    const d = graph.blocks[type];
    if (!d?.def || ![...made.values()].includes(type)) continue;
    d.def = { attributes: inferred(sets) };
  }
  /** A top folder holding nothing but definitions files them. */
  for (const id of tops) {
    if (!holds_structure(graph, id)) graph.blocks[id]!.tree = "definitions";
  }
  /** **A model says what system it models** (the user, 2026-11-22): a package holding models
   *  describes the system — what it is, what it does, for whom — on its root. */
  if (!graph.blocks[slug]?.description?.trim()
      && subtree(graph, slug).some((id) => is_model(graph, id))) {
    notes.push(`${DEFINITIONS}: says nothing of the system it models; give its root block a `
      + "description: what the system is, what it does and for whom, in a sentence or two");
  }
  return { text: write(graph, slug, slug), made: [...made.keys()], clashes, notes };
}

/** **Order is explicit**: files in path order, an order prefix by its number (`2-` before
 *  `10-`), the package's overview model (`overview.yaml`) first among its top files. */
function by_order(a: Leaf, z: Leaf): number {
  const first = (l: Leaf) => (/^overview\.ya?ml$/i.test(l.path) ? 0 : 1);
  return first(a) - first(z) || a.path.localeCompare(z.path, undefined, { numeric: true });
}

/** The packages a source folder imports, loaded before it is read: each a catalogue name, or a
 *  path from the folder to a package file or a source folder. */
export function wanted(leaves: readonly Leaf[]): string[] {
  return Object.keys(imports_of(leaves.find((l) => l.path === DEFINITIONS)?.text));
}

/** What a package file imports: each package to the name it is written by here. */
function imports_of(text: string | undefined): Record<string, string> {
  try {
    const said = text ? (JSON.parse(text) as { imports?: unknown }).imports : undefined;
    if (!said || typeof said !== "object" || Array.isArray(said)) return {};
    return Object.fromEntries(Object.entries(said as Record<string, unknown>)
      .map(([pkg, as]) => [pkg, typeof as === "string" && as.trim() ? as.trim() : pkg_of(pkg)]));
  } catch { return {}; }
}

/** Where a file's names are looked for (`Ref`): bare in its package, qualified in its imports. */
function scope(ctx: Ctx): { within: Id[]; imports: Id[] } {
  return { within: ctx.within, imports: ctx.imports };
}

/** A word whose first step is an import's name, spelled with that package's root instead. */
function spelled(aliases: ReadonlyMap<string, Id>, word: string): string {
  const [first, ...rest] = steps_of(word);
  const pkg = rest.length ? aliases.get(first!) : undefined;
  return pkg ? [pkg, ...rest].join(STEP) : word.trim();
}


/** Every `.md` and `.yaml` leaf spelled out, in path order, as its kind (`spec_of`) says to read
 *  it: a YAML file one diagram per document. One that cannot be read is said, and read as a card
 *  of its text alone. */
function read_all(leaves: readonly Leaf[], pre: string, notes: string[],
                  spec_of: (type: unknown) => FileSpec): Read[] {
  const out: Read[] = [];
  for (const leaf of leaves) {
    const yaml = YAML_FILE.test(leaf.path);
    if (!yaml && !MARKDOWN.test(leaf.path)) continue;
    const parts = leaf.path.split("/").filter(Boolean);
    parts.pop();
    const stem = stem_of(leaf.path);
    const said = (e: unknown) => notes.push(`${leaf.path}: ${e instanceof Error ? e.message
                                                                              : String(e)}`);
    let fronts: { front: Record<string, unknown>; body?: string }[];
    try { fronts = yaml ? yaml_maps(leaf.text) : [read_card(leaf.text)]; }
    catch (e) {
      said(e);
      fronts = [{ front: {}, ...(yaml ? {} : { body: leaf.text }) }];
    }
    const shared = fronts.length > 1;
    for (const { front, body } of fronts) {
      let form: LongForm;
      try { form = long_form(front, body, spec_of(front["type"])); }
      catch (e) {
        said(e);
        form = long_form({}, yaml ? undefined : leaf.text);
      }
      /** **A file's name names its one diagram**, its order prefix left out; several are named. */
      if (shared && !form.top.name) said("a file of several diagrams names each");
      form.top.name ||= stem.replace(ORDERED, "");
      form.top.source ??= leaf.path;
      const id = `${pre}${yaml ? "yaml" : "md"}.${[...parts, stem].join(".")}`
        + (shared ? `.${slug_of(form.top.name)}` : "");
      out.push({ path: leaf.path, dir: parts, form, id, ids: block_ids(id, form.blocks),
                 ...(shared ? { shared } : {}) });
    }
  }
  return out;
}

/** The id each of a file's blocks takes, by the names down to it from the file's block, each step
 *  after a `:` — which a file's own id, its path joined by dots, never holds; a note, named by
 *  its words, by its place among the notes. Two that would share one are told apart by their
 *  place. */
function block_ids(file: Id, blocks: readonly Entry[]): Id[] {
  const ids: Id[] = [];
  let notes = 0;
  for (const e of blocks) {
    const up = e.under !== undefined ? ids[e.under]! : file;
    const step = e.type === "note" ? `note-${++notes}` : slug_of(e.name || "block");
    ids.push(minted_one(`${up}:${step}`, ids));
  }
  return ids;
}

/** Ids made unique: a repeat takes the first count after it no other has (`a`, `a-2`). */
function minted(ids: readonly Id[]): Id[] {
  const out: Id[] = [];
  for (const id of ids) out.push(minted_one(id, out, ids));
  return out;
}

/** An id kept apart from those `taken`, and from any `wanted` as written, by a count after it. */
function minted_one(id: Id, taken: readonly Id[], wanted: readonly Id[] = []): Id {
  if (!taken.includes(id)) return id;
  let n = 2;
  while (taken.includes(`${id}-${n}`) || wanted.includes(`${id}-${n}`)) n++;
  return `${id}-${n}`;
}

/** A file's name without its directory or its `.yaml` or `.md`. */
function stem_of(path: string): string {
  return (path.split("/").pop() ?? "").replace(YAML_FILE, "").replace(MARKDOWN, "");
}

/** A YAML file's maps, one per document. */
function yaml_maps(text: string): { front: Record<string, unknown> }[] {
  const docs = parseAllDocuments(text);
  if (!Array.isArray(docs) || !docs.length) return [{ front: {} }];
  return docs.map((doc) => {
    if (doc.errors.length) throw new Error(doc.errors[0]!.message);
    const map: unknown = doc.toJS() ?? {};
    if (typeof map !== "object" || Array.isArray(map)) throw new Error("a diagram file is a map");
    return { front: map as Record<string, unknown> };
  });
}

/** The card sources diagram files draw in by `source`, each read into the entry naming it: what
 *  the entry says wins, the card says the rest. */
function sourced(reads: readonly Read[]): Set<string> {
  const by_path = new Map(reads.map((r) => [r.path, r]));
  const drawn = new Set<string>();
  for (const r of reads) {
    for (const e of r.form.blocks) {
      if (!e.source || !MARKDOWN.test(e.source)) continue;
      const path = joined(r.dir, e.source);
      const card = by_path.get(path)?.form.top;
      if (!card || path === r.path) continue;
      e.type ??= card.type;
      e.body ??= card.body;
      e.description ??= card.description;
      e.tags ??= card.tags;
      e.groups ??= card.groups;
      e.settings ??= card.settings;
      e.name ||= card.name;
      e.values = [...card.values.filter((v) => !e.values.some((x) => x.name === v.name)),
                  ...e.values];
      e.source = path;
      drawn.add(path);
    }
  }
  return drawn;
}

/** A path said relative to a file's directory, from the source folder's root. */
function joined(dir: readonly string[], path: string): string {
  const out = [...dir];
  for (const step of path.split("/")) {
    if (step === "..") out.pop();
    else if (step && step !== ".") out.push(step);
  }
  return out.join("/");
}

/** The package a file lists by name or by path — a folder, or a package file — as its root's id. */
function pkg_of(said: string): Id {
  return slug_of(said.replace(/\/+$/, "").split("/").pop()?.replace(/\.json$/i, "") ?? said);
}

/** **A part written as its own file is placed where its parent file's list names it**: an entry
 *  saying only the name of a file in the file's directory (`- action` in `core.yaml`, for
 *  `core/action.yaml`) is that part's place, not a block, and is taken out of the list. Each such
 *  file's top blocks in list order, by id, its placed parts among them. */
function places_of(own: Read[]): Map<Id, Id[]> {
  const out = new Map<Id, Id[]>();
  for (const r of own) {
    const dir = [...r.dir, stem_of(r.path)].join("/");
    const parts = new Map(own.filter((o) => o.dir.join("/") === dir)
      .map((o) => [slug_of(o.form.top.name), o.id] as const));
    const blocks = r.form.blocks;
    const held = (i: number) => blocks.some((e) => e.under === i || e.tied === i);
    const only_name = (e: Entry) => Object.entries(e).every(([k, v]) => k === "name"
      || v === undefined || (Array.isArray(v) && !v.length));
    const part = blocks.map((e, i) => e.under === undefined && !e.parent && !held(i)
      && only_name(e) ? parts.get(slug_of(e.name)) : undefined);
    if (!part.some(Boolean)) continue;
    /** Where each kept entry moves to, so what is written under or tied to one still is. */
    const moved = new Map<number, number>();
    blocks.forEach((_, i) => { if (!part[i]) moved.set(i, moved.size); });
    const at = (i: number | undefined) => (i === undefined || i < 0 ? i : moved.get(i));
    out.set(r.id, blocks.flatMap((e, i) => (e.under === undefined && !e.parent
      ? [part[i] ?? r.ids[i]!] : [])));
    r.ids = r.ids.filter((_, i) => !part[i]);
    r.form.blocks = blocks.filter((_, i) => !part[i])
      .map((e) => ({ ...e, under: at(e.under), tied: at(e.tied) }));
  }
  return out;
}

/** A file's entries with the ids they take: its block's own, then one per block in file order. */
function entries_of(r: Read): [Id, Entry][] {
  return [[r.id, r.form.top], ...r.form.blocks.map((e, i): [Id, Entry] => [r.ids[i]!, e])];
}

/** A file's blocks laid under its folder, named and nested, before any name is read: a
 *  definition with the interfaces it declares, their types read later. */
function lay(graph: Graph, r: Read, parent: Id, order: number): void {
  const orders = new Map<Id, number>();
  for (const [id, e] of entries_of(r)) {
    const up = id === r.id ? parent : e.under !== undefined ? r.ids[e.under]! : r.id;
    orders.set(up, (orders.get(up) ?? 0) + 1);
    forget(graph);
    graph.blocks[id] = {
      id, parent: up, order: id === r.id ? order : orders.get(up)!,
      ...(e.name ? { name: e.name } : {}), ...(e.body !== undefined ? { body: e.body } : {}),
      ...(e.description ? { description: e.description } : {}),
      ...(e.source ? { source: e.source } : {}),
      ...(is_direction(e.direction) ? { direction: e.direction } : {}),
      ...(e.colormap ? { colormap: e.colormap } : {}),
      ...(e.def ? { def: {} } : {}),
      ...(e.settings ? { settings: e.settings as Block["settings"] } : {}),
      ...(e.values.length ? { values: e.values } : {}),
      ...(e.records?.length ? { records: e.records } : {}),
      ...(e.w !== undefined ? { w: e.w } : {}), ...(e.h !== undefined ? { h: e.h } : {}),
      ...(e.ports?.length ? { ports: e.ports.map((p, at, all) => ({
        id: port_id(id, all, at), ...(p.name ? { name: p.name } : {}),
        ...(p.description ? { description: p.description } : {}),
        ...(p.flow ? { flow: p.flow as Flow } : {}), ...(p.side ? { side: p.side as Side } : {}),
        ...(p.at !== undefined ? { at: p.at } : {}) })) } : {}),
    };
  }
}

/** A port's id on its block, by its name; one whose name slugs as an earlier one's also says
 *  where it sits, so no two share an id. */
function port_id(block: Id, ports: readonly { name?: string }[], at: number): Id {
  const slug = (p: { name?: string }) => slug_of(p.name || "port");
  const id = `${block}.port.${slug(ports[at]!)}`;
  return ports.slice(0, at).some((p) => slug(p) === slug(ports[at]!)) ? `${id}.${at + 1}` : id;
}

/** A list with `one` put in: over the entry of its id, where it sits, else last. */
function said_again<T extends { id: Id }>(list: readonly T[], one: T): T[] {
  const at = list.findIndex((x) => x.id === one.id);
  return at < 0 ? [...list, one] : list.map((x, i) => (i === at ? one : x));
}

/** A file's named components put in its package's library, each by its name; one already there
 *  is said again over it, in its place. */
function library(graph: Graph, slug: Id, pre: string, said: Partial<LibrarySaid>): void {
  const root = graph.blocks[slug]!;
  const lib = { types: [...root.library?.types ?? []], tags: [...root.library?.tags ?? []],
                interfaces: [...root.library?.interfaces ?? []],
                constraints: [...root.library?.constraints ?? []] };
  const text = (m: Record<string, unknown>, key: string) =>
    (typeof m[key] === "string" ? (m[key] as string).trim() : "");
  /** What every entry says: its description, what it extends in its own kind, and its settings. */
  const common = (m: Record<string, unknown>, id_of: (name: string) => Id) => ({
    ...(text(m, "description") ? { description: text(m, "description") } : {}),
    ...(text(m, "type") ? { type: id_of(text(m, "type")) } : {}),
    ...(m["settings"] && typeof m["settings"] === "object"
      ? { settings: m["settings"] as Components } : {}) });
  for (const t of said.types ?? []) {
    const name = text(t, "name");
    if (!name) continue;
    const form = (is_form(text(t, "form")) ? text(t, "form")
      : Array.isArray(t["choices"]) ? "choice" : "text") as Form;
    const type: Type = { id: type_id(pre, name), name, form,
      ...(Array.isArray(t["choices"]) ? { choices: (t["choices"] as unknown[]).map(String) } : {}),
      ...(text(t, "unit") ? { unit: text(t, "unit") } : {}),
      ...(text(t, "format") ? { format: text(t, "format") } : {}),
      ...common(t, (n) => type_id(pre, n)) };
    lib.types = said_again(lib.types, type);
  }
  for (const t of said.tags ?? []) {
    const name = text(t, "name");
    if (!name) continue;
    const tag: Tag = { id: tag_id(pre, name), name, ...common(t, (n) => tag_id(pre, n)) };
    lib.tags = said_again(lib.tags, tag);
  }
  for (const t of said.constraints ?? []) {
    const name = text(t, "name");
    if (!name) continue;
    const words = (key: string) => (Array.isArray(t[key]) ? (t[key] as unknown[]).map(String) : []);
    const one: Constraint = { id: constraint_id(pre, name), name,
                              ...(words("required").length ? { required: words("required") } : {}),
                              ...(words("match").length ? { match: words("match") } : {}),
                              ...common(t, (n) => constraint_id(pre, n)) };
    lib.constraints = said_again(lib.constraints, one);
  }
  for (const t of said.interfaces ?? []) {
    const name = text(t, "name");
    if (!name) continue;
    const one: Interface = { id: interface_id(pre, name), name,
                             ...common(t, (n) => interface_id(pre, n)) };
    lib.interfaces = said_again(lib.interfaces, one);
  }
  const kept = library_map(lib, (list) => list);
  if (kept) root.library = kept;
}

/** A block's names read: a `parent` it names, what it is, what it carries, what it stands for,
 *  and the ids its attributes, interfaces and settings name. Gives back its type, where it has
 *  one. */
function resolve_block(ctx: Ctx, id: Id, e: Entry): Id | undefined {
  const { graph } = ctx;
  const b = graph.blocks[id]!;
  /** What only a package says — its definitions, library and imports — is refused here. */
  const owned = (e.dropped ?? []).filter((k) => PACKAGE_KEYS.includes(k));
  const stray = (e.dropped ?? []).filter((k) => !PACKAGE_KEYS.includes(k));
  if (owned.length) ctx.notes.push(`${ctx.file.path}: ${e.name || id} says ${owned.join(", ")}, `
    + `which only its package says, in ${DEFINITIONS}`);
  if (stray.length) ctx.notes.push(`${ctx.file.path}: ${e.name || id} says ${stray.join(", ")}, `
    + "which nothing reads; an answer goes under values");
  if (e.parent) {
    const up = local(ctx, e.parent);
    if (up) b.parent = up;
    else ctx.notes.push(`${ctx.file.path}: ${e.name || id} sits in ${e.parent}, which is not here`);
  }
  const type = e.def ? b.type : e.type ? named(ctx, e.type, "block") : undefined;
  if (type) b.type = type;
  /** A name is a step of a path, so it never holds the separator; notation is named by its words. */
  if (e.name.includes(STEP) && !is_notation(graph, id)) {
    ctx.notes.push(`${ctx.file.path}: "${e.name}" holds a "${STEP}", so no path can name it`);
  }
  /** A port's interface definition, or the data definition it carries, by name. */
  for (const [i, p] of (e.ports ?? []).entries()) {
    const carried = p.type ? interface_of(ctx, p.type) : undefined;
    if (carried && b.ports?.[i]) b.ports[i]!.type = carried;
  }
  if (e.tags) b.tags = e.tags.flatMap((t) => tag_of(ctx, t) ?? []);
  if (e.constraints) b.constraints = e.constraints.flatMap((c) => constraint_of(ctx, c) ?? []);
  if (e.traits) b.traits = [...e.traits];
  /** A sequence's fragments are plain data, as written. */
  if (e.fragments?.length) b.fragments = e.fragments;
  /** A flow's direction is down or across; anything else is said, and dropped. */
  if (e.direction !== undefined && !is_direction(e.direction)) {
    ctx.notes.push(`${ctx.file.path}: ${e.name || id} runs ${e.direction}; `
                   + "a direction is down or across");
  }
  /** A dataflow's datum is a definition. */
  if (e.datum) {
    const datum = def_ref(graph, spelled(ctx.aliases, e.datum), scope(ctx));
    if (datum) b.datum = datum;
    else ctx.notes.push(`${ctx.file.path}: ${e.name || id} traces ${e.datum}, no definition here`);
  }
  /** **A reference takes its target's name**, unless it says what it stands for; one its kind
   *  says stands for a definition looks among definitions alone. */
  const of = e.of ?? (is_reference(graph, id) ? e.name : undefined);
  if (of) {
    const hit = e.defs ? def_ref(graph, spelled(ctx.aliases, of), scope(ctx)) : ref(ctx, of, true, id);
    // A reference to nothing is kept as written, and said (2026-11-20)
    if (!hit) ctx.notes.push(`${ctx.file.path}: ${e.name || id} stands for "${of}", which `
      + "names no block or definition here; keep the name plain and say what it stands for as "
      + "`of:`, a name in reach or a path from the package's root (`of: hc.api.models`)");
    b.of = hit ?? of;
    /** **`of:` alone** (the user, 2026-11-21): unsaid, the kind follows what it names — a
     *  definition makes a usage typed by it, any other block a stand-in for it. */
    if (!e.type && !e.def && hit) {
      if (graph.blocks[hit]?.def) {
        b.type = hit;
        delete b.of;
      } else b.type = "reference";
    }
  }
  if (e.def) {
    const attributes = (e.def.attributes ?? []).map((a) => (typeof a["type"] === "string"
      ? { ...a, type: type_of(ctx, a["type"]) ?? "text" } : a)) as unknown as Attribute[];
    /** On a definition, a value is an attribute's default. */
    for (const v of e.values) {
      const a = attributes.find((x) => x.name === v.name);
      if (a) a.default = v.value;
      else {
        const type = read_as([v.value]);
        attributes.push({ name: v.name, ...(type === "text" ? {} : { type }),
                          default: v.value } as Attribute);
      }
    }
    delete b.values;
    b.def = { ...(attributes.length ? { attributes } : {}),
              ...(e.def.ends ? { ends: e.def.ends } : {}) };
  }
  /** A usage sets nothing of its own: it draws as its definition says. */
  const looks = !e.def && b.settings ? Object.keys(b.settings) : [];
  if (looks.length) {
    /** Said by a card it draws in, the card is named as where it was said. */
    const from = e.source ? ` (from ${e.source})` : "";
    ctx.notes.push(`${ctx.file.path}: ${e.name || id} sets ${looks.join(", ")}${from}, `
      + "which a usage cannot; set it on its definition");
    delete b.settings;
  }
  if (b.settings) b.settings = ided(ctx, b.settings);
  return type;
}

/** **A model's overview as its file says it** (docs/presentations.md): the boxes open, About's
 *  groups and its presentations, each name read as a block in reach of the file, a step's
 *  relation as a line the model or the diagram its stop shows draws. What names nothing is said. */
function overview(ctx: Ctx, id: Id, e: Entry): void {
  const b = ctx.graph.blocks[id]!;
  const said = (what: string) => ctx.notes.push(`${ctx.file.path}: ${what}`);
  const block = (word: string, where: string) => {
    const hit = ref(ctx, word, false);
    if (!hit) said(`${where} names ${word}, which is not here`);
    return hit;
  };
  const blocks = (words: readonly string[] | undefined, where: string) =>
    (words ?? []).flatMap((w) => block(w, where) ?? []);
  if (e.open) b.open = blocks(e.open, "open");
  const named = new Set((e.presentations ?? []).map((p) => p.name));
  if (e.about) {
    b.about = e.about.map((g): AboutGroup => ({ name: g.name, ...(g.items ? { items:
      g.items.flatMap((w) => (named.has(w) ? [w] : ref(ctx, w, true) ?? (said(
        `about ${g.name} names ${w}, no block, definition or presentation`), []))) } : {}) }));
  }
  if (!e.presentations) return;
  b.presentations = e.presentations.map((p): Presentation => ({
    name: p.name, ...(p.description ? { description: p.description } : {}),
    ...(p.pace !== undefined ? { pace: p.pace } : {}),
    stops: p.stops.map((s) => {
      const where = `${p.name} / ${s.title}`;
      const at = block(s.at, where) ?? id;
      const show = s.show ? block(s.show, where) : undefined;
      /** A step's line: one the model has, or the shown diagram draws, between its two ends;
       *  a diagram shown through a usage is the one its type names, its ends named in it. */
      const shown = show ? [show, ...(ctx.graph.blocks[show]?.type ? [ctx.graph.blocks[show]!.type!] : [])] : [];
      const within = new Set([...subtree(ctx.graph, id), ...shown.flatMap((x) => subtree(ctx.graph, x))]);
      const end = (word: string) => {
        const w = word.trim();
        const bare = s.show && w.startsWith(`${s.show}${STEP}`) ? w.slice(s.show.length + 1) : w;
        return shown.map((x) => path_to(ctx.graph, bare, x)).find((x): x is Id => x !== undefined);
      };
      /** **A line by its name too** (round 11: two messages between one pair, a step could not
       *  say which): `a -> b: name` lights the one so named. */
      const line = (word: string) => {
        const [pair, ...rest] = word.split(": ");
        const name = rest.join(": ").trim() || undefined;
        let ends;
        try { ends = edge_of(pair!); } catch { said(`${where}: ${word} is no relation`); return; }
        /** An end in the shown diagram: a block under it, else a port of the diagram itself, as
         *  its own file names it (`ping -> urls`). */
        const in_shown = (w: string): { at: Id; part?: Id } | undefined => {
          const at = end(w);
          if (at) return { at };
          const bare = s.show && w.trim().startsWith(`${s.show}${STEP}`)
            ? w.trim().slice(s.show.length + 1) : w.trim();
          for (const x of shown) {
            const port = (ctx.graph.blocks[x]?.ports ?? []).find((q) => q.name === bare);
            if (port) return { at: x, part: port.id };
          }
          return undefined;
        };
        const [from, to] = [in_shown(ends.from) ?? end_of(ctx, ends.from),
                            in_shown(ends.to) ?? end_of(ctx, ends.to)];
        /** An end named by a port meets the line at that port, its block the line's end. */
        const meets = (end: Id, port: Id | undefined, at: Id) => end === at || port === at;
        const hit = from && to ? Object.values(ctx.graph.edges).find((x) =>
          meets(x.from, x.fromPort, from.at) && meets(x.to, x.toPort, to.at)
          && (!from.part || x.fromPort === from.part)
          && (!to.part || x.toPort === to.part) && within.has(x.from)
          && (!name || x.name === name)) : undefined;
        if (!hit) said(`${where}: ${word} is no relation the model has${show ? ` or ${s.show} draws` : ""}; `
          + "add it, or name its ends as the file holding it does (a part of a part: `outer.inner`)");
        return hit?.id;
      };
      const steps = s.steps.map((x) => ({ text: x.text,
        ...(x.relation ? { relation: line(x.relation) } : {}),
        ...(x.mark ? { mark: end(x.mark) ?? block(x.mark, where) } : {}) }))
        .filter((x) => !("relation" in x && !x.relation) && !("mark" in x && !x.mark));
      return { title: s.title, at, summary: s.summary,
               ...(s.open ? { open: blocks(s.open, where) } : {}),
               ...(s.fit ? { fit: blocks(s.fit, where) } : {}),
               ...(show ? { show } : {}), ...(s.into ? { into: s.into } : {}),
               ...(s.pace !== undefined ? { pace: s.pace } : {}),
               ...(steps.length ? { steps } : {}) };
    }),
  }));
}

/** What a definition extends: any definition of that name, of any kind, else a plain one made;
 *  nothing where the name is ambiguous. */
function extended(ctx: Ctx, word: string): Id | undefined {
  const hits = def_hits(ctx.graph, spelled(ctx.aliases, word), scope(ctx));
  if (hits.length > 1) {
    ambiguous(ctx, word.trim(), hits);
    return undefined;
  }
  return hits[0] ?? named(ctx, word, "block");
}

/** A block's cell: a number, or the name of the header block or label heading that line. `said`
 *  is every entry read, by id, for its grid's labels. */
function seat(ctx: Ctx, id: Id, e: Entry, said: ReadonlyMap<Id, Entry>): void {
  if (!e.cell) return;
  const { graph } = ctx;
  const b = graph.blocks[id]!;
  const heads = [...children(graph, b.parent).flatMap((h) => (h.cell && h.name
    ? [{ ...h.cell, text: h.name }] : [])), ...(said.get(b.parent ?? "")?.grid?.labels ?? [])];
  const at = (word: string | number, axis: "r" | "c") => (typeof word === "number" ? word
    : heads.find((h) => h.text === word && h[axis === "r" ? "c" : "r"] === 0)?.[axis]);
  const r = at(e.cell[0], "r");
  const c = at(e.cell[1], "c");
  if (r !== undefined && c !== undefined) b.cell = { r, c };
  else ctx.notes.push(`${ctx.file.path}: ${e.name || id} names a cell no header heads`);
}

/** A grid's lattice: as far as its cells and labels reach, header lines included, and the merges
 *  and labels it says. */
function extent(graph: Graph, id: Id, e: Entry): void {
  const b = graph.blocks[id]!;
  if (!is_grid(graph, id) && !e.grid) return;
  const labels = e.grid?.labels ?? [];
  const cells = [...children(graph, id).flatMap((m) => (m.cell ? [m.cell] : [])), ...labels];
  b.grid = { rows: Math.max(2, ...cells.map((c) => c.r + 1)),
             cols: Math.max(2, ...cells.map((c) => c.c + 1)),
             ...(e.grid?.merges ? { merges: e.grid.merges as never } : {}),
             ...(labels.length ? { labels } : {}) };
}

/** A relation's names read: its ends, its type, and the way it points, kept where its arrow says
 *  otherwise than its type. */
function relation(ctx: Ctx, id: Id, e: Edge): Relation | undefined {
  if (e.dropped) ctx.notes.push(`${ctx.file.path}: ${e.from} to ${e.to} says `
    + `${e.dropped.join(", ")}, which nothing reads; an answer goes under values`);
  const from = end_of(ctx, e.from);
  const to = end_of(ctx, e.to);
  if (!from || !to) {
    ctx.notes.push(`${ctx.file.path}: ${e.from} to ${e.to} names a block that is not here`);
    return undefined;
  }
  const type = e.type ? named(ctx, e.type, "relation") : undefined;
  const settings = e.settings ? ided(ctx, e.settings) : undefined;
  const dir = e.dir && e.dir !== dir_of(ctx.graph, type ?? "line") ? e.dir : undefined;
  const line = { ...(settings?.["line"] as object | undefined), ...(dir ? { dir } : {}) };
  const all = { ...settings, ...(Object.keys(line).length ? { line } : {}) };
  return { id, from: from.at, to: to.at, ...(from.part ? { fromPort: from.part } : {}),
           ...(to.part ? { toPort: to.part } : {}), ...(type && type !== "line" ? { type } : {}),
           ...(e.name ? { name: e.name } : {}),
           ...(e.tags ? { tags: e.tags.flatMap((t) => tag_of(ctx, t) ?? []) } : {}),
           ...(e.constraints
             ? { constraints: e.constraints.flatMap((c) => constraint_of(ctx, c) ?? []) } : {}),
           ...(Object.keys(all).length ? { settings: all as Relation["settings"] } : {}),
           ...(e.values.length ? { values: e.values } : {}),
           ...(e.ends ? { ends: e.ends } : {}) };
}

/** A relation's end a word names: a block, else `block::port` — a block and a port it wears,
 *  its own or read through its definition — else a port of this file's block. */
function end_of(ctx: Ctx, word: string): { at: Id; part?: Id } | undefined {
  const at = ref(ctx, word, false);
  if (at) return { at };
  const steps = word.split(STEP).map((s) => s.trim());
  const port = steps.pop();
  const on = steps.length ? ref(ctx, steps.join(STEP), false) : ctx.file.id;
  const hit = on ? ports_on(ctx.graph, on).find((p) => p.name === port) : undefined;
  return on && hit ? { at: on, part: hit.id } : undefined;
}

/** A block a word names, other than the one asking: one in this file, by name or path; else
 *  **outward**, on each layer holding this file's, nearest first; else a path from the package's
 *  root; else, where `defs`, a definition. */
function ref(ctx: Ctx, word: string, defs: boolean, asking?: Id): Id | undefined {
  return local(ctx, word, asking) ?? on_layer(ctx, word, asking) ?? outward(ctx, word, asking)
    ?? path_to(ctx.graph, word, ctx.slug)
    ?? (defs ? def_ref(ctx.graph, spelled(ctx.aliases, word), scope(ctx))
             : undefined);
}

/** The block a word names on a layer holding this file's, nearest first, up to the package's
 *  root: its one block of that name there, looked for through the notation that holds it, or a
 *  path down from it. Found twice on one layer, it is said and finds none. */
function outward(ctx: Ctx, word: string, asking?: Id): Id | undefined {
  const { graph, file } = ctx;
  for (let at = graph.blocks[file.id]?.parent; at && at !== ctx.slug;
       at = graph.blocks[at]?.parent ?? undefined) {
    const layer = at;
    let twice = false;
    const named = (name: string) => {
      const hits = held_by(graph, layer, name, [asking, file.id]);
      twice ||= hits.length > 1;
      return hits.length === 1 ? hits[0] : undefined;
    };
    const hit = down(ctx, word, named);
    if (hit) return hit;
    if (twice) {
      ambiguous(ctx, word.trim(), held_by(graph, layer, steps_of(word)[0]!, [asking, file.id]));
      return undefined;
    }
  }
  return undefined;
}

/** The blocks of a name a layer holds, through the notation on it, but those left `out`. */
function held_by(graph: Graph, layer: Id, name: string, out: readonly (Id | undefined)[]): Id[] {
  const hits: Id[] = [];
  const look = (at: Id) => {
    for (const c of children(graph, at)) {
      if (!out.includes(c.id) && (c.name ?? "").trim() === name) hits.push(c.id);
      if (is_notation(graph, c.id)) look(c.id);
    }
  };
  look(layer);
  return hits;
}

/** A block another file placed on this file's layer — a directory under it holds that file — by
 *  its one name there, looked for through the notation that holds it; or a path down from it. */
function on_layer(ctx: Ctx, word: string, asking?: Id): Id | undefined {
  const named = (name: string) => {
    const hits = held_by(ctx.graph, ctx.file.id, name, [asking]);
    return hits.length === 1 ? hits[0] : undefined;
  };
  return down(ctx, word, named);
}

/** A block of this file a word names: its one block of that name, or a path down from it. */
function local(ctx: Ctx, word: string, asking?: Id): Id | undefined {
  const named = (name: string) => {
    const hits = entries_of(ctx.file).map(([id]) => id)
      .filter((id) => id !== asking && ctx.graph.blocks[id]?.name?.trim() === name);
    return hits.length === 1 ? hits[0] : undefined;
  };
  return down(ctx, word, named);
}

/** A word read as one name first — notation is named by its words, dots and all — else as a
 *  path: its first step a name `named` finds, the rest walked down from there. */
function down(ctx: Ctx, word: string, named: (name: string) => Id | undefined): Id | undefined {
  const whole = named(word.trim());
  if (whole || !is_path(word)) return whole;
  const [first, ...rest] = steps_of(word);
  const at = named(first!);
  return at ? path_to(ctx.graph, rest.join(STEP), at) : undefined;
}

/** Settings naming definitions by id — what a usage may hold, what a relation's ends may join,
 *  the type a tie is, what a collection's records are — each name read as the definition it
 *  names. */
function ided(ctx: Ctx, settings: Record<string, unknown>): Block["settings"] {
  const id = (word: unknown) => (typeof word === "string"
    ? def_ref(ctx.graph, spelled(ctx.aliases, word), scope(ctx)) ?? word : word);
  const ids = (list: unknown) => (Array.isArray(list) ? list.map(id) : list);
  const out = structuredClone(settings) as Record<string, Record<string, unknown>>;
  const allows = out["allows"];
  if (allows) {
    for (const key of ["holds", "ports", "heads"]) if (key in allows) allows[key] = ids(allows[key]);
    const ends = allows["ends"] as Record<string, unknown> | undefined;
    if (ends) for (const key of ["from", "to"]) if (key in ends) ends[key] = ids(ends[key]);
  }
  if (out["tie"]?.["type"]) out["tie"]["type"] = id(out["tie"]["type"]);
  if (out["records"]?.["of"]) out["records"]["of"] = id(out["records"]["of"]);
  return out as Block["settings"];
}

/** Whether a folder holds anything but definitions and folders. */
function holds_structure(graph: Graph, id: Id): boolean {
  return children(graph, id).some((b) => (b.type === "folder" && !b.def
    ? holds_structure(graph, b.id) : !b.def));
}


/** A package's graph and its definition files, laid under the source folder's root: its root
 *  becomes this one, its library comes with it, and every id they wrote keeps its own prefix or
 *  takes this one — or stays bare, where asked, as `base`'s do. A file saying a definition already
 *  said is a clash, and skipped; one that is a package file, not a definition, is not read. Gives
 *  back which block each file came to, by path, the clashes, and the name the package file gives
 *  its root. */
function defined(graph: Graph, slug: Id, text: string | undefined, files: readonly Leaf[],
                 bare: boolean, pre: string): { filed: Map<string, Id>; clashes: string[]; named?: string;
                                   unnamed: string[] } {
  let from: Graph = { root: slug, blocks: {}, edges: {} };
  try {
    const read = text ? (JSON.parse(text) as { graph?: Graph }).graph : undefined;
    if (read?.blocks && read.root) from = { ...read, edges: read.edges ?? {} };
  } catch { /* an unreadable package file says nothing */ }
  const blocks = { ...from.blocks };
  const said = new Map<string, Id>();
  const clashes: string[] = [];
  for (const leaf of files) {
    let b: Block | null = null;
    try { b = JSON.parse(leaf.text) as Block; } catch { /* not a definition */ }
    if (!b?.id || !b.name || "graph" in b || b.id === from.root) continue;
    if (blocks[b.id]) { clashes.push(leaf.path); continue; }
    blocks[b.id] = { ...b, parent: from.root, def: b.def ?? {} };
    said.set(leaf.path, b.id);
  }
  const lib = from.blocks[from.root]?.library;
  const unnamed = by_names(graph, blocks, lib, said);
  const ids = new Map<Id, Id>([[from.root, slug]]);
  const prefixed = (id: Id) => (bare || id.startsWith(`${slug}.`) ? id
    : id.startsWith(`${from.root}.`) ? `${slug}.${id.slice(from.root.length + 1)}` : `${slug}.${id}`);
  for (const id of Object.keys(blocks)) if (id !== from.root) ids.set(id, prefixed(id));
  for (const c of [...lib?.types ?? [], ...lib?.tags ?? [], ...lib?.interfaces ?? [],
                   ...lib?.constraints ?? []]) ids.set(c.id, prefixed(c.id));
  for (const b of Object.values(blocks)) {
    const id = ids.get(b.id)!;
    const kept = renamed(b, ids);
    if (b.id === from.root) {
      if (kept.library) graph.blocks[slug]!.library = kept.library;
      /** **What the system is** (2026-11-22): the package's own description, its root's. */
      if (b.description) graph.blocks[slug]!.description = b.description;
      if (b.overrides) graph.blocks[slug]!.overrides = overrides_of(graph, b.overrides, unnamed);
      if (b.shown) graph.blocks[slug]!.shown = b.shown.map(pkg_of);
      if (b.package_order) graph.blocks[slug]!.package_order = b.package_order.map(pkg_of);
      /** **A package's flows run its way** unless a flow says otherwise (`direction_of`). */
      if (is_direction(b.direction)) graph.blocks[slug]!.direction = b.direction;
      /** Its colormaps, and the one its diagrams are coloured by. */
      if (Array.isArray(b.colormaps)) graph.blocks[slug]!.colormaps = b.colormaps;
      if (typeof b.colormap === "string") graph.blocks[slug]!.colormap = b.colormap;
      continue;
    }
    forget(graph);
    graph.blocks[id] = { ...kept, id, parent: kept.parent ?? slug };
  }
  /** An edge's end in a file of the folder (`yaml.…`) takes the prefix that file's ids take. */
  const end = (x: Id) => ids.get(x) ?? (/^(yaml|dir)\./.test(x) ? `${pre}${x}` : x);
  for (const e of Object.values(from.edges)) {
    const id = `${slug}.${e.id}`;
    graph.edges[id] = { ...renamed(e, ids), id, from: end(e.from), to: end(e.to) };
  }
  return { filed: new Map([...said].map(([path, id]) => [path, ids.get(id)!])), clashes,
           named: from.blocks[from.root]?.name, unnamed };
}

/** The workspace's looks for imported definitions, each keyed by the definition's id, a name
 *  read as the definition it names; one naming nothing said. */
function overrides_of(graph: Graph, said: Record<Id, Components>, out: string[]): Record<Id, Components> {
  const defs = Object.values(graph.blocks).filter((b) => b.def);
  return Object.fromEntries(Object.entries(said).flatMap(([key, look]) => {
    const id = graph.blocks[key]?.def ? key : defs.find((d) => d.name === key)?.id;
    if (!id) out.push(`${DEFINITIONS}: overrides "${key}", which names no definition in scope`);
    // A look this build cannot read is said, as on a definition
    for (const u of unreadable(look)) out.push(`${DEFINITIONS}: overrides "${key}": ${u.why}`);
    return id ? [[id, look]] : [];
  }));
}

/** **Names everywhere** (2026-11-19): a definition file may name its tags, its type and its
 *  attributes' types as a diagram file does, by name; each is read here as the id it stands
 *  for — this package's first, then what is loaded. A name standing for nothing is said with
 *  its file. */
function by_names(graph: Graph, blocks: Record<Id, Block>, lib: Library | undefined,
                  said: ReadonlyMap<string, Id>): string[] {
  const out: string[] = [];
  const file_of = new Map([...said].map(([path, id]) => [id, path]));
  const pick = (named: { id: Id; name?: string }[], word: string) =>
    named.find((c) => c.id === word)?.id ?? named.find((c) => c.name === word)?.id;
  const tags = [...lib?.tags ?? [], ...all_tags(graph)];
  const types = [...lib?.types ?? [], ...all_types(graph)];
  const defs = [...Object.values(blocks), ...Object.values(graph.blocks).filter((b) => b.def)];
  for (const b of Object.values(blocks)) {
    const where = file_of.get(b.id) ?? DEFINITIONS;
    const known = (word: string, kind: string, hit: Id | undefined) => {
      if (!hit) out.push(`${where}: "${word}" names no ${kind} in scope; declare it or fix it`);
      return hit ?? word;
    };
    if (b.tags) b.tags = b.tags.map((t) => known(t, "tag", pick(tags, t)));
    if (b.type && !is_form(b.type)) b.type = known(b.type, "definition", pick(defs, b.type));
    for (const a of b.def?.attributes ?? []) {
      if (a.type && !is_form(a.type)) {
        a.type = known(a.type, "type", pick(types, a.type) ?? pick(defs, a.type));
      }
    }
  }
  return out;
}

/** The definition a word names (`def_hits`): an id or a qualified name; else this package's, then
 *  the file's packages' in order, then `base`'s. More than one is refused and said. Nothing, and
 *  it is made here, at the package's root — a relation definition as a plain line — and said. */
function named(ctx: Ctx, word: string, kind: "block" | "relation"): Id | undefined {
  const { graph, slug, made } = ctx;
  const said = spelled(ctx.aliases, word);
  const pkg = package_named(graph, said);
  if (pkg && ![...ctx.within, ...ctx.imports, BASE_PACKAGE].includes(pkg)) {
    ctx.notes.push(`${ctx.file.path}: "${word.trim()}" names ${pkg}, which ${DEFINITIONS} `
      + "does not import");
  }
  const of_kind = fits_domain(graph, kind);
  /** A package never leans on the workspace, which it would have to carry. */
  const fits = (id: Id) => of_kind(id)
    && (slug === graph.root || package_of(graph, id) !== graph.root);
  const hits = def_hits(graph, said, { ...scope(ctx), fits });
  if (hits.length === 1 && made.get(said) === hits[0]) made_note(ctx, said, "definition");
  if (hits.length === 1) return hits[0]!;
  if (hits.length > 1) {
    ambiguous(ctx, said, hits);
    return undefined;
  }
  /** Each kind its own id, so a made block type and a made relation of one name stay apart. */
  const id = `${ctx.pre}${kind === "block" ? "type" : kind}.${slug_of(said)}`;
  if (!def_at(graph, id)) {
    forget(graph);
    graph.blocks[id] = { id, parent: slug, name: said, def: {},
                         ...(kind === "relation" ? { type: "line" } : {}) } as Block;
    made.set(said, id);
    made_note(ctx, said, kind === "block" ? "definition" : "relation definition");
  }
  return id;
}

/** The tag a word names: this package's, or one the file's packages hold. Nothing, and it is
 *  made in this package's library. */
function tag_of(ctx: Ctx, word: string): Id | undefined {
  const said = word.trim();
  const hit = in_scope(ctx, all_tags(ctx.graph), said);
  if (hit && ctx.made.get(said) === hit) made_note(ctx, said, "tag");
  if (hit !== undefined) return hit ?? undefined;
  const id = tag_id(ctx.pre, said);
  library(ctx.graph, ctx.slug, ctx.pre, { tags: [{ name: said }] });
  made_note(ctx, said, "tag");
  ctx.made.set(said, id);
  return id;
}

/** **A name nothing in scope holds is said where it is written** (2026-11-19), every file that
 *  writes it (2026-11-20): it is made so the file still reads, but `check` fails until it is
 *  declared or the name is fixed. */
function made_note(ctx: Ctx, said: string, kind: string): void {
  const note = `${ctx.file.path}: "${said}" names no ${kind} in scope, so one was made; `
    + `declare it (package.json or a definition file) or fix the name`;
  if (!ctx.notes.includes(note)) ctx.notes.push(note);
}

/** What an attribute or an interface carries, by name: a form, a type of this package or the
 *  file's packages, or a block definition. Nothing, and an alias of text is made in this
 *  package's library. */
function type_of(ctx: Ctx, word: string): Id | undefined {
  const said = spelled(ctx.aliases, word);
  if (is_form(said)) return said;
  const typed = in_scope(ctx, all_types(ctx.graph), said);
  if (typed && ctx.made.get(said) === typed) made_note(ctx, said, "type");
  if (typed !== undefined) return typed ?? undefined;
  const hit = def_ref(ctx.graph, said, { ...scope(ctx), fits: fits_domain(ctx.graph, "block") });
  if (hit) return hit;
  library(ctx.graph, ctx.slug, ctx.pre, { types: [{ name: said, form: "text" }] });
  made_note(ctx, said, "type");
  ctx.made.set(said, type_id(ctx.pre, said));
  return type_id(ctx.pre, said);
}

/** A library type's id: its own kind, so a made block definition of one name (`type.`) and a
 *  made type stay apart. */
function type_id(pre: string, name: string): Id {
  return `${pre}datatype.${slug_of(name)}`;
}

/** A library tag's id. */
function tag_id(pre: string, name: string): Id {
  return `${pre}tag.${slug_of(name)}`;
}

/** A library constraint's id. */
function constraint_id(pre: string, name: string): Id {
  return `${pre}constraint.${slug_of(name)}`;
}

/** A constraint, by name: one of this package or the file's packages. Nothing, and an empty one
 *  is made in this package's library. */
function constraint_of(ctx: Ctx, word: string): Id | undefined {
  const said = word.trim();
  const hit = in_scope(ctx, all_constraints(ctx.graph), said);
  if (hit !== undefined) return hit ?? undefined;
  library(ctx.graph, ctx.slug, ctx.pre, { constraints: [{ name: said }] });
  return constraint_id(ctx.pre, said);
}

/** A library interface definition's id. */
function interface_id(pre: string, name: string): Id {
  return `${pre}interface.${slug_of(name)}`;
}

/** What a port carries, by name: an interface definition of this package or the file's
 *  packages. Nothing, and one is made in this package's library. */
function interface_of(ctx: Ctx, word: string): Id | undefined {
  const said = word.trim();
  const hit = in_scope(ctx, all_interfaces(ctx.graph), said);
  if (hit !== undefined) return hit ?? undefined;
  /** **A port may carry a data definition** (docs/diagrams/dataflow.md): what flows through it. */
  const data = def_ref(ctx.graph, spelled(ctx.aliases, said), scope(ctx));
  if (data) return data;
  library(ctx.graph, ctx.slug, ctx.pre, { interfaces: [{ name: said }] });
  return interface_id(ctx.pre, said);
}

/** The one named component of this name the file may see (`component_hits`): its own package's,
 *  then its packages' in order, then `base`'s. More than one is refused, said, and `null`, so
 *  nothing is made in its place; none is `undefined`. */
function in_scope(ctx: Ctx, held: readonly { id: Id; name: string; pkg: Id }[],
                  name: string): Id | null | undefined {
  const hits = component_hits(ctx.graph, held, spelled(ctx.aliases, name), ctx.within,
                              ctx.imports);
  if (hits.length > 1) {
    ambiguous(ctx, name, hits);
    return null;
  }
  return hits[0];
}

/** A name found more than once where it was first found, said with what it could be. */
function ambiguous(ctx: Ctx, word: string, hits: readonly Id[]): void {
  ctx.notes.push(`${ctx.file.path}: "${word}" could be ${hits.join(", ")}; qualify it`);
}

/** Attributes from what usages answered: every name said, in the order first said, each typed
 *  by what all its values read as. */
function inferred(sets: readonly Value[][]): Attribute[] {
  const names = [...new Set(sets.flatMap((s) => s.map((v) => v.name)))];
  return names.map((name) => {
    const said = sets.flatMap((s) => s.filter((v) => v.name === name && v.value).map((v) => v.value));
    const type = read_as(said);
    return type === "text" ? { name } : { name, type };
  });
}

/** The form some values all read as: a number, a flag, a link, else text. */
function read_as(said: readonly string[]): (typeof FORMS)[number] {
  return !said.length ? "text"
    : said.every((v) => /^-?\d+(\.\d+)?$/.test(v)) ? "number"
    : said.every((v) => v === "true" || v === "false") ? "flag"
    : said.every((v) => /^https?:\/\/\S+$/.test(v)) ? "link" : "text";
}

/** The id a source folder's `package.json` gives its package, where it says one. */
function declared(leaves: readonly Leaf[]): string | undefined {
  const text = leaves.find((l) => l.path === "package.json")?.text;
  try {
    const id = text ? (JSON.parse(text) as { id?: unknown }).id : undefined;
    return typeof id === "string" && id.trim() ? id : undefined;
  } catch { return undefined; }
}

/** A name as an id part: lower case, words joined by dashes. */
function slug_of(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "package";
}

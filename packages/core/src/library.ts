/** Named components: the types, tags and interface definitions a package holds as data on its
 *  root, beside its blocks. Never blocks, never drawn on a layer; elements carry them by id. */

import { base_of, def_at, def_named, is_tie, package_of, packages, setting_of,
         tags_stated } from "./defs";
import { groups_of, holders_over, is_region, lattice_of } from "./holders";
import { shown_name } from "./names";
import { COLORMAPS_BUILT_IN, FORMS, KINDS, type Colormap, type Constraint, type LibraryEntry, type Form, type Graph, type Id,
         type Interface, type Library, type Mutation, type Tag, type Type } from "./types";
import { kept } from "./memo";

/** A named component and the package holding it. */
export type Named<T> = T & { pkg: Id };


/** A package's library, empty where it holds none. */
export function library_of(graph: Graph, pkg: Id): Library {
  return graph.blocks[pkg]?.library ?? {};
}

/** Every tag of every package, the workspace's first. */
export function all_tags(graph: Graph): Named<Tag>[] {
  return held(graph, "tags");
}

/** Every type of every package, the workspace's first. */
export function all_types(graph: Graph): Named<Type>[] {
  return held(graph, "types");
}

/** Every interface definition of every package, the workspace's first. */
export function all_interfaces(graph: Graph): Named<Interface>[] {
  return held(graph, "interfaces");
}


/** Every constraint of every package, the workspace's first. */
export function all_constraints(graph: Graph): Named<Constraint>[] {
  return held(graph, "constraints");
}

/** The constraint with this id. */
export function constraint_at(graph: Graph, id: Id | undefined): Named<Constraint> | undefined {
  return id ? all_constraints(graph).find((t) => t.id === id) : undefined;
}

/** The constraint a word names: by id, or by name, the workspace's own first. */
export function constraint_named(graph: Graph, word: string): Named<Constraint> | undefined {
  const want = word.trim();
  return constraint_at(graph, want) ?? all_constraints(graph).find((t) => t.name === want);
}

/** A library entry of any kind, with its kind and package. */
export type Filed = Named<LibraryEntry> & { kind: keyof Library };

/** The library entry with this id, of any kind. */
export function entry_at(graph: Graph, id: Id | undefined): Filed | undefined {
  if (!id) return undefined;
  for (const kind of KINDS) {
    const hit = held(graph, kind).find((e) => e.id === id);
    if (hit) return { ...hit, kind };
  }
  return undefined;
}

/** The interface definition with this id. */
export function interface_at(graph: Graph, id: Id | undefined): Named<Interface> | undefined {
  return id ? all_interfaces(graph).find((t) => t.id === id) : undefined;
}

/** The interface definition a word names: by id, or by name, the workspace's own first. */
export function interface_named(graph: Graph, word: string): Named<Interface> | undefined {
  const want = word.trim();
  return interface_at(graph, want) ?? all_interfaces(graph).find((t) => t.name === want);
}

/** One kind of named component across every package, the workspace's first. */
function held<K extends keyof Library>(graph: Graph, kind: K): Named<NonNullable<Library[K]>[number]>[] {
  /** Read once per set of blocks: a resolver asks on every link of every chain. */
  return kept(graph, `held|${graph.root}|${kind}`, () => {
    const roots = packages(graph)
      .sort((a, z) => Number(z.id === graph.root) - Number(a.id === graph.root));
    return roots.flatMap((p) => (p.library?.[kind] ?? []).map((c) => ({ ...c, pkg: p.id })));
  });
}

/** The tag with this id. */
export function tag_at(graph: Graph, id: Id | undefined): Named<Tag> | undefined {
  return id ? all_tags(graph).find((t) => t.id === id) : undefined;
}

/** **A tag's path** (docs/colormaps.md): its name under the names of the tags it extends,
 *  outermost first, as `risk/critical`. */
export function tag_path(graph: Graph, id: Id): string {
  const names: string[] = [];
  const seen = new Set<Id>();
  for (let t = tag_at(graph, id); t && !seen.has(t.id); t = tag_at(graph, t.type)) {
    seen.add(t.id);
    names.unshift(t.name);
  }
  return names.join("/");
}

/** Whether an id names a tag. */
export function is_tag(graph: Graph, id: Id | undefined): boolean {
  return !!tag_at(graph, id);
}

/** The tag a word names: by id, or by name, the workspace's own first. */
export function tag_named(graph: Graph, word: string): Named<Tag> | undefined {
  const want = word.trim();
  return tag_at(graph, want) ?? all_tags(graph).find((t) => t.name === want);
}

/** The type with this id. */
export function type_at(graph: Graph, id: Id | undefined): Named<Type> | undefined {
  return id ? all_types(graph).find((t) => t.id === id) : undefined;
}

/** The type a word names: by id, or by name, the workspace's own first. */
export function type_named(graph: Graph, word: string): Named<Type> | undefined {
  const want = word.trim();
  return type_at(graph, want) ?? all_types(graph).find((t) => t.name === want);
}

/** Whether a word is one of the engine's forms. */
export function is_form(word: string | undefined): word is Form {
  return (FORMS as readonly unknown[]).includes(word);
}

/** What a word names as a type: a form, a type, or a block definition — by id or by name, the
 *  workspace's own first. */
export function typed_as(graph: Graph, word: string): Id | undefined {
  const want = word.trim();
  if (is_form(want)) return want;
  if (def_at(graph, want)) return want;
  return type_named(graph, want)?.id ?? def_named(graph, want, "block")?.id;
}

/** What a type id reads as: its type's name, a definition's, or the form itself. */
export function type_name(graph: Graph, id: Id | undefined): string {
  if (!id) return "text";
  return type_at(graph, id)?.name ?? def_at(graph, id)?.name ?? id;
}

/** The package a named component is held in. */
export function library_home(graph: Graph, id: Id): Id | undefined {
  return entry_at(graph, id)?.pkg;
}

/** The tags an element carries, in order: the nearest list its chain states. */
export function tags_of(graph: Graph, id: Id): Id[] {
  return tags_stated(graph, id).ids;
}

/** Whether a name is held in a package's library, by anything but `except`. */
export function library_names(graph: Graph, pkg: Id, name: string, except?: Id): boolean {
  const lib = library_of(graph, pkg);
  return KINDS.flatMap((k) => lib[k] ?? []).some((c) => c.id !== except && c.name === name);
}

/** A package's library with one tag put in, or replaced by id. */
export function put_tag(graph: Graph, pkg: Id, tag: Tag): Mutation {
  const lib = library_of(graph, pkg);
  return { op: "set_library", id: pkg, library: { ...lib, tags: put(lib.tags, tag) } };
}

/** A package's library with one type put in, or replaced by id. */
export function put_type(graph: Graph, pkg: Id, type: Type): Mutation {
  const lib = library_of(graph, pkg);
  return { op: "set_library", id: pkg, library: { ...lib, types: put(lib.types, type) } };
}

/** A package's library with one interface definition put in, or replaced by id. */
export function put_interface(graph: Graph, pkg: Id, one: Interface): Mutation {
  const lib = library_of(graph, pkg);
  return { op: "set_library", id: pkg, library: { ...lib, interfaces: put(lib.interfaces, one) } };
}

/** A package's library with one constraint put in, or replaced by id. */
export function put_constraint(graph: Graph, pkg: Id, one: Constraint): Mutation {
  const lib = library_of(graph, pkg);
  return { op: "set_library", id: pkg, library: { ...lib, constraints: put(lib.constraints, one) } };
}

/** Each library holding one of these components, with them taken out. */
export function drop_named(graph: Graph, ids: readonly Id[]): Mutation[] {
  const pkgs = new Set(ids.map((id) => library_home(graph, id)).filter((p): p is Id => !!p));
  return [...pkgs].map((pkg): Mutation => ({ op: "set_library", id: pkg,
    library: library_map(library_of(graph, pkg), (list) => list.filter((c) => !ids.includes(c.id)))
      ?? {} }));
}

/** A list with one entry put in, or replaced where its id is there. */
function put<T extends { id: Id }>(list: T[] | undefined, one: T): T[] {
  const had = (list ?? []).some((c) => c.id === one.id);
  return had ? list!.map((c) => (c.id === one.id ? one : c)) : [...list ?? [], one];
}

/** What uses a named component: blocks and lines carrying a tag or held to a constraint, blocks
 *  with an attribute typed by a type, and blocks with a port of an interface definition. */
export function users_of(graph: Graph, id: Id): Id[] {
  const blocks = Object.values(graph.blocks).filter((b) => b.tags?.includes(id)
    || b.constraints?.includes(id) || b.def?.attributes?.some((a) => a.type === id)
    || b.ports?.some((p) => p.type === id));
  const lines = Object.values(graph.edges).filter((e) => e.tags?.includes(id)
    || e.constraints?.includes(id));
  return [...blocks, ...lines].map((x) => x.id);
}

/** A registry: one package's entries of one kind of named component, and where each is used.
 *  Worked out from the library, never stored. */
export type Registry = { pkg: Id; kind: keyof Library };

/** A registry's id, worked out from its package and kind — never a block's — so the canvas can
 *  open it as it opens a block. */
export function registry_id(registry: Registry): Id {
  return `${registry.pkg}/@${registry.kind}`;
}

/** A registry's id: its package, then its kind. */
const REGISTRY = new RegExp(`^(.+)/@(${KINDS.join("|")})$`);

/** The registry an id names, or null. */
export function registry_at(graph: Graph, id: Id | null | undefined): Registry | null {
  const m = id ? REGISTRY.exec(id) : null;
  return m && graph.blocks[m[1]!]?.parent === null
    ? { pkg: m[1]!, kind: m[2] as keyof Library } : null;
}

/** A library with each kind that holds entries passed through `f`, or undefined where none
 *  does: the one place a library is built kind by kind. */
export function library_map(lib: Library,
                            f: (list: LibraryEntry[]) => LibraryEntry[]): Library | undefined {
  const kinds = KINDS.filter((k) => lib[k]?.length);
  return kinds.length
    ? Object.fromEntries(kinds.map((k) => [k, f(lib[k] as LibraryEntry[])])) as Library
    : undefined;
}

/** The registry an entry belongs to: its package and kind; null for anything else. */
export function registry_of(graph: Graph, id: Id | null | undefined): Registry | null {
  const e = entry_at(graph, id ?? undefined);
  return e ? { pkg: e.pkg, kind: e.kind } : null;
}

/** How many times a block or a line uses an entry: once for a tag it carries, once for each
 *  attribute typed by it, once for each port of it. */
export function uses_by(graph: Graph, entry: Id, user: Id): number {
  const b = graph.blocks[user];
  const tagged = (b ?? graph.edges[user])?.tags?.includes(entry) ? 1 : 0;
  const held = (b ?? graph.edges[user])?.constraints?.includes(entry) ? 1 : 0;
  return tagged + held + (b?.def?.attributes?.filter((a) => a.type === entry).length ?? 0)
    + (b?.ports?.filter((p) => p.type === entry).length ?? 0);
}

/** A tag an annotation gives a block by its name: a group's or a region's, to what it encloses; a
 *  label's, to what it is tied to; a grid label's, to what sits on its line or in its cell (`at`,
 *  the label's own cell). Derived, never stored on the member. */
export type Given = { name: string; from: Id; tie?: Id; at?: { r: number; c: number } };

/** The tags annotations give a block: the labels of its grid's row, column and cell, the regions
 *  enclosing it, nearest first, the groups it carries, then its labels. */
export function given_of(graph: Graph, id: Id): Given[] {
  const out: Given[] = [];
  const b = graph.blocks[id];
  const g = b?.cell ? lattice_of(graph, b.parent ?? undefined) : null;
  if (b?.cell && g && b.cell.r > 0 && b.cell.c > 0) {
    const { r, c } = b.cell;
    for (const l of g.labels ?? []) {
      const covers = (l.r === r && l.c === 0) || (l.r === 0 && l.c === c) || (l.r === r && l.c === c);
      if (covers) out.push({ name: l.text, from: b.parent!, at: { r: l.r, c: l.c } });
    }
  }
  for (const h of holders_over(graph, id)) {
    const name = h.name?.trim();
    if (name && is_region(graph, h.id)) out.push({ name, from: h.id });
  }
  /** A group gives its tag named or not: unnamed, it reads as its handle. */
  for (const g of groups_of(graph, id)) out.push({ name: shown_name(graph, g), from: g });
  for (const e of Object.values(graph.edges)) {
    const other = e.from === id ? e.to : e.to === id ? e.from : null;
    const name = other ? graph.blocks[other]?.name?.trim() : "";
    if (other && name && is_tie(graph, e.id) && base_of(graph, other) === "label") {
      out.push({ name, from: other, tie: e.id });
    }
  }
  return out;
}


/** **The colormap a layer's cards are coloured by** (docs/colormaps.md): the name its block says,
 *  else its package root's, else `kind`; a built-in by its name, else the colormap of that name in
 *  the layer's own package, then any other. A name naming none is `kind`. `tag` is written out:
 *  each top-level tag in list order, its own hue where it has one, else the next identity. */
export function colormap_of(graph: Graph, layer: Id): Colormap | "kind" | "none" {
  const pkg = package_of(graph, layer);
  const name = graph.blocks[layer]?.colormap ?? graph.blocks[pkg]?.colormap ?? "kind";
  if (name === "kind" || name === "none") return name;
  if (name === "tag") return by_tag(graph);
  const own = graph.blocks[pkg]?.colormaps ?? [];
  const all = [...own, ...packages(graph).flatMap((p) => (p.id === pkg ? [] : p.colormaps ?? []))];
  return all.find((m) => m.name === name) ?? "kind";
}

/** Whether a name is a built-in colormap's. */
export function is_built_in_colormap(name: string): boolean {
  return (COLORMAPS_BUILT_IN as readonly string[]).includes(name);
}

/** The built-in `tag` colormap: one rule per top-level tag, in list order. */
function by_tag(graph: Graph): Colormap {
  const tops = all_tags(graph).filter((t) => !tag_at(graph, t.type));
  return { name: "tag", by: "tag", fallback: "kind", rules: tops.map((t, i) => {
    const hue = setting_of(graph, t.id, "style")["hue"];
    return { match: t.name, ...(typeof hue === "number" ? { hue } : { colour: (i % 8) + 1 }) };
  }) };
}

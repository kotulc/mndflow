/** What the browser binds. */

import { createStore, del, get, keys, setMany } from "idb-keyval";
import { graph_of, model_of, type System } from "@mnd/cards";
import type { Files, Log, Mutation, Net, Storage } from "@mnd/core";

const DB = createStore("mnd", "workspace");
const LOG = "log";

/** A body as the stored log carries it: the hash of text kept once, beside it. */
type Ref = { $blob: string };

/** The log in IndexedDB, with every body swapped for a content hash. */
export async function browser_storage(): Promise<Storage> {
  const stored = await get<Log>(LOG, DB);
  const kept = new Set((await keys(DB)).map(String).filter((k) => k !== LOG));
  const log = stored ? await unpack(stored) : null;
  if (log) await sweep(stored!, kept);

  let pending: Log | null = null;
  let writing = false;
  const flush = async () => {
    writing = true;
    while (pending) {
      const next = pending;
      pending = null;
      try {
        const { packed, blobs } = await pack(next, kept);
        await setMany([...blobs, [LOG, packed]], DB);
        for (const [k] of blobs) kept.add(k);
      } catch {
        window.dispatchEvent(new CustomEvent("mnd:full"));
      }
    }
    writing = false;
  };

  return {
    read: () => log,
    write(next) {
      pending = next;
      if (!writing) void flush();
    },
    clear() {
      pending = null;
      void del(LOG, DB);
    },
  };
}

/** **A model opened to be read**: a network of sites (`?network=<its index>`, the model mndfeed gives), or a
 *  system of cards (`?system=<its system.json>`), held for this visit alone. Null when neither is asked
 *  for; one that does not answer opens on a block saying so. */
export async function network_of(query: string): Promise<{ storage: Storage; opening: string; system?: System } | null> {
  const said = new URLSearchParams(query);
  const cards = said.get("system");
  const asked = cards ?? said.get("network");
  if (!asked) return null;
  const storage: Storage = { read: () => null, write() {}, clear() {} };
  const lost = (name: string) => ({ storage, opening: JSON.stringify({ schema: "1.0", id: "workspace", graph: { root: "workspace",
    blocks: { workspace: { id: "workspace", parent: null, name } }, edges: {} } }) });
  let at: URL;
  const wrong = `That is not a ${cards ? "system" : "network"}'s address`;
  try { at = cards ? new URL(cards, location.href) : new URL("api/model", new URL(asked, location.href).href.replace(/\/*$/, "/")); } catch { return lost(wrong); }
  if (!["http:", "https:"].includes(at.protocol)) return lost(wrong);
  try {
    const got = await fetch(at, { signal: AbortSignal.timeout(15_000) });
    if (!got.ok) throw new Error(String(got.status));
    const text = await got.text();
    if (!cards) return { storage, opening: text };
    const system = graph_of(JSON.parse(text));
    if (!system) return lost("That address holds no system cards");
    return { storage, opening: JSON.stringify(model_of(system)), system };
  } catch {
    return lost(`${at.host} could not be reached`);
  }
}

/** Every body in a mutation, including those inside a checkpoint's blocks. */
function bodies(m: Mutation): { body?: unknown }[] {
  if (m.op === "set_body") return [m];
  if (m.op === "add_block") return [m.block];
  if (m.op === "checkpoint") return Object.values(m.graph.blocks);
  return [];
}

/** The log with bodies swapped for hashes, and the texts not yet stored. */
async function pack(log: Log, kept: ReadonlySet<string>) {
  const packed: Log = structuredClone(log);
  const blobs: [string, string][] = [];
  for (const step of packed) {
    for (const m of step.mutations) {
      for (const holder of bodies(m)) {
        if (typeof holder.body !== "string" || !holder.body) continue;
        const key = await sha(holder.body);
        if (!kept.has(key) && !blobs.some(([k]) => k === key)) blobs.push([key, holder.body]);
        holder.body = { $blob: key } satisfies Ref;
      }
    }
  }
  return { packed, blobs };
}

/** The stored log with every hash swapped back for its text. */
async function unpack(stored: Log): Promise<Log> {
  const log = structuredClone(stored);
  for (const step of log) {
    for (const m of step.mutations) {
      for (const holder of bodies(m)) {
        const ref = holder.body as Ref | undefined;
        if (ref && typeof ref === "object") holder.body = (await get<string>(ref.$blob, DB)) ?? "";
      }
    }
  }
  return log;
}

/** Texts no step refers to any more are dropped. */
async function sweep(stored: Log, kept: Set<string>): Promise<void> {
  const used = new Set<string>();
  for (const step of stored) {
    for (const m of step.mutations) {
      for (const holder of bodies(m)) {
        const ref = holder.body as Ref | undefined;
        if (ref && typeof ref === "object") used.add(ref.$blob);
      }
    }
  }
  const gone = [...kept].filter((k) => !used.has(k));
  await Promise.all(gone.map((k) => del(k, DB)));
  for (const k of gone) kept.delete(k);
}

/** Hashes already worked out, so an unchanged body is never hashed twice. */
const hashed = new Map<string, string>();

async function sha(text: string): Promise<string> {
  const known = hashed.get(text);
  if (known) return known;
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const hex = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
  hashed.set(text, hex);
  return hex;
}

/** Fetching, and nothing else; what comes back goes through the door. */
export function browser_net(): Net {
  return {
    async get(where) {
      try {
        const got = await fetch(where);
        return got.ok ? await got.text() : null;
      } catch {
        return null;
      }
    },
  };
}

export function browser_files(): Files {
  return {
    async save(name, text) {
      const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    },
    async open() {
      const [got] = await picked(["application/json", ".json"], false);
      return got ? got.text() : null;
    },
    async text(accept) {
      const [got] = await picked(accept, false);
      return got ? { path: got.name, text: await got.text() } : null;
    },
    async folder() {
      const got = await picked([], true);
      if (!got.length) return null;
      const name = got[0]!.webkitRelativePath.split("/")[0] || "source";
      const files = await Promise.all(got.map(async (f) => ({
        path: f.webkitRelativePath.split("/").slice(1).join("/") || f.name, text: await f.text(),
      })));
      return { name, files };
    },
  };
}

/** What the user picks: one file of the sorts said, or every file under a folder. */
function picked(accept: readonly string[], folder: boolean): Promise<File[]> {
  return new Promise((done) => {
    const input = document.createElement("input");
    input.type = "file";
    if (folder) input.setAttribute("webkitdirectory", "");
    else input.accept = accept.join(",");
    input.onchange = () => done(Array.from(input.files ?? []));
    input.oncancel = () => done([]);
    input.click();
  });
}

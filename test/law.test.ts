/** The one law, as a test. */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..");
const PACKAGES = join(ROOT, "packages");

/** Who may import whom in `src/`. */
const ALLOWED: Record<string, readonly string[]> = {
  /** The icon set and line heads as data, shared by the drawing and other apps. */
  glyphs: [],
  /** System cards: read, joined, checked, and written as a deck. Shared with every mnd project. */
  cards: ["glyphs"],
};

type Arrow = { file: string; from: string; to: string; where: "src" | "test" };

/** A package is a directory with a manifest. */
function packages(): string[] {
  return readdirSync(PACKAGES).filter((name) => {
    const dir = join(PACKAGES, name);
    return statSync(dir).isDirectory() && existsSync(join(dir, "package.json"));
  });
}

function sources(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...sources(full));
    else if (/\.tsx?$/.test(name)) out.push(full);
  }
  return out;
}

function arrows(): Arrow[] {
  const found: Arrow[] = [];
  const re = /\bfrom\s+["']@mnd\/([a-z-]+)/g;
  for (const from of packages()) {
    for (const where of ["src", "test"] as const) {
      for (const file of sources(join(PACKAGES, from, where))) {
        for (const hit of readFileSync(file, "utf8").matchAll(re)) {
          const to = hit[1]!;
          if (to === from) continue;
          found.push({ file: relative(ROOT, file).replace(/\\/g, "/"), from, to, where });
        }
      }
    }
  }
  return found;
}

const say = (a: Arrow) => `${a.file}: ${a.from} → ${a.to}`;

describe("dependencies run one way", () => {
  it("has a rule for every package, and a package for every rule", () => {
    expect(packages().sort()).toEqual(Object.keys(ALLOWED).sort());
  });

  it("draws no arrow in src the map does not allow", () => {
    const wrong = arrows()
      .filter((a) => a.where === "src")
      .filter((a) => !ALLOWED[a.from]!.includes(a.to));
    expect(wrong.map(say)).toEqual([]);
  });

  /** Declared, and not necessarily at run time. */
  it("keeps every manifest in step with what its src imports", () => {
    const missing: string[] = [];
    for (const from of packages()) {
      const manifest = JSON.parse(readFileSync(join(PACKAGES, from, "package.json"), "utf8"));
      const declared = new Set([...Object.keys(manifest.dependencies ?? {}),
                                ...Object.keys(manifest.devDependencies ?? {})]);
      for (const a of arrows().filter((x) => x.from === from && x.where === "src")) {
        if (!declared.has(`@mnd/${a.to}`)) missing.push(`${from} imports ${a.to} undeclared`);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  it("has no cycle among the packages", () => {
    const out = new Map(packages().map((p) => [p, ALLOWED[p] ?? []]));
    const reaches = (from: string, to: string, seen = new Set<string>()): boolean => {
      if (seen.has(from)) return false;
      seen.add(from);
      for (const next of out.get(from) ?? []) {
        if (next === to || reaches(next, to, seen)) return true;
      }
      return false;
    };
    const cycles = packages().filter((p) => reaches(p, p));
    expect(cycles).toEqual([]);
  });
});

describe("nothing reaches past an index", () => {
  it("imports a package by its name, never a deep path", () => {
    const found: string[] = [];
    for (const from of packages()) {
      for (const file of sources(join(PACKAGES, from, "src"))) {
        for (const hit of readFileSync(file, "utf8").matchAll(/from\s+["'](@mnd\/[^"']+)/g)) {
          if (hit[1]!.split("/").length > 2) {
            found.push(`${relative(ROOT, file).replace(/\\/g, "/")}: ${hit[1]}`);
          }
        }
      }
    }
    expect(found).toEqual([]);
  });
});

describe("the packages bind no port", () => {
  it("which are an app's to bind", () => {
    const bindings: string[] = [];
    for (const from of packages()) {
      for (const file of sources(join(PACKAGES, from, "src"))) {
        const text = readFileSync(file, "utf8");
        if (/\blocalStorage\b|\bdocument\.createElement\("a"\)/.test(text)) {
          bindings.push(relative(ROOT, file).replace(/\\/g, "/"));
        }
      }
    }
    expect(bindings).toEqual([]);
  });
});

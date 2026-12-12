/** Packs the built glyphs for apps outside this repo (mndmap): `dist` with its own manifest
 *  pointing at the built files, as a tarball beside this one. */

import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";


const own = JSON.parse(readFileSync("package.json", "utf8"));
const manifest = { name: own.name, version: own.version, description: own.description,
                   type: "module", main: "./index.js", types: "./index.d.ts",
                   exports: { ".": { types: "./index.d.ts", default: "./index.js" } } };
writeFileSync("dist/package.json", JSON.stringify(manifest, null, 2) + "\n");
execSync("npm pack ./dist --pack-destination .", { stdio: "inherit" });

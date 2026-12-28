import { createRoot } from "react-dom/client";
import { boot_of, type Boot } from "@mnd/core";
import { App } from "./App";
import ELK from "elkjs/lib/elk-api.js";
import elk_worker from "elkjs/lib/elk-worker.min.js?url";
import { load_avoid, set_elk } from "@mnd/views";
import wasm from "libavoid-wasm?url";
import { at } from "./host";
import { browser_storage, network_of } from "./ports";
import "mndmap/theme.css";
import "@mnd/theme/ramp.css";
import "@mnd/theme/base.css";
import "@mnd/theme/icons.css";
import "@mnd/theme/card.css";
import "@mnd/theme/face.css";
import "@mnd/stage/src/flow.css";
import "@mnd/stage/src/routes.css";
import "@mnd/stage/src/groups.css";
import "@mnd/explorer/src/explorer.css";
import "@mnd/stage/src/stage.css";
import "@mnd/tray/src/tray.css";
import "@mnd/tray/src/fields.css";
import "@mnd/tray/src/preview.css";

/** Placement runs in its own worker, so a large model never stalls the page. */
set_elk(new ELK({ workerUrl: elk_worker }));

/** The workspace and the router are loaded before the app mounts, so the session reads it at once
 *  and lines route round cards from the first draw. Storage empty opens the bootstrap's workspace;
 *  a network asked for (`?network=`) opens beside the reader's own work, which it neither reads nor writes. */
void Promise.all([browser_storage(), load_avoid(wasm), fetch(at("/mndflow.yaml"))
  .then((r) => r.ok ? r.text() : "")]).then(async ([storage, , yaml]) => {
  const boot: Boot = boot_of(yaml);
  const network = await network_of(location.search);
  if (network) {
    createRoot(document.getElementById("root")!).render(<App {...network} boot={boot} />);
    return;
  }
  const opening = storage.read() || !boot.workspace ? undefined : await fetch(at(boot.workspace))
    .then((r) => r.ok ? r.text() : undefined);
  createRoot(document.getElementById("root")!).render(
    <App storage={storage} boot={boot} opening={opening} />);
});

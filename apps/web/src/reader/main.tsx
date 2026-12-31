/** The reader alone, for a site to carry (`scripts/release-reader.mjs`): the system at `?system=`, else the `system.json` over
 *  the folder it is served from. Where the page says there is a network (`hub`) and this site is its home, that wider system
 *  is drawn in its place, in which each card is told of by its own site. */
import { createRoot } from "react-dom/client";
import { front } from "@mnd/cards";
import { held as page } from "mndmap/library";
import { elk } from "./elk";
import { Reader, say, type Held } from "./Reader";
import { system_from } from "./systems";
import "mndmap/theme.css";
import "./reader.css";

const query = new URLSearchParams(location.search);
const asked = query.get("system");
// In place of the picture on a slide
const on = query.has("embed");
const at = new URL(asked ?? "../system.json", location.href);
const SOON = 2500;
const root = createRoot(document.getElementById("root")!);
const lost = (why: string) => { root.render(<p className="rd-lost">{why}</p>); say("ready"); };

void (async () => {
  if (!/^https?:$/.test(at.protocol)) return lost("That is not a system's address");
  const [own, all] = await Promise.all([system_from(at.href), page.hub && !asked ? system_from(new URL("api/system", page.hub).href, SOON) : null]);
  // Only where this site is the network's home, and its index has read these cards
  const hub = own && front(own.system);
  const whole = all && own && hub && hub === (all.system.home ?? front(all.system)) && own.system.cards.every((c) => c.outside || all.system.cards.some((o) => o.id === c.id));
  const got = whole ? all : own;
  if (!got) return lost(`No system cards were found at ${at.href}`);
  document.title = got.system.title;
  const held: Held | undefined = on ? { ...(own?.system.explorer && { open: new URL(own.system.explorer, own.home).href }) } : undefined;
  root.render(<Reader {...got} elk={elk} {...(held && { held })} />);
})();

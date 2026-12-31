/** The walk a system's cards make by themselves (`deck_of`), read as slides. */
import { gather, readPage, type Deck } from "mndmap";
import { deck_of, type System } from "@mnd/cards";

const HOME = "https://system.invalid/";

export async function deck_from(system: System): Promise<Deck> {
  const page = deck_of(system);
  // Its cards are here already, so nothing is fetched; and it plays over the reader, so no slide opens another
  return readPage(page, await gather(page, HOME, undefined, async () => JSON.stringify({ ...system, reader: undefined })));
}

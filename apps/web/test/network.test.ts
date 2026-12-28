import { afterEach, expect, test, vi } from "vitest";
import { network_of } from "../src/ports";

afterEach(() => { vi.unstubAllGlobals(); });

test("a page asking for no network opens the reader's own work", async () => {
  expect(await network_of("?theme=dark")).toBeNull();
});

test("a network's model is asked of its index, and nothing is kept", async () => {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (at: URL) => { asked.push(String(at)); return new Response("{}"); });
  const got = await network_of(`?network=${encodeURIComponent("https://index.example.org")}`);
  expect(asked).toEqual(["https://index.example.org/api/model"]);
  expect(got!.opening).toBe("{}");
  got!.storage.write([]);
  expect(got!.storage.read()).toBeNull();
});

test("an index that does not answer, or is no address, says so", async () => {
  vi.stubGlobal("fetch", async () => { throw new Error("down"); });
  expect((await network_of("?network=https://index.example.org/"))!.opening).toContain("index.example.org could not be reached");
  expect((await network_of("?network=javascript:alert(1)"))!.opening).toContain("not a network's address");
});

import { describe, expect, test } from "vitest";
import { drawn } from "../src/route";

describe("a run as a path", () => {
  const run = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 40 }];
  test("its corners are square", () => expect(drawn(run)).toBe("M0,0 L60,0 L60,40"));
  test("it hops over a line it crosses", () => expect(drawn(run, [{ x: 30, y: 0 }])).toBe("M0,0 L22,0 A8,8 0 0 1 38,0 L60,0 L60,40"));
});

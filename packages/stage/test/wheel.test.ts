/** How far a wheel zooms: a notch, a trackpad's step and its pinch. */

import { describe, expect, it } from "vitest";
import { turned } from "../src/wheel";

const wheel = (deltaY: number, more = {}) => ({ deltaY, deltaMode: 0, ctrlKey: false, ...more });

describe("a wheel turned", () => {
  it("zooms in as it rolls away and out as it rolls back, alike", () => {
    expect(turned(wheel(-100))).toBeGreaterThan(0);
    expect(turned(wheel(100))).toBe(-turned(wheel(-100)));
  });

  it("takes a pinch's small steps further than a scroll's", () => {
    expect(turned(wheel(-4, { ctrlKey: true }))).toBeGreaterThan(turned(wheel(-4)));
  });

  it("never leaps, however hard it is flung", () => {
    expect(turned(wheel(-5000))).toBeLessThan(1);
    expect(turned(wheel(-3, { deltaMode: 2 }))).toBeLessThan(1);
  });
});

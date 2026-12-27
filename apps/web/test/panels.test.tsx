/** The panels beside the drawing fold to the edge they are docked to. */

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TrayFrame } from "@mnd/theme";

afterEach(cleanup);

const tray = (open: boolean, dock: "foot" | "side", onOpen = vi.fn()) => {
  const { container } = render(
    <TrayFrame open={open} onOpen={onOpen} dock={dock} word="block" name="Shop"
               tabs={["overview"]} tab="overview" onTab={() => {}} />);
  return { container, onOpen };
};

describe("a tray folded", () => {
  it("is a rail at the side, which opens it", () => {
    const { container, onOpen } = tray(false, "side");
    expect(container.querySelector(".tray-bar")).toBeNull();
    fireEvent.click(container.querySelector(".rail")!);
    expect(onOpen).toHaveBeenCalledWith(true);
  });

  it("is its bar at the foot", () => {
    const { container } = tray(false, "foot");
    expect(container.querySelector(".rail")).toBeNull();
    expect(container.querySelector(".tray-bar")).not.toBeNull();
  });

  it("is told once by its chevron", () => {
    const { container, onOpen } = tray(true, "side");
    fireEvent.click(container.querySelector(".tray-chevron")!);
    expect(onOpen.mock.calls).toEqual([[false]]);
  });
});

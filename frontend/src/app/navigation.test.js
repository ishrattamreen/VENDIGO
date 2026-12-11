import { describe, expect, it } from "vitest";
import { NAV_ITEMS, PATHS } from "./navigation";

describe("navigation", () => {
  it("keeps the original menu order, names and icons", () => {
    expect(NAV_ITEMS.map((item) => `${item.icon} ${item.name}`)).toEqual([
      "⌂ Overview",
      "▣ Vendor Dashboard",
      "▤ Inventory",
      "⌕ Marketplace",
      "◎ Live Map",
      "⚑ Request Stop",
      "♧ Digital Ghanti",
    ]);
  });

  it("gives every menu item a unique path", () => {
    const paths = NAV_ITEMS.map((item) => item.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain(PATHS.overview);
  });
});

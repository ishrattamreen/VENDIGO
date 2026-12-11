import { describe, expect, it } from "vitest";
import { MAP_CENTER } from "../config/map";
import { distanceLabel } from "./distance";

describe("distanceLabel", () => {
  it("is empty without coordinates", () => expect(distanceLabel(null, null)).toBe(""));
  it("is 0 km at the map centre", () => expect(distanceLabel(...MAP_CENTER)).toBe("0 km"));
  it("formats like the original UI (one decimal, no trailing .0)", () => {
    expect(distanceLabel(MAP_CENTER[0] + 0.0045, MAP_CENTER[1])).toBe("0.5 km");
    expect(distanceLabel(MAP_CENTER[0] + 0.018, MAP_CENTER[1])).toBe("2 km");
  });
});

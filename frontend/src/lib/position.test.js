import { describe, expect, it } from "vitest";
import { SAMPLE_POSITIONS } from "../config/map";
import { vendorPosition } from "./position";

describe("vendorPosition", () => {
  it("uses stored coordinates", () => expect(vendorPosition({ id: "a", lat: 1, lng: 2 })).toEqual([1, 2]));

  it("falls back to a sample position, the same one every time", () => {
    const vendor = { id: "9f1c-vendor", lat: null, lng: null };
    expect(SAMPLE_POSITIONS).toContainEqual(vendorPosition(vendor));
    expect(vendorPosition(vendor)).toEqual(vendorPosition({ ...vendor }));
  });
});

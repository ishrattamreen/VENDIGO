import { describe, expect, it } from "vitest";
import { normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it.each([
    ["98765 43210", "+919876543210"],
    ["919876543210", "+919876543210"],
    ["+91 (98765) 43210", "+919876543210"],
    ["+14155552671", "+14155552671"],
  ])("accepts %s", (input, expected) => {
    expect(normalizePhone(input)).toEqual({ ok: true, value: expected });
  });

  it.each(["", "12345", "abc", "+0123456789", "5876543210"])("rejects %s", (input) => {
    expect(normalizePhone(input).ok).toBe(false);
  });
});

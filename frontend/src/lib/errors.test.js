import { describe, expect, it } from "vitest";
import { getErrorMessage } from "./errors";

const apiError = (data) => ({ response: { status: 422, data } });

describe("getErrorMessage", () => {
  it("reads a string detail", () => expect(getErrorMessage(apiError({ detail: "Bad OTP" }))).toBe("Bad OTP"));
  it("joins validation messages", () =>
    expect(getErrorMessage(apiError({ detail: [{ msg: "a" }, { msg: "b" }] }))).toBe("a. b"));
  it("names the field in validation errors", () =>
    expect(
      getErrorMessage(
        apiError({ detail: [{ loc: ["body", "display_name"], msg: "String should have at least 2 characters" }] }),
      ),
    ).toBe("Display name: String should have at least 2 characters"));
  it("handles network failures", () => expect(getErrorMessage({ request: {} })).toMatch(/can't reach the server/i));
  it("falls back", () => expect(getErrorMessage(new Error("x"), "Fallback")).toBe("Fallback"));
});

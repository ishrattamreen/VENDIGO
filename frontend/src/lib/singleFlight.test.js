import { describe, expect, it } from "vitest";
import { singleFlight } from "./singleFlight";

describe("singleFlight", () => {
  it("shares one call between concurrent callers", async () => {
    let calls = 0;
    const run = singleFlight(async () => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 5));
      return "done";
    });

    const results = await Promise.all([run(), run(), run()]);

    expect(calls).toBe(1);
    expect(results).toEqual(["done", "done", "done"]);
  });

  it("starts a fresh call once the previous one has finished", async () => {
    let calls = 0;
    const run = singleFlight(async () => (calls += 1));
    await run();
    await run();
    expect(calls).toBe(2);
  });

  it("clears itself after a failure so the next call can retry", async () => {
    let calls = 0;
    const run = singleFlight(async () => {
      calls += 1;
      if (calls === 1) throw new Error("boom");
      return "ok";
    });

    let failed = false;
    try {
      await run();
    } catch {
      failed = true;
    }

    expect(failed).toBe(true);
    expect(await run()).toBe("ok");
  });
});

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import original from "./original-copy.json";

/**
 * The UI wording and styling come from the original prototype and must not drift.
 * This fails if any original text or CSS class stops appearing in the source.
 * (If a change is intentional, remove the entry from original-copy.json.)
 */
function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "test" ? [] : sourceFiles(path);
    return /\.jsx?$/.test(entry.name) && !entry.name.includes(".test.") ? [path] : [];
  });
}

const source = sourceFiles(join(process.cwd(), "src"))
  .map((file) => readFileSync(file, "utf8"))
  .join("\n")
  .replace(/\s+/g, " ");

describe("original UI is preserved", () => {
  it("keeps every original CSS class name", () => {
    const missing = original.classNames.filter((name) => !source.includes(name));
    expect(missing).toEqual([]);
  });

  it("keeps every original piece of text", () => {
    const missing = original.texts.filter((text) => !source.includes(text.replace(/\s+/g, " ")));
    expect(missing).toEqual([]);
  });
});

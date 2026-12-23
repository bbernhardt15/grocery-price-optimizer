import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

describe("out-of-scope cleanup CLI", () => {
  it("defaults to dry-run and documents --apply", () => {
    const source = readFileSync(new URL("../../scripts/cleanup-out-of-scope.ts", import.meta.url), "utf8");
    assert.match(source, /Dry-run is the default/);
    assert.match(source, /--apply/);
    assert.match(source, /deactivateOutOfScopeCatalog\(apply\)/);
    assert.match(source, /closeDatabase\(\)/);
    assert.equal(source.includes("process.argv") && source.includes("--apply"), true);
    const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
      scripts: Record<string, string>;
    };
    assert.equal(pkg.scripts["scope:cleanup"], "tsx scripts/cleanup-out-of-scope.ts");
    assert.equal(pkg.scripts.worker, "node dist/worker.js");
  });
});

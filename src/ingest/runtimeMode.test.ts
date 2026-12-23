import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shouldRunIngestInWeb } from "./runtimeMode";

describe("ingest runtime mode", () => {
  it("keeps crawl-in-web as the default so an existing deploy does not change", () => {
    assert.equal(shouldRunIngestInWeb({}), true);
    assert.equal(shouldRunIngestInWeb({ CATALOG_INGEST_ENABLED: "true" }), true);
  });

  it("lets the web process skip the scheduler with one env change", () => {
    assert.equal(shouldRunIngestInWeb({ RUN_INGEST_IN_WEB: "false" }), false);
    assert.equal(shouldRunIngestInWeb({ RUN_INGEST_IN_WEB: "0" }), false);
    assert.equal(shouldRunIngestInWeb({ INGEST_MODE: "worker" }), false);
    assert.equal(shouldRunIngestInWeb({ INGEST_MODE: "web-only" }), false);
    assert.equal(shouldRunIngestInWeb({ INGEST_MODE: "combined" }), true);
    assert.equal(shouldRunIngestInWeb({ RUN_INGEST_IN_WEB: "true", INGEST_MODE: "worker" }), true);
  });
});

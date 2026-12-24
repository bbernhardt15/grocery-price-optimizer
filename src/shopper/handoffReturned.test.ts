import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  createHandoffReturnedGuard,
  emitHandoffReturnedForSources,
  noteHandoffReturned,
  readHandoffReturned,
  startHandoffReturned,
  writeHandoffReturned,
} from "../../public/shopper/handoffReturned.js";

const app = readFileSync(new URL("../../public/app.js", import.meta.url), "utf8");

function memory() {
  const values = new Map<string, string>();
  return {
    getItem(key: string) {
      return values.has(key) ? values.get(key)! : null;
    },
    setItem(key: string, value: string) {
      values.set(key, value);
    },
  };
}

describe("handoff_returned dedupe", () => {
  it("emits once when one return fires overlapping lifecycle events", () => {
    const first = emitHandoffReturnedForSources(
      ["visibility", "pageshow", "focus", "applySharedHandoff", "applyKrogerReturn", "button"],
      { token: "handoff-1" }
    );
    assert.equal(first.count, 1);
    assert.deepEqual(first.emitted, ["visibility"]);
    assert.equal(first.state.emitted, true);
    assert.equal(first.state.token, "handoff-1");
  });

  it("emits again once after a new handoff starts", () => {
    let state = startHandoffReturned(createHandoffReturnedGuard(), "handoff-1");
    const seen: string[] = [];
    for (const source of ["visibility", "pageshow", "focus"]) {
      const next = noteHandoffReturned(state);
      state = next.state;
      if (next.emit) seen.push(source);
    }
    assert.deepEqual(seen, ["visibility"]);

    state = startHandoffReturned(state, "handoff-2");
    assert.equal(state.emitted, false);
    assert.equal(state.token, "handoff-2");
    const second: string[] = [];
    for (const source of ["applyKrogerReturn", "visibility", "pageshow"]) {
      const next = noteHandoffReturned(state);
      state = next.state;
      if (next.emit) second.push(source);
    }
    assert.deepEqual(second, ["applyKrogerReturn"]);
  });

  it("keeps the token across a same-tab reload and resets on the next leave", () => {
    const storage = memory();
    let state = startHandoffReturned(createHandoffReturnedGuard(), 1_700);
    writeHandoffReturned(storage, state);
    const first = noteHandoffReturned(readHandoffReturned(storage));
    assert.equal(first.emit, true);
    writeHandoffReturned(storage, first.state);
    const reload = noteHandoffReturned(readHandoffReturned(storage));
    assert.equal(reload.emit, false);
    state = startHandoffReturned(reload.state, 1_800);
    writeHandoffReturned(storage, state);
    assert.equal(noteHandoffReturned(readHandoffReturned(storage)).emit, true);
  });

  it("routes every app.js return path through the shared guard", () => {
    assert.match(app, /from "\.\/shopper\/handoffReturned\.js"/);
    assert.equal((app.match(/betaEvent\("handoff_returned"\)/g) || []).length, 1);
    assert.match(app, /function emitHandoffReturned/);
    assert.match(app, /function beginHandoffReturned/);
    const applyShared = app.slice(app.indexOf("function applySharedHandoff"), app.indexOf("function captureHandoffTrip"));
    const prompt = app.slice(app.indexOf("function maybeShowReturnPrompt"), app.indexOf("function chooseBootStep"));
    const kroger = app.slice(app.indexOf("function applyKrogerReturn"), app.indexOf("function finishKrogerReturn"));
    assert.match(applyShared, /emitHandoffReturned\(\)/);
    assert.doesNotMatch(applyShared, /betaEvent\("handoff_returned"\)/);
    assert.match(prompt, /emitHandoffReturned\(\)/);
    assert.doesNotMatch(prompt, /betaEvent\("handoff_returned"\)/);
    assert.match(kroger, /emitHandoffReturned\(\)/);
    assert.doesNotMatch(kroger, /betaEvent\("handoff_returned"\)/);
    assert.match(app, /beginHandoffReturned\(record\.at\)/);
    assert.match(app, /beginHandoffReturned\(at\)/);
  });
});

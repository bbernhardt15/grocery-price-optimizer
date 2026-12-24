import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const dark = readFileSync(new URL("../../public/brand/gitter-logo-dark.svg", import.meta.url), "utf8");
const light = readFileSync(new URL("../../public/brand/gitter-logo.svg", import.meta.url), "utf8");

describe("dark-mode logo contrast", () => {
  it("uses cobalt wordmark fill inside the white basket and keeps the light-blue cart chrome", () => {
    assert.match(dark, /fill="#1d4ed8" stroke="none"/);
    assert.equal(dark.includes('fill="#60a5fa" stroke="none"'), false);
    assert.equal((dark.match(/#60a5fa/g) || []).length, 6);
    assert.match(dark, /fill="#FFFFFF"/);
    assert.match(light, /fill="#1d4ed8" stroke="none"/);
    assert.equal(dark.includes("#E8121E"), false);
    assert.equal(dark.includes("beige"), false);
  });
});

import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app";
import {
  resetWrongProductRateLimits,
  WRONG_PRODUCT_RATE_LIMIT,
  WrongProductFlag,
} from "../catalog/wrongProduct";

describe("shopper wrong-product flags", { concurrency: false }, () => {
  let memory: MongoMemoryServer;
  let server: http.Server;
  let origin: string;
  const previousAdmin = process.env.ADMIN_TOKEN;
  const previousGg = process.env.GG_ADMIN_TOKEN;

  before(async () => {
    memory = await MongoMemoryServer.create();
    await mongoose.connect(memory.getUri());
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", () => resolve());
    });
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    if (previousAdmin === undefined) delete process.env.ADMIN_TOKEN;
    else process.env.ADMIN_TOKEN = previousAdmin;
    if (previousGg === undefined) delete process.env.GG_ADMIN_TOKEN;
    else process.env.GG_ADMIN_TOKEN = previousGg;
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await mongoose.disconnect();
    await memory.stop();
  });

  beforeEach(async () => {
    resetWrongProductRateLimits();
    process.env.ADMIN_TOKEN = "secret-token";
    delete process.env.GG_ADMIN_TOKEN;
    await WrongProductFlag.deleteMany({});
  });

  async function post(body: unknown): Promise<{ status: number; json: Record<string, unknown> }> {
    const response = await fetch(`${origin}/api/catalog/wrong-product`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, json: (await response.json()) as Record<string, unknown> };
  }

  it("stores a valid flag and surfaces it on the admin match queue", async () => {
    const submitted = await post({
      query: "honey",
      productName: "Honey Nut Cheerios",
      upc: "016000275270",
      productId: "upc:016000275270",
      store: "Kroger",
      note: "This is cereal, not honey. Call 513-555-0199 or me@example.com",
      zip: "45202",
      deviceId: "should-not-store",
      email: "hidden@example.com",
    });
    assert.equal(submitted.status, 201);
    assert.equal(submitted.json.ok, true);
    assert.equal(submitted.json.zipRegion, "452");
    assert.equal("zip" in submitted.json, false);

    const saved = await WrongProductFlag.findOne({ query: "honey" }).lean();
    assert.ok(saved);
    assert.equal(saved?.productName, "Honey Nut Cheerios");
    assert.equal(saved?.upc, "016000275270");
    assert.equal(saved?.store, "Kroger");
    assert.equal(saved?.zipRegion, "452");
    assert.equal(String(saved?.note || "").includes("513-555-0199"), false);
    assert.equal(String(saved?.note || "").includes("me@example.com"), false);
    assert.equal("deviceId" in (saved || {}), false);
    assert.equal(JSON.stringify(saved).includes("45202"), false);

    const denied = await fetch(`${origin}/api/admin/catalog/match-queue`);
    assert.equal(denied.status, 401);
    const queue = await fetch(`${origin}/api/admin/catalog/match-queue`, {
      headers: { authorization: "Bearer secret-token" },
    });
    assert.equal(queue.status, 200);
    const body = (await queue.json()) as {
      dryRun: boolean;
      shopperFlags: Array<{ query: string; productName: string; zipRegion: string; note: string }>;
    };
    assert.equal(body.dryRun, true);
    assert.equal(body.shopperFlags.length, 1);
    assert.equal(body.shopperFlags[0]?.query, "honey");
    assert.equal(body.shopperFlags[0]?.productName, "Honey Nut Cheerios");
    assert.equal(body.shopperFlags[0]?.zipRegion, "452");
    assert.equal(JSON.stringify(body.shopperFlags).includes("45202"), false);
  });

  it("rejects missing query, missing product identity, a long note, and a bad ZIP", async () => {
    const noQuery = await post({ productName: "Whole Milk", zip: "45202" });
    assert.equal(noQuery.status, 400);
    const noProduct = await post({ query: "milk" });
    assert.equal(noProduct.status, 400);
    const longNote = await post({
      query: "milk",
      productName: "Whole Milk",
      note: "x".repeat(141),
    });
    assert.equal(longNote.status, 400);
    const badZip = await post({ query: "milk", productName: "Whole Milk", zip: "4520" });
    assert.equal(badZip.status, 400);
    assert.equal(await WrongProductFlag.countDocuments(), 0);
  });

  it("rate-limits a burst of flags and leaves admin auth at 401", async () => {
    for (let index = 0; index < WRONG_PRODUCT_RATE_LIMIT; index += 1) {
      const ok = await post({ query: "eggs", productName: "Large Eggs", store: "Walmart" });
      assert.equal(ok.status, 201);
    }
    const limited = await post({ query: "eggs", productName: "Large Eggs", store: "Walmart" });
    assert.equal(limited.status, 429);
    const denied = await fetch(`${origin}/api/admin/catalog/match-queue`);
    assert.equal(denied.status, 401);
    const wrongToken = await fetch(`${origin}/api/admin/catalog/match-queue`, {
      headers: { authorization: "Bearer nope" },
    });
    assert.equal(wrongToken.status, 401);
  });
});

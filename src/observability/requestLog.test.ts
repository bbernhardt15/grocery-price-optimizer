import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import express from "express";
import { requestTimingLog, routeTemplate } from "./requestLog";

describe("request timing logs", () => {
  it("uses the route template and never the query string", () => {
    const req = {
      baseUrl: "/api",
      path: "/catalog/browse",
      route: { path: "/catalog/browse" },
      query: { zip: "45103", token: "secret" },
    };
    assert.equal(routeTemplate(req as never), "/api/catalog/browse");
    assert.equal(JSON.stringify(routeTemplate(req as never)).includes("45103"), false);
    assert.equal(JSON.stringify(routeTemplate(req as never)).includes("secret"), false);
  });

  it("logs method, route, status, and duration without query PII", async () => {
    const app = express();
    const lines: string[] = [];
    const original = console.log;
    console.log = (message?: unknown) => {
      lines.push(String(message ?? ""));
    };
    app.use(requestTimingLog);
    app.get("/api/catalog/browse", (_req, res) => {
      res.json({ ok: true });
    });
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const response = await fetch(`${origin}/api/catalog/browse?zip=45103&token=secret-token`);
      assert.equal(response.status, 200);
      await new Promise((resolve) => setTimeout(resolve, 20));
      const logged = lines.find((line) => line.includes("\"type\":\"request\""));
      assert.ok(logged, "expected a request log line");
      const body = JSON.parse(logged) as { method: string; route: string; status: number; durationMs: number };
      assert.equal(body.method, "GET");
      assert.equal(body.route, "/api/catalog/browse");
      assert.equal(body.status, 200);
      assert.equal(typeof body.durationMs, "number");
      assert.equal(logged.includes("45103"), false);
      assert.equal(logged.includes("secret-token"), false);
    } finally {
      console.log = original;
      await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
  });
});

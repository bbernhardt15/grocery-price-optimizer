import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import { describe, it } from "node:test";
import { attachHttpClientErrorHandler, isNoisyHttpClientError } from "./sentry";

describe("Sentry HTTP client-error filter", () => {
  it("drops Parse Error, HPE codes, and aborted POST / sockets", () => {
    const parse = new Error("Parse Error");
    parse.stack = "Error: Parse Error\n    at Socket.socketOnEnd (node:_http_server:802:22)";
    assert.equal(isNoisyHttpClientError(parse, { transaction: "POST /" } as never), true);

    const hpe = Object.assign(new Error("Parse Error: Header overflow"), { code: "HPE_HEADER_OVERFLOW" });
    assert.equal(isNoisyHttpClientError(hpe), true);

    const reset = Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" });
    reset.stack = "Error: read ECONNRESET\n    at Socket.socketOnEnd (node:_http_server:802:22)";
    assert.equal(isNoisyHttpClientError(reset), true);

    assert.equal(isNoisyHttpClientError(new Error("request aborted")), true);

    const pipe = Object.assign(new Error("write EPIPE"), { code: "EPIPE" });
    pipe.stack = "Error: write EPIPE\n    at Socket.write (node:net:1:1)";
    assert.equal(isNoisyHttpClientError(pipe, { transaction: "GET /api/catalog/browse" } as never), true);
  });

  it("keeps real server exceptions and outbound store API resets", () => {
    assert.equal(isNoisyHttpClientError(new Error("Catalog browse failed: boom")), false);
    const kroger = Object.assign(new Error("connect ECONNRESET"), { code: "ECONNRESET" });
    kroger.stack = "Error: connect ECONNRESET\n    at TCPConnectWrap.afterConnect (node:net:1555:16)";
    assert.equal(isNoisyHttpClientError(kroger), false);
  });

  it("answers a malformed HTTP request with 400", async () => {
    const server = http.createServer((_req, res) => {
      res.end("ok");
    });
    attachHttpClientErrorHandler(server);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    const { port } = server.address() as AddressInfo;
    const status = await new Promise<number>((resolve, reject) => {
      const socket = net.connect(port, "127.0.0.1", () => {
        socket.write("NOT HTTP AT ALL\r\n\r\n");
        socket.end();
      });
      let body = "";
      socket.on("data", (chunk: Buffer) => {
        body += chunk.toString("utf8");
      });
      socket.on("end", () => {
        const match = body.match(/^HTTP\/1\.\d\s+(\d+)/);
        resolve(match ? Number(match[1]) : 0);
      });
      socket.on("error", reject);
    });
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    assert.equal(status, 400);
  });
});

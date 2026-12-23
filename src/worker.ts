import "dotenv/config";
import "./observability/instrument";
import { connectDatabase } from "./db";
import { ingestConfig } from "./ingest/config";
import { runIngestTick } from "./ingest/runner";
import { captureServerException, flushSentry } from "./observability/sentry";
import { scrubString } from "./observability/scrub";

/**
 * Dedicated catalog ingest worker. Does not serve HTTP.
 * The in-process web scheduler unrefs its timer, so this entrypoint keeps
 * its own loop and stays up until Railway sends SIGTERM.
 *
 * Railway: start command `npm run worker`, CATALOG_INGEST_ENABLED=true,
 * and RUN_INGEST_IN_WEB=false on the web service.
 */
async function start(): Promise<void> {
  await connectDatabase();
  const config = ingestConfig();
  if (!config.enabled) {
    console.error("Set CATALOG_INGEST_ENABLED=true to run the worker.");
    process.exit(1);
  }

  console.log(
    JSON.stringify({
      type: "worker",
      msg: "Catalog ingest worker started",
      intervalSeconds: config.intervalSeconds,
    })
  );

  let stopped = false;
  const stop = (signal: string) => {
    if (stopped) return;
    stopped = true;
    console.log(JSON.stringify({ type: "worker", msg: "Stopping ingest worker", signal }));
  };
  process.on("SIGTERM", () => stop("SIGTERM"));
  process.on("SIGINT", () => stop("SIGINT"));

  while (!stopped) {
    try {
      const tick = await runIngestTick();
      if (tick.slices.length > 0) {
        console.log(JSON.stringify({ type: "ingest", at: new Date().toISOString(), locked: tick.locked, slices: tick.slices }));
      }
    } catch (error) {
      captureServerException(error);
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`Catalog ingest tick failed: ${scrubString(message)}`);
    }
    await new Promise((resolve) => setTimeout(resolve, config.intervalSeconds * 1000));
  }

  await flushSentry();
}

process.on("unhandledRejection", (reason) => {
  captureServerException(reason);
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error(`Unhandled rejection: ${scrubString(message)}`);
});
process.on("uncaughtException", (error) => {
  captureServerException(error);
  console.error(`Uncaught exception: ${scrubString(error.message)}`);
  void flushSentry().finally(() => {
    process.exit(1);
  });
});

void start().catch((error: unknown) => {
  captureServerException(error);
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to start worker: ${scrubString(message)}`);
  void flushSentry().finally(() => {
    process.exit(1);
  });
});

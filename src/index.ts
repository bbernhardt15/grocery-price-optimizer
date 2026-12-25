import "dotenv/config";
import "./observability/instrument";
import app from "./app";
import { connectDatabase } from "./db";
import { ensureCatalogIndexes } from "./ingest/readStore";
import { shouldRunIngestInWeb } from "./ingest/runtimeMode";
import { startIngestScheduler } from "./ingest/scheduler";
import { scrubString } from "./observability/scrub";
import { attachHttpClientErrorHandler, captureServerException, flushSentry } from "./observability/sentry";

const PORT = Number(process.env.PORT) || 3000;

async function start(): Promise<void> {
  await connectDatabase();
  await ensureCatalogIndexes();
  if (shouldRunIngestInWeb()) {
    startIngestScheduler();
  } else {
    console.log(JSON.stringify({ type: "ingest", msg: "Web process is not running the catalog crawl" }));
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Grocery Gitter API listening on http://0.0.0.0:${PORT}`);
  });
  attachHttpClientErrorHandler(server);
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
  console.error(`Failed to start: ${scrubString(message)}`);
  void flushSentry().finally(() => {
    process.exit(1);
  });
});

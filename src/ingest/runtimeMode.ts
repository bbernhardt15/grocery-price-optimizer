/**
 * Where the catalog crawl runs.
 *
 * Default is the current single-process deploy: the web server starts the
 * ingest scheduler when CATALOG_INGEST_ENABLED is on. Set
 * RUN_INGEST_IN_WEB=false or INGEST_MODE=worker on the web service when a
 * dedicated `npm run worker` process owns the crawl.
 */

function raw(name: string, env: NodeJS.ProcessEnv = process.env): string {
  return env[name]?.trim().toLowerCase() ?? "";
}

function flagOff(value: string): boolean {
  return value === "0" || value === "false" || value === "off" || value === "no";
}

function flagOn(value: string): boolean {
  return value === "1" || value === "true" || value === "on" || value === "yes";
}

/** True when this process is the standalone ingest worker entrypoint. */
export function isWorkerEntrypoint(env: NodeJS.ProcessEnv = process.env): boolean {
  return flagOn(raw("GG_INGEST_WORKER", env)) || raw("INGEST_MODE", env) === "worker-process";
}

/**
 * Whether the Express web process should start `startIngestScheduler()`.
 * Unset flags keep today's behavior so an existing Railway web deploy does
 * not stop crawling.
 */
export function shouldRunIngestInWeb(env: NodeJS.ProcessEnv = process.env): boolean {
  const runInWeb = raw("RUN_INGEST_IN_WEB", env);
  if (runInWeb && flagOff(runInWeb)) {
    return false;
  }
  if (runInWeb && flagOn(runInWeb)) {
    return true;
  }
  const mode = raw("INGEST_MODE", env);
  if (mode === "worker" || mode === "off" || mode === "web-only") {
    return false;
  }
  return true;
}

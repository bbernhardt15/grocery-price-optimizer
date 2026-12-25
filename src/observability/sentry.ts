import type { Server } from "node:http";
import * as Sentry from "@sentry/node";
import type { ErrorEvent, EventHint } from "@sentry/node";
import { readSentryDsn } from "./config";
import { sentryPrivacyOptions } from "./privacyOptions";
import { resolveRelease } from "./release";
import { scrubBreadcrumb, scrubSentryEvent } from "./scrub";

const CLIENT_SOCKET_CODES = new Set(["ECONNRESET", "ECONNABORTED", "EPIPE", "ERR_STREAM_PREMATURE_CLOSE"]);

function errorCode(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : "";
}

function errorMessage(error: unknown, event?: ErrorEvent): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  const value = event?.exception?.values?.[0]?.value;
  return typeof value === "string" ? value : "";
}

function errorStack(error: unknown, event?: ErrorEvent): string {
  if (error instanceof Error && error.stack) return error.stack;
  const frames = event?.exception?.values?.[0]?.stacktrace?.frames ?? [];
  return frames.map((frame) => `${frame.filename ?? ""} ${frame.function ?? ""}`).join("\n");
}

/** Malformed or aborted client sockets are not server bugs. */
export function isNoisyHttpClientError(error: unknown, event?: ErrorEvent): boolean {
  const message = errorMessage(error, event);
  const code = errorCode(error);
  const stack = errorStack(error, event);
  if (/parse error/i.test(message) || /\bHPE_[A-Z0-9_]+\b/.test(message) || /\bHPE_[A-Z0-9_]+\b/.test(code)) {
    return true;
  }
  if (/request aborted/i.test(message)) return true;
  if (/\bwrite EPIPE\b/i.test(message) || code === "EPIPE") return true;
  if (!CLIENT_SOCKET_CODES.has(code) && !/\b(?:ECONNRESET|ECONNABORTED|EPIPE|request aborted)\b/i.test(message)) {
    return false;
  }
  return /socketOnEnd|_http_server|clientError|HTTPParser|_http_outgoing|Socket\.write/i.test(stack) || event?.transaction === "POST /" || /^GET \//.test(String(event?.transaction ?? ""));
}

export function isBenignClientDisconnect(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const code = error && typeof error === "object" && "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  return CLIENT_SOCKET_CODES.has(code) || /\b(?:EPIPE|ECONNRESET|ECONNABORTED|request aborted)\b/i.test(message);
}

export function clientGone(req: { aborted?: boolean }, res: { writableEnded?: boolean; destroyed?: boolean }): boolean {
  return Boolean(req.aborted || res.writableEnded || res.destroyed);
}

let active = false;

/** True only after init ran with a DSN. Unset DSN never starts the SDK. */
export function sentryIsActive(): boolean {
  return active;
}

/**
 * Start the Node SDK. No-op when SENTRY_DSN is unset or init already ran.
 * Call this before Express is loaded so request isolation can hook the module.
 */
export function initSentry(): void {
  const dsn = readSentryDsn();
  if (!dsn || active) return;
  const release = resolveRelease();
  const environment = process.env.SENTRY_ENVIRONMENT?.trim() || process.env.NODE_ENV || "development";
  Sentry.init({
    dsn,
    release,
    environment,
    ...sentryPrivacyOptions(),
    beforeSend(event: ErrorEvent, hint: EventHint) {
      if (isNoisyHttpClientError(hint.originalException, event)) return null;
      return scrubSentryEvent(event);
    },
    beforeBreadcrumb(breadcrumb) {
      return scrubBreadcrumb(breadcrumb);
    },
  });
  active = true;
}

export function captureServerException(error: unknown): void {
  if (!active) return;
  Sentry.captureException(error);
}

export async function flushSentry(timeoutMs = 2000): Promise<void> {
  if (!active) return;
  try {
    await Sentry.flush(timeoutMs);
  } catch {
    // A reporting failure must not block process shutdown.
  }
}

export function setupSentryExpress(app: { use: (middleware: unknown) => unknown }): void {
  if (!active) return;
  // Error middleware only. A request middleware registered after the 404
  // handler would never run. Express was loaded after init on the server
  // entrypoint, so the SDK's own Express instrumentation still sees requests.
  app.use(Sentry.expressErrorHandler());
}

/** Answer truncated or malformed client sockets with 400 and keep them out of Sentry. */
export function attachHttpClientErrorHandler(server: Server): void {
  server.on("clientError", (error, socket) => {
    if (!isNoisyHttpClientError(error)) {
      captureServerException(error);
    }
    if (socket.writable) {
      socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
      return;
    }
    socket.destroy();
  });
}

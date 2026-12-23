import type { Request, Response, NextFunction } from "express";

const SLOW_MS = 1000;

/** Route template only. Query strings can carry ZIPs, tokens, and invite codes. */
export function routeTemplate(req: Request): string {
  const routePath = typeof req.route?.path === "string" ? req.route.path : "";
  const base = req.baseUrl || "";
  if (routePath) {
    const joined = `${base}${routePath === "/" ? "" : routePath}` || routePath;
    return joined || req.path;
  }
  return req.path || "/";
}

export function requestTimingLog(req: Request, res: Response, next: NextFunction): void {
  const started = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - started;
    const route = routeTemplate(req);
    const line = {
      type: "request",
      method: req.method,
      route,
      status: res.statusCode,
      durationMs,
    };
    if (durationMs >= SLOW_MS) {
      console.warn(JSON.stringify({ ...line, slow: true }));
      return;
    }
    if (route.startsWith("/api") || route === "/api") {
      console.log(JSON.stringify(line));
    }
  });
  next();
}

import { Router, type Request, type Response } from "express";
import {
  allowWrongProductRate,
  parseWrongProductReport,
  storeWrongProductReport,
} from "../catalog/wrongProduct";

const router = Router();

function clientKey(req: Request): string {
  return `ip:${(req.ip || req.socket.remoteAddress || "local").slice(0, 80)}`;
}

router.post("/catalog/wrong-product", async (req: Request, res: Response) => {
  if (!allowWrongProductRate(clientKey(req))) {
    res.setHeader("Retry-After", "60");
    res.status(429).json({ error: "Too many wrong-product flags. Try again in a little while." });
    return;
  }
  const parsed = parseWrongProductReport(req.body as Record<string, unknown> | undefined);
  if (!parsed.ok) {
    res.status(parsed.status).json({ error: parsed.error });
    return;
  }
  try {
    const saved = await storeWrongProductReport(parsed.report);
    res.status(201).json({
      ok: true,
      query: saved.query,
      zipRegion: saved.zipRegion,
    });
  } catch {
    res.status(500).json({ error: "Could not save that flag." });
  }
});

export default router;

/**
 * Measure (and optionally deactivate) catalog rows outside grocery-store scope.
 *
 * Dry-run is the default. Nothing is written unless --apply is passed.
 * Production writes still need Brandon's approval after reviewing the dry-run.
 *
 *   npx tsx scripts/cleanup-out-of-scope.ts
 *   npx tsx scripts/cleanup-out-of-scope.ts --apply
 */
import "dotenv/config";
import { connectDatabase } from "../src/db";
import { deactivateOutOfScopeCatalog } from "../src/ingest/maintenance";
import mongoose from "mongoose";

function wantsApply(argv: string[]): boolean {
  return argv.includes("--apply");
}

async function main(): Promise<void> {
  const apply = wantsApply(process.argv.slice(2));
  if (apply) {
    console.error("Apply requested. This sets outOfScope on matching masters and offers. Nothing is hard-deleted.");
  } else {
    console.error("Dry run. Pass --apply only after reviewing the counts and getting approval.");
  }
  await connectDatabase();
  const result = await deactivateOutOfScopeCatalog(apply);
  console.log(JSON.stringify(result, null, 2));
  await mongoose.disconnect();
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});

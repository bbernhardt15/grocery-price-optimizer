/**
 * Unset, or any value other than 0 / false / off, pauses Kroger match lookup.
 * Offer refresh stays on: it sends the Kroger product id already stored on
 * the master. Discovery by search term keeps running.
 */
export function krogerMatchLookupPaused(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env.KROGER_MATCH_LOOKUP_PAUSED?.trim().toLowerCase();
  if (raw === "0" || raw === "false" || raw === "off") return false;
  return true;
}

/**
 * Name search after a product-id miss. Off unless KROGER_NAME_MATCH is
 * 1, true, or on. Produce, meat, and bakery still have to pass the strict bind.
 */
export function krogerNameMatchEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env.KROGER_NAME_MATCH?.trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "on";
}

/**
 * Kroger refresh sends the stored 13-digit product id. Match lookup stays
 * paused until KROGER_MATCH_LOOKUP_PAUSED is 0, false, or off. Name matching
 * stays off until KROGER_NAME_MATCH is 1, true, or on.
 */
export const KROGER_REFRESH_EMPTY_NOTE =
  "Kroger refresh sends the stored 13-digit product id, including a padded produce PLU. Match lookup stays paused until KROGER_MATCH_LOOKUP_PAUSED is 0, false, or off. Name matching stays off until KROGER_NAME_MATCH is 1, true, or on. Discovery by search term is unchanged.";

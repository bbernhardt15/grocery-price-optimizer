/**
 * One store handoff should count as returned once.
 * visibility, pageshow, focus, a shared-tab write, and the Kroger callback
 * can all land in the same return. A new handoff clears the flag.
 */

export const HANDOFF_RETURNED_KEY = "gg-handoff-returned";

export function createHandoffReturnedGuard() {
  return { token: "", emitted: false };
}

/**
 * A new leave for a store starts a fresh return count.
 * @param {ReturnType<typeof createHandoffReturnedGuard>} [_state]
 * @param {string | number} [token]
 */
export function startHandoffReturned(_state, token) {
  return {
    token: String(token || Date.now()),
    emitted: false,
  };
}

/**
 * @param {ReturnType<typeof createHandoffReturnedGuard>} state
 * @returns {{ state: ReturnType<typeof createHandoffReturnedGuard>, emit: boolean }}
 */
export function noteHandoffReturned(state) {
  const current = state && typeof state === "object" ? state : createHandoffReturnedGuard();
  if (current.emitted) {
    return { state: current, emit: false };
  }
  return {
    state: { token: String(current.token || ""), emitted: true },
    emit: true,
  };
}

/**
 * Persist the token so a reload of the same return does not count twice.
 * @param {{ getItem?: (key: string) => string | null, setItem?: (key: string, value: string) => void } | null | undefined} storage
 * @param {ReturnType<typeof createHandoffReturnedGuard>} state
 */
export function writeHandoffReturned(storage, state) {
  if (!storage?.setItem || !state) return false;
  try {
    storage.setItem(HANDOFF_RETURNED_KEY, JSON.stringify({ token: String(state.token || ""), emitted: Boolean(state.emitted) }));
    return true;
  } catch {
    return false;
  }
}

/** @param {{ getItem?: (key: string) => string | null } | null | undefined} storage */
export function readHandoffReturned(storage) {
  if (!storage?.getItem) return createHandoffReturnedGuard();
  try {
    const parsed = JSON.parse(storage.getItem(HANDOFF_RETURNED_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return createHandoffReturnedGuard();
    return {
      token: String(parsed.token || ""),
      emitted: parsed.emitted === true,
    };
  } catch {
    return createHandoffReturnedGuard();
  }
}

/**
 * Drive the three app.js call sites through overlapping lifecycle events.
 * @param {string[]} sources
 * @param {{ token?: string }} [handoff]
 */
export function emitHandoffReturnedForSources(sources, handoff = {}) {
  let state = startHandoffReturned(createHandoffReturnedGuard(), handoff.token || "handoff-1");
  const emitted = [];
  for (const source of sources || []) {
    const next = noteHandoffReturned(state);
    state = next.state;
    if (next.emit) emitted.push(source);
  }
  return { state, emitted, count: emitted.length };
}

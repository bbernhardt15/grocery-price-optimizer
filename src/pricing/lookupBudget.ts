import { StorePricingError } from "./types";

/**
 * Live Kroger and Walmart calls share one budget per plan.
 * A timeout or a 429 is retried once, then the line is unchecked
 * instead of being called missing.
 */
export const LOOKUP_DEADLINE_MS = 9_000;
/** One Walmart or Kroger search. Matches the Affiliate fetch timeout. */
export const LOOKUP_ITEM_TIMEOUT_MS = 6_000;
export const LOOKUP_MAX_CALLS = 64;
export const LOOKUP_MAX_PER_STORE = 40;
export const LOOKUP_MAX_ATTEMPTS = 2;

export type LookupKind = "timeout" | "error" | "rate_limit";

export type LookupBudget = {
  startedAt: number;
  deadlineAt: number;
  maxCalls: number;
  maxPerStore: number;
  liveCalls: number;
  perStore: Map<string, number>;
};

export type PricedLookup<T> =
  | { status: "ok"; products: T[] }
  | { status: "miss" }
  | { status: "budget"; kind: "timeout" }
  | { status: "failed"; kind: LookupKind; message: string; error: unknown };

export function createLookupBudget(
  now = Date.now(),
  options: { deadlineMs?: number; maxCalls?: number; maxPerStore?: number } = {}
): LookupBudget {
  const deadlineMs = options.deadlineMs ?? LOOKUP_DEADLINE_MS;
  return {
    startedAt: now,
    deadlineAt: now + deadlineMs,
    maxCalls: options.maxCalls ?? LOOKUP_MAX_CALLS,
    maxPerStore: options.maxPerStore ?? LOOKUP_MAX_PER_STORE,
    liveCalls: 0,
    perStore: new Map(),
  };
}

export function storeBudgetKey(storeName: string): string {
  return String(storeName || "").trim().toLowerCase();
}

/** Same item, different punctuation or quantity text, one cache slot. */
export function stableLineKey(name: string): string {
  return String(name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function budgetOpen(budget: LookupBudget, storeName: string, now = Date.now()): boolean {
  if (now >= budget.deadlineAt) return false;
  if (budget.liveCalls >= budget.maxCalls) return false;
  const used = budget.perStore.get(storeBudgetKey(storeName)) || 0;
  return used < budget.maxPerStore;
}

export function noteLiveCall(budget: LookupBudget, storeName: string): void {
  const key = storeBudgetKey(storeName);
  budget.liveCalls += 1;
  budget.perStore.set(key, (budget.perStore.get(key) || 0) + 1);
}

export function lookupFailureKind(error: unknown): LookupKind {
  const message = error instanceof Error ? error.message : String(error);
  const status = error instanceof StorePricingError ? error.status : undefined;
  if (status === 429 || /\b429\b|too many requests|rate limit/i.test(message)) return "rate_limit";
  if (
    status === 408 ||
    /timeout|timed out|aborted|aborterror/i.test(message) ||
    (error instanceof StorePricingError && error.code === "network" && /timeout|abort/i.test(message))
  ) {
    return "timeout";
  }
  return "error";
}

export function lookupIsRetryable(error: unknown): boolean {
  const kind = lookupFailureKind(error);
  if (kind === "rate_limit" || kind === "timeout") return true;
  const status = error instanceof StorePricingError ? error.status : undefined;
  if (status !== undefined && status >= 500 && status <= 504) return true;
  if (error instanceof StorePricingError && error.code === "network") return true;
  const message = error instanceof Error ? error.message : String(error);
  return /\b50[234]\b|bad gateway|service unavailable|ECONNRESET|socket hang up/i.test(message);
}

function withItemTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function defaultWait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * One live search. An empty shelf is a real miss and is not retried.
 * A 429 or 5xx is tried once more while the budget allows.
 * A timeout is not retried: a second 6s wait is what made Walmart lines take 5–9s.
 */
export async function runPricedLookup<T>(input: {
  budget: LookupBudget;
  storeName: string;
  run: () => Promise<T[]>;
  now?: () => number;
  wait?: (ms: number) => Promise<void>;
  maxAttempts?: number;
}): Promise<PricedLookup<T>> {
  const now = input.now || Date.now;
  const wait = input.wait || defaultWait;
  const maxAttempts = input.maxAttempts ?? LOOKUP_MAX_ATTEMPTS;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (!budgetOpen(input.budget, input.storeName, now())) {
      return { status: "budget", kind: "timeout" };
    }
    noteLiveCall(input.budget, input.storeName);
    try {
      const products = await withItemTimeout(input.run(), LOOKUP_ITEM_TIMEOUT_MS);
      if (products.length > 0) return { status: "ok", products };
      return { status: "miss" };
    } catch (error) {
      lastError = error;
      const retry =
        attempt < maxAttempts &&
        lookupIsRetryable(error) &&
        lookupFailureKind(error) !== "timeout" &&
        budgetOpen(input.budget, input.storeName, now());
      if (!retry) break;
      const pause = attempt === 1 ? 250 : 500;
      if (now() + pause >= input.budget.deadlineAt) break;
      await wait(pause);
    }
  }
  const kind = lookupFailureKind(lastError);
  const message = lastError instanceof Error ? lastError.message : String(lastError ?? "lookup failed");
  return { status: "failed", kind, message, error: lastError };
}

export function couldntCheckNote(storeName: string, kind?: string): string {
  const name = String(storeName || "This store").trim() || "This store";
  if (kind === "rate_limit") return `${name} asked us to slow down. Retry in a moment.`;
  if (kind === "timeout") return `${name} ran out of time on this check. Retry checks the lines still waiting.`;
  return `${name} couldn't check right now, retry`;
}

/** One line from each store before the next line, so a slow first store cannot spend the whole budget. */
export function interleaveByStore<T extends { storeName: string }>(jobs: T[]): T[] {
  const groups = new Map<string, T[]>();
  const order: string[] = [];
  for (const job of jobs) {
    const name = String(job?.storeName || "");
    if (!groups.has(name)) {
      groups.set(name, []);
      order.push(name);
    }
    groups.get(name)?.push(job);
  }
  const out: T[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const name of order) {
      const next = groups.get(name)?.shift();
      if (!next) continue;
      out.push(next);
      added = true;
    }
  }
  return out;
}

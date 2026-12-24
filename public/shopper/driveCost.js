/**
 * Extra-stop drive math for the shopper plan.
 * Uses ZIP centers and any lat/lng already on the stop. No paid geocoding.
 */

import { milesBetween, pointForZip } from "./nearbyStores.js";

export const DEFAULT_STOP_COST = 4;
export const STOP_COST_MAX = 50;
export const STOP_COST_KEY = "gg-extra-stop-cost";

function finitePoint(lat, lng) {
  const y = Number(lat);
  const x = Number(lng);
  if (!Number.isFinite(y) || !Number.isFinite(x)) return null;
  if (y < -90 || y > 90 || x < -180 || x > 180) return null;
  return [y, x];
}

export function roundMiles(value) {
  return Math.round(Number(value) * 10) / 10;
}

export function clampStopCost(value, fallback = DEFAULT_STOP_COST) {
  if (value == null) return fallback;
  if (typeof value === "string" && value.trim() === "") return fallback;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return fallback;
  return Math.min(STOP_COST_MAX, Math.round(amount * 100) / 100);
}

export function readStopCost(storage) {
  try {
    const raw = storage?.getItem?.(STOP_COST_KEY);
    if (raw == null || String(raw).trim() === "") return DEFAULT_STOP_COST;
    return clampStopCost(raw, DEFAULT_STOP_COST);
  } catch {
    return DEFAULT_STOP_COST;
  }
}

export function saveStopCost(storage, value) {
  const next = clampStopCost(value);
  try {
    storage?.setItem?.(STOP_COST_KEY, String(next));
  } catch {
    /* private browsing */
  }
  return next;
}

export function pointFromStop(stop) {
  if (!stop) return null;
  const direct = finitePoint(stop.lat ?? stop.latitude, stop.lng ?? stop.longitude);
  if (direct) return direct;
  const zip = String(stop.zip || stop.zipCode || "").replace(/\D/g, "");
  if (zip.length >= 5) return pointForZip(zip.slice(0, 5));
  return null;
}

function roundTripMiles(home, stop) {
  return roundMiles(2 * milesBetween(home, stop));
}

function resolveHome(input) {
  if (Array.isArray(input?.home) && input.home.length >= 2) return finitePoint(input.home[0], input.home[1]);
  const zip = String(input?.zip || "").replace(/\D/g, "");
  if (zip.length >= 5) return pointForZip(zip.slice(0, 5));
  return null;
}

/**
 * @param {{
 *   zip?: string,
 *   home?: [number, number] | null,
 *   stops?: object[],
 *   baselineStops?: object[],
 *   stopCost?: unknown,
 * }} input
 */
export function estimateDriveCost(input = {}) {
  const stops = (input.stops || []).filter((stop) => String(stop?.storeName || "").trim() || pointFromStop(stop));
  const stopCost = clampStopCost(input.stopCost);
  const extraStops = Math.max(0, stops.length - 1);
  const extraStopCost = Math.round(extraStops * stopCost * 100) / 100;
  const home = resolveHome(input);
  const missingStops = [];
  const tripLegs = [];

  if (!home) {
    return {
      stops: stops.length,
      extraStops,
      tripMiles: null,
      baselineMiles: null,
      extraMiles: null,
      stopCost,
      extraStopCost,
      milesKnown: false,
      missingStops: stops.map((stop) => String(stop.storeName || "Store")),
      note: "Add a ZIP to estimate drive miles. Extra-stop cost is an estimate you can change.",
    };
  }

  for (const stop of stops) {
    const point = pointFromStop(stop);
    if (!point) {
      missingStops.push(String(stop.storeName || "Store"));
      continue;
    }
    tripLegs.push(roundTripMiles(home, point));
  }

  const milesKnown = stops.length > 0 && missingStops.length === 0;
  const tripMiles = milesKnown ? roundMiles(tripLegs.reduce((sum, miles) => sum + miles, 0)) : null;

  const baseline = (input.baselineStops || []).filter((stop) => String(stop?.storeName || "").trim() || pointFromStop(stop));
  let baselineMiles = null;
  if (baseline.length === 1) {
    const point = pointFromStop(baseline[0]);
    if (point) baselineMiles = roundTripMiles(home, point);
  } else if (stops.length === 1 && tripMiles != null) {
    baselineMiles = tripMiles;
  }

  const extraMiles =
    tripMiles != null && baselineMiles != null
      ? roundMiles(Math.max(0, tripMiles - baselineMiles))
      : tripMiles != null && extraStops === 0
        ? 0
        : null;

  let note = "Drive miles are estimates from ZIP centers, not turn-by-turn directions.";
  if (!milesKnown) {
    note = missingStops.length
      ? "Drive miles stay blank when a store location is missing. Extra-stop cost is an estimate you can change."
      : "Drive miles need a store location. Extra-stop cost is an estimate you can change.";
  } else if (extraStops === 0) {
    note = "One stop. Drive miles are a round-trip estimate from your ZIP center.";
  }

  return {
    stops: stops.length,
    extraStops,
    tripMiles,
    baselineMiles,
    extraMiles,
    stopCost,
    extraStopCost,
    milesKnown,
    missingStops,
    note,
  };
}

export function splitBeatsDrive(saved, estimate) {
  const grocery = Number(saved);
  if (!Number.isFinite(grocery) || grocery <= 0) return false;
  const extra = Number(estimate?.extraStopCost) || 0;
  return grocery - extra > 0.009;
}

function money(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function escapeText(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** @param {ReturnType<typeof estimateDriveCost>} estimate */
export function driveCostHtml(estimate, escapeHtml = escapeText) {
  if (!estimate || !(estimate.stops > 0)) return "";
  const miles =
    estimate.milesKnown && estimate.tripMiles != null
      ? estimate.extraStops > 0 && estimate.extraMiles != null
        ? `About ${estimate.extraMiles} extra miles, ${estimate.tripMiles} miles round trip.`
        : `About ${estimate.tripMiles} miles round trip.`
      : "Drive miles stay blank until each stop has a location.";
  const cost =
    estimate.extraStops > 0
      ? `Extra-stop cost estimate: ${money(estimate.extraStopCost)} (${money(estimate.stopCost)} per extra stop).`
      : "One stop, so there is no extra-stop cost.";
  return `<section class="drive-cost" data-drive-cost="1">
    <p>${escapeHtml(miles)}</p>
    <p>${escapeHtml(cost)}</p>
    <p class="muted">${escapeHtml(estimate.note)}</p>
  </section>`;
}

export function stopCostFieldHtml(stopCost, escapeHtml = escapeText) {
  const value = clampStopCost(stopCost);
  return `<label class="stop-cost-field">A second stop must beat
    <input id="extra-stop-cost" inputmode="decimal" value="${escapeHtml(String(value))}" aria-label="Estimated cost of an extra stop, in dollars" />
    dollars. This is an estimate, not a receipt.
  </label>`;
}

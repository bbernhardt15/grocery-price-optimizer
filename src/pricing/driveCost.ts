/**
 * Extra-stop drive math. Distances are estimates from known points.
 * No geocoding API is called here.
 */

export const DEFAULT_STOP_COST = 4;
export const STOP_COST_MAX = 50;
export const EARTH_MILES = 3958.8;

export type DrivePoint = [number, number];

export type DriveStop = {
  storeName?: string;
  lat?: number | null;
  lng?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  zip?: string | null;
};

export type DriveEstimate = {
  stops: number;
  extraStops: number;
  tripMiles: number | null;
  baselineMiles: number | null;
  extraMiles: number | null;
  stopCost: number;
  extraStopCost: number;
  milesKnown: boolean;
  missingStops: string[];
  note: string;
};

function finitePoint(lat: unknown, lng: unknown): DrivePoint | null {
  const y = Number(lat);
  const x = Number(lng);
  if (!Number.isFinite(y) || !Number.isFinite(x)) return null;
  if (y < -90 || y > 90 || x < -180 || x > 180) return null;
  return [y, x];
}

export function milesBetween(a: DrivePoint, b: DrivePoint): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function roundMiles(value: number): number {
  return Math.round(Number(value) * 10) / 10;
}

export function clampStopCost(value: unknown, fallback = DEFAULT_STOP_COST): number {
  if (value == null) return fallback;
  if (typeof value === "string" && value.trim() === "") return fallback;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return fallback;
  return Math.min(STOP_COST_MAX, Math.round(amount * 100) / 100);
}

export function pointFromStop(stop: DriveStop | null | undefined): DrivePoint | null {
  if (!stop) return null;
  return finitePoint(stop.lat ?? stop.latitude, stop.lng ?? stop.longitude);
}

function roundTripMiles(home: DrivePoint, stop: DrivePoint): number {
  return roundMiles(2 * milesBetween(home, stop));
}

/**
 * Round-trip miles from the shopper point to each stop, plus an optional
 * per-stop cost. Missing coordinates leave miles unknown instead of guessing.
 */
export function estimateDriveCost(input: {
  home?: DrivePoint | null;
  stops?: DriveStop[];
  baselineStops?: DriveStop[];
  stopCost?: unknown;
}): DriveEstimate {
  const stops = (input.stops || []).filter((stop) => String(stop?.storeName || "").trim() || pointFromStop(stop));
  const stopCost = clampStopCost(input.stopCost);
  const extraStops = Math.max(0, stops.length - 1);
  const extraStopCost = Math.round(extraStops * stopCost * 100) / 100;
  const home = input.home && finitePoint(input.home[0], input.home[1]);
  const missingStops: string[] = [];
  const tripLegs: number[] = [];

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
  let baselineMiles: number | null = null;
  if (baseline.length === 1) {
    const point = pointFromStop(baseline[0]);
    if (point) baselineMiles = roundTripMiles(home, point);
  } else if (stops.length === 1 && tripMiles != null) {
    baselineMiles = tripMiles;
  }

  const extraMiles =
    tripMiles != null && baselineMiles != null ? roundMiles(Math.max(0, tripMiles - baselineMiles)) : tripMiles != null && extraStops === 0 ? 0 : null;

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

export function splitBeatsDrive(saved: unknown, estimate: DriveEstimate | null | undefined): boolean {
  const grocery = Number(saved);
  if (!Number.isFinite(grocery) || grocery <= 0) return false;
  const extra = Number(estimate?.extraStopCost) || 0;
  return grocery - extra > 0.009;
}

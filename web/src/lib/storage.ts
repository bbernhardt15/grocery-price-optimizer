import type { ListItem } from "./types";

const ZIP_KEY = "gg-zip";
const LIST_KEY = "gg-next-list";
const DEVICE_KEY = "gg-device-id";
const BANNER_KEY = "gg-banner-name";

export function readZip(): string {
  try {
    const zip = localStorage.getItem(ZIP_KEY) || "";
    return /^\d{5}$/.test(zip) ? zip : "";
  } catch {
    return "";
  }
}

export function writeZip(zip: string): void {
  try {
    localStorage.setItem(ZIP_KEY, zip);
  } catch {
    /* private mode */
  }
}

export function readBannerName(): string {
  try {
    return localStorage.getItem(BANNER_KEY) || "Kroger";
  } catch {
    return "Kroger";
  }
}

export function writeBannerName(name: string): void {
  try {
    localStorage.setItem(BANNER_KEY, name);
  } catch {
    /* private mode */
  }
}

export function readList(): ListItem[] {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ListItem[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item.name === "string") : [];
  } catch {
    return [];
  }
}

export function writeList(items: ListItem[]): void {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(items));
  } catch {
    /* private mode */
  }
}

export function deviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing && existing.length >= 8) return existing;
    const next = `web-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_KEY, next);
    return next;
  } catch {
    return `web-${Date.now().toString(36)}`;
  }
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

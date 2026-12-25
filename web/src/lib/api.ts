import { deviceId } from "./storage";

export function apiOrigin(): string {
  const fromNative = window.GroceryGitterNative?.resolveApiOrigin?.();
  if (fromNative) return fromNative.replace(/\/$/, "");
  const configured = String(window.GROCERY_GITTER_API_ORIGIN || "").trim();
  return configured.replace(/\/$/, "");
}

export function apiUrl(path: string): string {
  const origin = apiOrigin();
  return origin ? `${origin}${path}` : path;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { error: text };
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("accept", "application/json");
  headers.set("x-device-id", deviceId());
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(apiUrl(path), { ...init, headers, cache: "no-store" });
  const body = (await parseBody(response)) as { error?: string; code?: string };
  if (!response.ok) {
    throw new ApiError(body.error || `Request failed (${response.status})`, response.status, body.code);
  }
  return body as T;
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

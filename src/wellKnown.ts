/**
 * Universal Links and Android App Links association files.
 * Both stay 404 until the matching env var is set, so a store build is not
 * advertised before Brandon pastes the real Team ID or signing fingerprints.
 */

export const NATIVE_APP_ID = "app.grocerygitter";

export type AppleAppSiteAssociation = {
  applinks: {
    apps: [];
    details: Array<{
      appID: string;
      appIDs: string[];
      paths: string[];
      components: Array<{ "/": string }>;
    }>;
  };
};

export type AndroidAssetLink = {
  relation: string[];
  target: {
    namespace: "android_app";
    package_name: string;
    sha256_cert_fingerprints: string[];
  };
};

function trimmed(name: string): string {
  return process.env[name]?.trim() ?? "";
}

export function appleTeamId(): string {
  return trimmed("APPLE_TEAM_ID");
}

export function appleAppId(): string {
  const bundle = trimmed("APPLE_BUNDLE_ID") || NATIVE_APP_ID;
  const team = appleTeamId();
  return team ? `${team}.${bundle}` : "";
}

export function appleAppSiteAssociation(): AppleAppSiteAssociation | null {
  const appID = appleAppId();
  if (!appID) return null;
  return {
    applinks: {
      apps: [],
      details: [
        {
          appID,
          appIDs: [appID],
          paths: ["*"],
          components: [{ "/": "*" }],
        },
      ],
    },
  };
}

const ANDROID_SHA256_FINGERPRINT = /^[0-9A-Fa-f]{2}(?::[0-9A-Fa-f]{2}){31}$/;

export function androidCertFingerprints(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of trimmed("ANDROID_SHA256_CERT_FINGERPRINTS").split(",")) {
    const item = part.trim();
    if (!ANDROID_SHA256_FINGERPRINT.test(item)) continue;
    const normalized = item.toUpperCase();
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
  }
  return out;
}

export function androidAssetLinks(): AndroidAssetLink[] | null {
  const fingerprints = androidCertFingerprints();
  if (fingerprints.length === 0) return null;
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: NATIVE_APP_ID,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}

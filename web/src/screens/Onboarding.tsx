import { useEffect, useState } from "preact/hooks";
import { api, ApiError } from "../lib/api";
import { fiveDigitZip, isFiveDigitZip } from "../lib/money";
import type { BannerInfo } from "../lib/types";
import { setZip } from "../state/store";

export function Onboarding() {
  const [zip, setZipValue] = useState("");
  const [status, setStatus] = useState("Enter a 5-digit ZIP to see nearby stores.");
  const [tone, setTone] = useState<"ok" | "bad" | "">("");
  const [banner, setBanner] = useState<BannerInfo | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isFiveDigitZip(zip)) {
      setBanner(null);
      setTone("");
      setStatus(zip ? "Keep typing — ZIP codes are 5 digits." : "Enter a 5-digit ZIP to see nearby stores.");
      return;
    }
    let cancelled = false;
    setBusy(true);
    setStatus("Checking stores near you…");
    void api<BannerInfo>(`/api/kroger/banner?zip=${zip}`)
      .then((result) => {
        if (cancelled) return;
        setBanner(result);
        setTone("ok");
        setStatus(`${result.name} and Walmart serve ${result.zip}.`);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setBanner(null);
        setTone("bad");
        if (error instanceof ApiError && error.status === 422) {
          setStatus("That ZIP is outside the current service area.");
        } else if (error instanceof ApiError && error.status === 400) {
          setStatus("Enter a valid 5-digit ZIP.");
        } else {
          setStatus(error instanceof Error ? error.message : "Could not check that ZIP.");
        }
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [zip]);

  return (
    <main class="onboard" data-screen="onboarding">
      <img class="onboard-logo" src="/brand/gitter-logo.svg" alt="Grocery Gitter" width="280" height="210" />
      <h1>Where do you shop?</h1>
      <p>One ZIP is enough. Grocery Gitter compares the local Kroger-family store and Walmart.</p>
      <input
        class="zip-field"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={5}
        placeholder="ZIP"
        aria-label="ZIP code"
        value={zip}
        onInput={(event) => setZipValue(fiveDigitZip((event.currentTarget as HTMLInputElement).value))}
      />
      <p class={`banner-status ${tone}`} data-banner-status>
        {status}
      </p>
      <button
        type="button"
        class="primary"
        disabled={!banner || busy}
        onClick={() => {
          if (banner) setZip(banner.zip, banner);
        }}
      >
        Start shopping
      </button>
    </main>
  );
}

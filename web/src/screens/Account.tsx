import { useEffect, useState } from "preact/hooks";
import { ImportPanel } from "../components/ImportPanel";
import { api } from "../lib/api";
import { fiveDigitZip, isFiveDigitZip } from "../lib/money";
import type { BannerInfo, BillingStatus, ThemeChoice } from "../lib/types";
import { clearTrip, setBanner, setBilling, setTheme, setZip, showToast, useAppState } from "../state/store";

export function Account() {
  const { zip, bannerName, theme, billing } = useAppState();
  const [zipDraft, setZipDraft] = useState(zip);
  const [zipNote, setZipNote] = useState("");
  const [version, setVersion] = useState("…");
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");
  const [feedbackNote, setFeedbackNote] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    void api<{ shell?: string; sha?: string }>("/api/version")
      .then((body) => setVersion(body.sha ? `${body.shell} · ${body.sha}` : body.shell || "v116"))
      .catch(() => setVersion("v116"));
    void api<BillingStatus>("/api/billing/status")
      .then((body) => setBilling(body))
      .catch(() => setBilling(null));
  }, []);

  async function saveZip() {
    if (!isFiveDigitZip(zipDraft)) {
      setZipNote("Enter a 5-digit ZIP.");
      return;
    }
    try {
      const banner = await api<BannerInfo>(`/api/kroger/banner?zip=${zipDraft}`);
      setZip(banner.zip, banner);
      setBanner(banner);
      setZipNote(`${banner.name} and Walmart`);
    } catch (error) {
      setZipNote(error instanceof Error ? error.message : "Could not update ZIP.");
    }
  }

  async function sendFeedback() {
    if (rating < 1 || rating > 5) {
      setFeedbackNote("Choose a rating from 1 to 5.");
      return;
    }
    try {
      await api("/api/beta/feedback", {
        method: "POST",
        body: JSON.stringify({ rating, message, screen: "account" }),
      });
      setFeedbackNote("Thanks — feedback sent.");
      setMessage("");
    } catch (error) {
      setFeedbackNote(error instanceof Error ? error.message : "Could not send feedback.");
    }
  }

  return (
    <section class="screen" data-screen="account">
      <h1>Account</h1>
      <section class="card">
        <h2>ZIP and stores</h2>
        <p class="note">
          {zip} · {bannerName} + Walmart
        </p>
        <div class="row-actions">
          <input
            class="field"
            inputMode="numeric"
            maxLength={5}
            value={zipDraft}
            aria-label="ZIP code"
            onInput={(event) => setZipDraft(fiveDigitZip((event.currentTarget as HTMLInputElement).value))}
          />
          <button type="button" class="edit-btn" onClick={() => void saveZip()}>
            Edit ZIP
          </button>
        </div>
        {zipNote ? <p class="note">{zipNote}</p> : null}
      </section>

      <section class="card">
        <h2>Theme</h2>
        <div class="theme-row">
          {(["light", "dark", "system"] as ThemeChoice[]).map((choice) => (
            <button
              key={choice}
              type="button"
              class={theme === choice ? "primary" : "secondary"}
              onClick={() => setTheme(choice)}
            >
              {choice[0].toUpperCase() + choice.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <ImportPanel />

      <section class="card">
        <h2>Plan</h2>
        <p class="note">
          {billing
            ? billing.enforced
              ? billing.pro
                ? "Grocery Gitter Pro"
                : "Free plan"
              : "Free during beta"
            : "Loading plan…"}
        </p>
        {billing ? (
          <p class="note">
            Split trips {billing.limits.multiStore ? "on" : "locked"} · Cart handoffs {billing.limits.cartHandoffs ? "on" : "locked"}
          </p>
        ) : null}
      </section>

      <section class="card">
        <h2>Trip</h2>
        {confirmClear ? (
          <div class="stack">
            <p>Clear this trip and stay on Account?</p>
            <div class="row-actions">
              <button
                type="button"
                class="danger"
                onClick={() => {
                  clearTrip();
                  setConfirmClear(false);
                  showToast("Trip cleared");
                }}
              >
                Clear trip
              </button>
              <button type="button" class="secondary" onClick={() => setConfirmClear(false)}>
                Keep trip
              </button>
            </div>
          </div>
        ) : (
          <button type="button" class="secondary" onClick={() => setConfirmClear(true)}>
            Start a new trip
          </button>
        )}
      </section>

      <section class="card">
        <h2>Feedback</h2>
        <div class="theme-row" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              class={rating === value ? "primary" : "secondary"}
              aria-pressed={rating === value}
              onClick={() => setRating(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <textarea
          class="field"
          rows={3}
          placeholder="What should we improve?"
          value={message}
          onInput={(event) => setMessage((event.currentTarget as HTMLTextAreaElement).value)}
        />
        <button type="button" class="primary" onClick={() => void sendFeedback()}>
          Send feedback
        </button>
        {feedbackNote ? <p class="note">{feedbackNote}</p> : null}
      </section>

      <p class="legal-links">
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/support">Support</a>
      </p>
      <p id="app-version" class="version">
        {version}
      </p>
    </section>
  );
}

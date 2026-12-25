import { useEffect, useState } from "preact/hooks";
import { api } from "../lib/api";
import { compareBreakdown, displayStoreName, formatFreshness, latestPriceSeen } from "../lib/compareMath";
import { formatMoney } from "../lib/money";
import type { OptimizePlan } from "../lib/types";
import { setPlan, useAppState } from "../state/store";

export function Compare() {
  const { zip, list, bannerName, plan, billing } = useAppState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const openItems = list.filter((item) => !item.checked);

  async function refresh() {
    if (!openItems.length) {
      setPlan(null);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api<OptimizePlan>("/api/optimize-list", {
        method: "POST",
        body: JSON.stringify({
          zipCode: zip,
          stores: ["Kroger", "Walmart"],
          items: openItems.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            ...(item.brand ? { brand: item.brand } : {}),
            ...(item.upc ? { upc: item.upc } : {}),
            ...(item.catalogId ? { catalogId: item.catalogId } : {}),
          })),
        }),
      });
      setPlan(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not compare stores.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
    // Refresh when the open list or ZIP changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zip, bannerName, openItems.map((item) => `${item.id}:${item.quantity}`).join("|")]);

  const breakdown = plan ? compareBreakdown(plan, bannerName) : null;
  const multiLocked = billing?.enforced && billing.limits.multiStore === false;
  const handoffLocked = billing?.enforced && billing.limits.cartHandoffs === false;
  const shopperNote = (text?: string) =>
    text && !/CLIENT_ID|CLIENT_SECRET|credentials|API key|product\.compact/i.test(text) ? text : "";

  return (
    <section class="screen" data-screen="compare">
      <h1>Compare</h1>
      <p class="note">Prices are estimates, before tax.</p>
      <p class="note compare-status">{plan ? formatFreshness(latestPriceSeen(plan)) : "\u00a0"}</p>
      {openItems.length === 0 ? <p class="empty">Add items to your list to compare {bannerName} and Walmart.</p> : null}
      <p class="note compare-status">{busy ? `Checking ${bannerName} and Walmart…` : "\u00a0"}</p>
      {error ? <p class="warn-box">{error}</p> : null}
      {openItems.length > 0 ? (
        <button type="button" class="secondary compare-refresh" onClick={() => void refresh()} disabled={busy}>
          Refresh prices
        </button>
      ) : null}
      {shopperNote(plan?.krogerStoreNote) ? <p class="warn-box">{plan?.krogerStoreNote}</p> : null}
      {shopperNote(plan?.pricingWarning) ? <p class="warn-box">{plan?.pricingWarning}</p> : null}
      {multiLocked ? <p class="warn-box">Split trips across stores are part of Grocery Gitter Pro.</p> : null}

      <div class="compare-results" aria-busy={busy}>
      {breakdown && plan ? (
        <>
          <div class="card">
            <h2>{breakdown.splitBetter ? `Split trip · ${plan.stores.length} stores` : "Best single store"}</h2>
            <p class="price" style={{ fontSize: 28 }}>
              {formatMoney(breakdown.splitBetter ? breakdown.splitTotal : breakdown.bestSingle?.total)}
            </p>
            {breakdown.splitBetter ? (
              <p class="note">
                Save {formatMoney(breakdown.savings)} versus everything at {breakdown.bestSingle?.storeName} (
                {formatMoney(breakdown.bestSingle?.total)}).
              </p>
            ) : (
              <p class="note">
                {plan.unavailable?.length
                  ? "These totals use the items that priced at each store."
                  : "One store is the cheaper trip for this list."}
              </p>
            )}
          </div>
          <div class="card">
            <h2>Single-store totals</h2>
            {breakdown.singles.map((store) => (
              <p key={store.storeName}>
                <strong>{store.storeName}</strong> {formatMoney(store.total)}
                {store.missing ? <span class="muted"> · {store.missing} missing</span> : null}
              </p>
            ))}
          </div>
          {plan.stores.map((store) => (
            <article class="card" key={store.storeName}>
              <h2>{displayStoreName(store.storeName, bannerName)}</h2>
              <p class="note">
                {store.items.length} line{store.items.length === 1 ? "" : "s"} · {formatMoney(store.subtotal)} before tax
              </p>
              {store.nearbyStore?.name ? <p class="note">Nearest: {store.nearbyStore.name}</p> : null}
              {store.handoff?.coupon?.url ? (
                <p>
                  <a href={store.handoff.coupon.url} target="_blank" rel="noreferrer">
                    {store.handoff.coupon.label || `${store.storeName} coupons`}
                  </a>
                </p>
              ) : null}
              {handoffLocked || store.handoff?.action.status === "coming_soon" ? (
                <p class="warn-box">{store.handoff?.action.detail || "Cart handoffs are part of Grocery Gitter Pro."}</p>
              ) : store.handoff?.action.url ? (
                <a class="primary" style={{ display: "grid", placeItems: "center", textDecoration: "none" }} href={store.handoff.action.url}>
                  {store.handoff.action.label}
                </a>
              ) : store.handoff?.action.fallbackUrl ? (
                <a class="secondary" style={{ display: "grid", placeItems: "center", textDecoration: "none" }} href={store.handoff.action.fallbackUrl}>
                  {store.handoff.action.label}
                </a>
              ) : null}
              <div class="rows" style={{ marginTop: 12 }}>
                {store.items.map((item) => (
                  <div class="row" key={`${store.storeName}-${item.name}`}>
                    <div>
                      <h2 class="row-name">{item.name}</h2>
                      <p class="row-meta">
                        {item.quantity} × {formatMoney(item.price)}
                        {item.unitPriceText ? ` · ${item.unitPriceText}` : ""}
                      </p>
                    </div>
                    <span class="price">{formatMoney(item.itemTotal)}</span>
                  </div>
                ))}
              </div>
            </article>
          ))}
          {plan.unavailable?.length ? <p class="note">Not priced: {plan.unavailable.join(", ")}</p> : null}
        </>
      ) : openItems.length > 0 ? (
        <div class="card compare-placeholder" aria-hidden="true">
          <h2>Checking prices</h2>
          <p class="price" style={{ fontSize: 28 }}>&nbsp;</p>
          <p class="note">&nbsp;</p>
        </div>
      ) : null}
      </div>
    </section>
  );
}

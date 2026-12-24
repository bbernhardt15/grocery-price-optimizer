/**
 * Import a list the shopper already has: paste, photo, file, link,
 * share, or speech. Matching stays on our catalog. Tiles do not show prices.
 */

import { whenInviteAllowsApp } from "./beta.js";
import { catalogZip, withServiceZip } from "./serviceArea.js";
import { dedupeReviewItems } from "./importDedupe.js";
import { releaseAfterLastSheet } from "./sheetScroll.js";
import { armSheetHistory } from "./sheetHistory.js";
import { shortProductTitle } from "./familyTile.js";
import { productDisplayName } from "./matchSheet.js";
import { productPhotoHtml } from "./productPhoto.js";
import { createSilenceWatch, preferServerSpeech, recorderMime, releaseMicrophone } from "./speechListen.js";
import {
  barcodeDetectorAvailable,
  barcodeDigits,
  barcodeHomeHtml,
  barcodeResultsHtml,
  lookupBarcode,
  savedCatalogZip,
} from "./barcodeLookup.js";

const MIC = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>`;

export function foundLabel(found, total) {
  const noun = total === 1 ? "item" : "items";
  return `Found ${found} of ${total} ${noun}`;
}

/** Checked rows that will be added. This is the number on the button. */
export function checkedReviewCount(items) {
  return (items || []).filter((item) => item?.accepted && (item.selectedId || item.custom)).length;
}

/** Size chips stay on the flavor the shopper already picked. */
export function sizesForFlavor(product) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const flavor = String(product?.flavorKey || "");
  if (!flavor) return variants;
  const same = variants.filter((variant) => String(variant?.flavorKey || "") === flavor);
  return same.length ? same : variants;
}

export function acceptLabel(count) {
  if (count === 1) return "Add 1 item to my trip";
  return `Add ${count} items to my trip`;
}

const TITLE_WORDS = new Set(["orange", "cream", "cheese", "protein", "captain", "crunch", "cinnamon", "cherry", "pop", "tart", "tarts"]);

export function reviewProductTitle(product, query) {
  const variant = String(product?.catalogName || "").trim();
  const family = String(product?.familyName || product?.name || "").trim();
  const words = String(query || "")
    .toLowerCase()
    .replace(/\bcap['’]?n\b/g, "captain")
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter((word) => TITLE_WORDS.has(word));
  const hasWord = (name, word) => {
    const text = name.toLowerCase();
    if (word === "captain") return /\bcap/.test(text);
    if (word === "tarts" || word === "tart") return text.includes("tart");
    return text.includes(word);
  };
  const misses = (name) => words.some((word) => !hasWord(name, word));
  const chosen = variant && family && misses(family) && !misses(variant) ? variant : family || variant || "Item";
  const titled = productDisplayName(
    { name: chosen, familyName: chosen, brand: product?.brand || "", flavorLabel: product?.flavorLabel || "", sizeLabel: product?.sizeLabel || "" },
    { name: chosen, brand: product?.brand || "", flavorLabel: product?.flavorLabel || "", sizeLabel: product?.sizeLabel || "", variantLabel: product?.variantLabel || "" }
  );
  return titled || shortProductTitle({ name: chosen, brand: product?.brand, size: product?.sizeLabel || product?.variantLabel }) || chosen;
}

/** Found rows first, then anything that still needs a pick. */
export function orderReviewItems(items) {
  return [...(items || [])].sort((a, b) => {
    const rank = (row) => (row.status === "missing" || !row.choices?.length ? 1 : 0);
    return rank(a) - rank(b);
  });
}

export function customCatalogProduct(query) {
  const name = String(query || "").replace(/\s+/g, " ").trim() || "Custom item";
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  return {
    id: `custom:${slug}`,
    name,
    familyName: name,
    catalogName: name,
    brand: "",
    custom: true,
    imageUrls: [],
    variants: [],
  };
}

export function catalogStoreSearchHref(query) {
  const params = new URLSearchParams({ query: String(query || "").trim() || "groceries" });
  return `https://www.kroger.com/search?${params.toString()}`;
}

/** Search field plus loading, hits, or an explicit empty state. Never a blank area. */
export function catalogSearchMarkup(item, escape) {
  if (!item?.searchOpen && !item?.searchState) return "";
  const key = escape(item.key);
  const query = escape(item.searchQuery || item.raw || item.name || "");
  const state = item.searchState || (item.searchHits?.length ? "results" : item.searchHits ? "empty" : "idle");
  const field = `<div class="import-search">
      <label>Search the catalog<input type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" data-search-query="${key}" value="${query}" /></label>
      <button type="button" class="ghost" data-search-go="${key}">Search</button>
    </div>`;
  if (state === "loading") {
    return `${field}<div class="import-hit-list" data-search-state="loading" aria-busy="true"><p class="import-search-state">Searching the catalog…</p></div>`;
  }
  if (state === "error") {
    return `${field}<div class="import-hit-list" data-search-state="error" role="alert"><p class="import-search-state">Search didn't load. Try again.</p></div>`;
  }
  if (state === "busy") {
    const kept = item.searchHits?.length ? searchHitRows(item.key, item.searchHits, escape) : "";
    return `${field}<div class="import-hit-list" data-search-state="busy" role="status"><p class="import-search-state">The catalog is busy. These matches are still here.</p>${kept}<button type="button" class="ghost" data-search-go="${key}">Try this search again</button></div>`;
  }
  if (state === "empty") {
    const href = escape(catalogStoreSearchHref(item.searchQuery || item.raw || item.name || ""));
    return `${field}<div class="import-hit-list" data-search-state="empty">
      <p class="import-search-state">No matches in the catalog yet</p>
      <div class="import-search-actions">
        <a href="${href}" data-search-stores="${key}" rel="noopener">Search stores for it</a>
        <button type="button" class="ghost" data-custom-add="${key}">Add as a custom item</button>
      </div>
    </div>`;
  }
  if (state === "results") {
    return `${field}<div class="import-hit-list" data-search-state="results">${searchHitRows(item.key, item.searchHits, escape)}</div>`;
  }
  return field;
}

export function searchHitRows(itemKey, hits, escapeHtml) {
  return (hits || [])
    .map((hit) => {
      const name = productDisplayName(hit, hit) || String(hit?.name || "Item");
      const size = hit?.sizeLabel ? ` · ${escapeHtml(hit.sizeLabel)}` : "";
      const key = escapeHtml(itemKey);
      const id = escapeHtml(hit?.id || "");
      return `<div class="import-search-row" data-pick-search="${key}" data-id="${id}" role="button" tabindex="0">
        <span class="import-search-name">${escapeHtml(name)}${size}</span>
        <button type="button" class="primary import-search-add" data-pick-search="${key}" data-id="${id}">Add</button>
      </div>`;
    })
    .join("");
}

/** Units that will actually be added. The same product is counted once. */
export function addedUnits(rows) {
  const seen = new Set();
  let units = 0;
  for (const row of rows || []) {
    const id = String(row?.productId || row?.id || "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const quantity = Math.floor(Number(row?.quantity) || 1);
    units += Math.max(1, Math.min(99, quantity));
  }
  return units;
}

export function addedLabel(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n === 1) return "Added 1 item.";
  return `Added ${n} items.`;
}

export function sizeName(variant) {
  const label = String(variant?.label || variant?.variantLabel || variant?.sizeLabel || "").trim();
  if (!label || label.includes("$")) return "";
  return label;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function deviceId() {
  const key = "gg-device";
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `gg-${Date.now()}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "gg-device";
  }
}

/**
 * @param {{ addProduct: Function, showStep: Function, remember?: Function, apiUrl: Function, toast?: Function, mediaUrl?: Function }} deps
 */
export function mountImport(deps) {
  if (!deps || document.getElementById("import-dialog")) return;
  const apiUrl = deps.apiUrl || ((path) => path);
  const toast = deps.toast || (() => {});
  const media = deps.mediaUrl || ((url) => url);
  let status = { photo: false, speech: false, ask: false };
  let review = null;
  let recording = null;
  let stopTimer = 0;
  let clockTimer = 0;
  let lastPicker = "photo";

  const dialog = document.createElement("dialog");
  dialog.id = "import-dialog";
  dialog.className = "sheet import-sheet";
  dialog.setAttribute("aria-labelledby", "import-title");
  dialog.innerHTML = `
    <form class="sheet-body" id="import-form">
      <div class="list-head">
        <h2 id="import-title" tabindex="-1">Import your list</h2>
        <button type="button" class="text-btn" id="import-close">Close</button>
      </div>
      <div id="import-progress" class="import-progress" hidden>
        <span class="import-spinner" aria-hidden="true"></span>
        <p id="import-progress-text">Working…</p>
      </div>
      <div id="import-home">
        <button type="button" class="import-mic" id="import-mic" aria-pressed="false" aria-label="Speak your list">
          ${MIC}<span>Speak</span>
        </button>
        <p class="import-lead">Say the items, or paste a list.</p>
        <label class="sr-only" for="import-paste">Your list</label>
        <textarea id="import-paste" class="import-paste" placeholder="Milk, bread, eggs…"></textarea>
        <button type="submit" class="primary" id="import-find" disabled>Find these items</button>
        ${barcodeHomeHtml()}
        <div class="import-tools">
          <button type="button" class="ghost" id="import-photo">Photo or screenshot</button>
          <p id="import-photo-note" class="import-lead" hidden>Photo import isn't set up yet. Paste a list, or upload a PDF or a text file.</p>
          <button type="button" class="ghost" id="import-file">Upload a list</button>
          <button type="button" class="ghost" id="import-link-toggle">Paste a link</button>
        </div>
        <div id="import-link-row" class="import-link-row" hidden>
          <label for="import-link">Link to a shared list</label>
          <input id="import-link" type="url" inputmode="url" placeholder="https://" autocomplete="off" />
          <button type="button" class="ghost" id="import-link-go">Read this link</button>
        </div>
        <details class="import-ask" id="import-ask">
          <summary>Need ideas?</summary>
          <p class="import-lead">Suggestions need a look before they join your trip.</p>
          <label class="sr-only" for="import-goal">What are you shopping for?</label>
          <textarea id="import-goal" class="import-goal" maxlength="400" placeholder="Taco night for 6"></textarea>
          <button type="button" class="ghost" id="import-ask-go">Suggest a list</button>
        </details>
        <input id="import-photo-input" class="import-file-input" type="file" accept="image/*,.pdf,application/pdf" multiple />
        <input id="import-file-input" class="import-file-input" type="file" accept="image/*,audio/*,.pdf,application/pdf,.txt,.csv,text/plain,text/csv" />
      </div>
      <div id="import-listen" hidden>
        <div class="import-listening" data-state="recording">
          <p><span class="import-pulse" aria-hidden="true"></span><span id="import-listen-label">Listening… tap Stop when you're done.</span></p>
          <p id="import-listen-clock" aria-live="polite">0:00</p>
          <p id="import-live" aria-live="polite"></p>
        </div>
        <div class="import-tools">
          <button type="button" class="primary" id="import-listen-go" disabled>Find these items</button>
          <button type="button" class="primary" id="import-stop">Stop</button>
          <button type="button" class="ghost" id="import-again">Try again</button>
        </div>
      </div>
      <div id="import-transcript" hidden>
        <label for="import-heard">We heard</label>
        <textarea id="import-heard" class="import-transcript"></textarea>
        <button type="button" class="primary" id="import-heard-go" disabled>Find these items</button>
      </div>
      <div id="import-review" hidden></div>
      <p id="import-photo-cap" class="import-status" role="status" hidden></p>
      <p id="import-status" class="import-status" role="status"></p>
    </form>`;
  document.body.appendChild(dialog);
  const sheetHistory = armSheetHistory(dialog);
  dialog.addEventListener("close", () => {
    if (pickingFile || dialog.dataset.picking === "1") {
      queueMicrotask(() => {
        if (!dialog.open) {
          try {
            dialog.showModal();
          } catch {
            /* ignore */
          }
        }
      });
      return;
    }
    releaseAfterLastSheet(document);
  });
  dialog.addEventListener("focusin", (event) => {
    const target = event.target;
    const body = dialog.querySelector(".sheet-body");
    if (!(target instanceof HTMLElement) || !(body instanceof HTMLElement)) return;
    const frame = body.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    if (rect.bottom > frame.bottom - 8) body.scrollTop += rect.bottom - frame.bottom + 16;
    else if (rect.top < frame.top + 8) body.scrollTop -= frame.top + 8 - rect.top;
  });

  const $ = (id) => dialog.querySelector(`#${id}`);
  function syncFindButtons() {
    const paste = String($("import-paste")?.value || "").trim();
    const heard = String($("import-heard")?.value || "").trim();
    const live = String($("import-live")?.textContent || "").trim();
    const find = $("import-find");
    const heardGo = $("import-heard-go");
    const listenGo = $("import-listen-go");
    if (find) find.disabled = !paste;
    if (heardGo) heardGo.disabled = !heard;
    if (listenGo) listenGo.disabled = !live && !heard;
  }
  const home = $("import-home");
  const listen = $("import-listen");
  const transcript = $("import-transcript");
  const reviewHost = $("import-review");
  const statusEl = $("import-status");

  function setPhotoCap(message) {
    const cap = $("import-photo-cap");
    if (!(cap instanceof HTMLElement)) return;
    cap.hidden = !message;
    cap.textContent = message || "";
  }

  function setStatus(message, kind) {
    statusEl.textContent = message || "";
    statusEl.dataset.kind = kind || "";
    if (kind === "error") statusEl.setAttribute("role", "alert");
    else statusEl.setAttribute("role", "status");
    const banner = $("import-progress");
    const text = $("import-progress-text");
    if (banner && text) {
      const show = Boolean(message);
      banner.hidden = !show;
      banner.dataset.kind = kind || (show ? "busy" : "");
      text.textContent = message || "";
      if (show) {
        dialog.scrollTop = 0;
        dialog.querySelector(".sheet-body")?.scrollTo?.(0, 0);
      }
    }
    let retry = $("import-retry");
    if (kind === "error") {
      if (!retry) {
        retry = document.createElement("button");
        retry.type = "button";
        retry.id = "import-retry";
        retry.className = "ghost import-retry";
        retry.textContent = "Try again";
        statusEl.after(retry);
        retry.addEventListener("click", () => {
          setStatus("");
          $(lastPicker === "file" ? "import-file" : "import-photo")?.click();
        });
      }
      retry.hidden = false;
    } else if (retry) {
      retry.hidden = true;
    }
  }

  function setImportBusy(on) {
    dialog.querySelectorAll("button, input, textarea").forEach((el) => {
      if (el.id === "import-close") return;
      el.disabled = Boolean(on);
    });
  }

  function show(which) {
    home.hidden = which !== "home";
    listen.hidden = which !== "listen";
    transcript.hidden = which !== "transcript";
    reviewHost.hidden = which !== "review";
    const mic = $("import-mic");
    if (mic) mic.setAttribute("aria-pressed", which === "listen" ? "true" : "false");
    if (which !== "review") {
      const title = $("import-title");
      if (title) title.textContent = "Import your list";
    }
  }

  function open(which) {
    show(which || "home");
    dialog.dataset.layout = "full";
    if (!dialog.open) dialog.showModal();
    sheetHistory.push();
    const title = $("import-title");
    title?.focus();
    void loadStatus();
  }

  let barcodeHits = [];
  let barcodeStream = null;
  let barcodeScanTimer = 0;

  function stopBarcodeScan() {
    window.clearTimeout(barcodeScanTimer);
    barcodeScanTimer = 0;
    if (barcodeStream) {
      for (const track of barcodeStream.getTracks()) track.stop();
      barcodeStream = null;
    }
    const video = $("import-barcode-video");
    if (video instanceof HTMLVideoElement) {
      video.pause();
      video.srcObject = null;
      video.hidden = true;
    }
  }

  function setBarcodeStatus(message) {
    const host = $("import-barcode-status");
    if (host) host.textContent = message || "";
  }

  async function runBarcodeLookup(raw) {
    const digits = barcodeDigits(raw);
    const input = $("import-barcode-upc");
    if (input instanceof HTMLInputElement && digits) input.value = digits;
    const results = $("import-barcode-results");
    if (digits.length < 8) {
      setBarcodeStatus("Enter at least 8 digits from the barcode.");
      if (results) results.innerHTML = "";
      return;
    }
    const zip = savedServiceZip() || savedCatalogZip();
    if (!zip) {
      setBarcodeStatus("Enter a ZIP in your area before looking up a barcode.");
      return;
    }
    setBarcodeStatus("Looking up that barcode…");
    try {
      const found = await lookupBarcode({ upc: digits, zip, apiUrl });
      if (!found.ok) {
        barcodeHits = [];
        if (results) results.innerHTML = "";
        setBarcodeStatus(found.error || "Barcode lookup failed.");
        return;
      }
      barcodeHits = found.products || [];
      if (results) results.innerHTML = barcodeResultsHtml(barcodeHits, escapeHtml);
      setBarcodeStatus(barcodeHits.length ? "Tap a match to add it." : "No Kroger or Walmart match for that barcode.");
    } catch {
      barcodeHits = [];
      if (results) results.innerHTML = "";
      setBarcodeStatus("Barcode lookup failed. Type the UPC and try again.");
    }
  }

  async function startBarcodeScan() {
    if (!barcodeDetectorAvailable()) {
      setBarcodeStatus("This browser can't scan a barcode. Type or paste the UPC.");
      $("import-barcode-upc")?.focus();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setBarcodeStatus("Camera isn't available. Type or paste the UPC.");
      return;
    }
    stopBarcodeScan();
    try {
      barcodeStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    } catch {
      setBarcodeStatus("Camera permission was denied. Type or paste the UPC.");
      return;
    }
    const video = $("import-barcode-video");
    if (!(video instanceof HTMLVideoElement)) {
      stopBarcodeScan();
      return;
    }
    video.srcObject = barcodeStream;
    video.hidden = false;
    await video.play().catch(() => undefined);
    const detector = new BarcodeDetector({ formats: ["upc_a", "upc_e", "ean_13", "ean_8", "code_128"] });
    const tick = async () => {
      if (!barcodeStream) return;
      try {
        const codes = await detector.detect(video);
        const raw = codes?.[0]?.rawValue;
        if (raw) {
          stopBarcodeScan();
          await runBarcodeLookup(raw);
          return;
        }
      } catch {
        /* keep scanning */
      }
      barcodeScanTimer = window.setTimeout(() => void tick(), 280);
    };
    setBarcodeStatus("Point the camera at the barcode.");
    void tick();
  }

  function close() {
    void stopRecording(true);
    stopBarcodeScan();
    dialog.close();
    show("home");
    setStatus("");
  }

  function savedServiceZip() {
    try {
      return catalogZip(localStorage.getItem("gg-zip") || "");
    } catch {
      return "";
    }
  }

  async function post(path, body) {
    const zip = savedServiceZip();
    const sent = zip && body && typeof body === "object" && !Array.isArray(body) ? { ...body, zipCode: zip } : body;
    const response = await fetch(apiUrl(path), {
      method: "POST",
      headers: { "content-type": "application/json", "x-device-id": deviceId() },
      body: JSON.stringify(sent),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload.error || "Something went wrong reading that. Paste the list instead.");
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function paintPhoto() {
    const button = $("import-photo");
    const note = $("import-photo-note");
    const known = status.known === true;
    if (button) button.hidden = false;
    if (note) note.hidden = !(known && !status.photo);
  }

  async function loadStatus() {
    try {
      await whenInviteAllowsApp();
      const response = await fetch(apiUrl("/api/import/status"), { cache: "no-store" });
      if (!response.ok) {
        if (response.status === 401) status = { photo: false, speech: false, ask: false };
        paintPhoto();
        deps.onStatus?.(status);
        return;
      }
      status = { ...(await response.json()), known: true };
    } catch {
      /* the next time the sheet opens, ask again */
    }
    paintPhoto();
    deps.onStatus?.(status);
  }

  async function deliverSpoken(text) {
    const spoken = String(text || "").trim();
    if (!spoken) {
      showTranscript("");
      return;
    }
    if (deps.onSpoken) {
      const handled = await deps.onSpoken(spoken, status);
      if (handled) {
        close();
        return;
      }
    }
    showTranscript(spoken);
  }

  function bindAsk() {
    const mic = document.getElementById("ask-mic");
    const more = document.getElementById("ask-import");
    if (mic && mic.dataset.bound !== "1") {
      mic.dataset.bound = "1";
      mic.addEventListener("click", () => {
        open("home");
        void startRecording();
      });
    }
    if (more && more.dataset.bound !== "1") {
      more.dataset.bound = "1";
      more.addEventListener("click", () => open("home"));
    }
    return Boolean(mic || more);
  }

  function paintEntry() {
    if (bindAsk()) return;
    const host = document.getElementById("start-here");
    if (!host || host.querySelector(".import-entry")) return;
    const section = document.createElement("section");
    section.className = "import-entry";
    section.setAttribute("aria-label", "Import a list");
    section.innerHTML = `
      <div class="import-entry-row">
        <button type="button" class="primary import-open">Import your list</button>
        <button type="button" class="import-mic import-mic-inline" aria-label="Speak your list" aria-pressed="false">${MIC}<span>Speak</span></button>
      </div>
      <p class="import-lead">Paste a note, a cart, or a photo of a list you already use.</p>`;
    host.prepend(section);
    section.querySelector(".import-open")?.addEventListener("click", () => open("home"));
    section.querySelector(".import-mic-inline")?.addEventListener("click", () => {
      open("home");
      void startRecording();
    });
  }

  function find(text) {
    const value = String(text || "").trim();
    open("home");
    const paste = $("import-paste");
    if (paste) paste.value = value;
    if (!value) {
      setStatus("Type or paste a list.", "error");
      return Promise.resolve();
    }
    return runText(value);
  }

  function speak() {
    open("home");
    return startRecording();
  }

  function paintEmpty() {
    const empty = document.getElementById("list-empty");
    if (!empty || empty.hidden || empty.querySelector("[data-import-open]")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ghost";
    button.dataset.importOpen = "1";
    button.textContent = "Import your list";
    button.addEventListener("click", () => open("home"));
    empty.appendChild(button);
  }

  function paintOnboarding() {
    const body = document.getElementById("onboard-body");
    if (!body || document.getElementById("onboard-import")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "primary";
    button.id = "onboard-import";
    button.textContent = "Import a list you already have";
    button.addEventListener("click", () => {
      document.getElementById("onboarding")?.close();
      open("home");
    });
    body.insertAdjacentElement("afterend", button);
  }

  function syncOnboarding() {
    const button = document.getElementById("onboard-import");
    const progress = document.getElementById("onboard-progress");
    if (!button) return;
    button.hidden = progress ? !/^1 of /.test(progress.textContent || "") : false;
  }

  function prepareReview(body) {
    if (!body || !Array.isArray(body.items)) return body;
    const items = dedupeReviewItems(body.items);
    return {
      ...body,
      items,
      total: items.length,
      found: items.filter((item) => item.status !== "missing").length,
    };
  }

  function acceptedCount() {
    return checkedReviewCount(review?.items);
  }

  function choiceProduct(item) {
    if (item?.custom) return customCatalogProduct(item.raw || item.name);
    return item.choices?.find((choice) => choice.product?.id === item.selectedId)?.product || null;
  }

  function reviewHeading() {
    const idea = review?.idea;
    const title = $("import-title");
    if (!title) return;
    if (!idea) {
      title.textContent = "Review";
      return;
    }
    title.textContent = idea.namedPeople ? `${idea.title} for ${idea.people}` : idea.title;
  }

  function dietNote() {
    return deps.offerDiets?.() ? `<p class="diet-note"><button type="button" class="text-btn" data-add-diets>Add allergies or diets</button></p>` : "";
  }

  function paperNoteHtml() {
    const receipt = review?.receipt?.paper ? review.receipt : review?.paper ? review : null;
    const note = receipt ? String(receipt.paperNote || "").trim() : "";
    if (!note) return "";
    return `<p class="import-note" data-paper-note role="status">${escapeHtml(note)}</p>`;
  }

  function reviewLead() {
    const idea = review?.idea;
    const paper = paperNoteHtml();
    if (!idea) return `${paper}${dietNote()}<p class="import-count" aria-live="polite">${escapeHtml(foundLabel(review.found, review.total))}</p>`;
    const noun = review.items.length === 1 ? "item" : "items";
    const count = idea.namedPeople
      ? `${review.items.length} ${noun} for ${idea.people} people`
      : `${review.items.length} ${noun}`;
    return `${paper}${dietNote()}<p class="import-idea-lead">${escapeHtml(idea.blurb)}</p><p class="import-count" aria-live="polite">${escapeHtml(count)}</p>`;
  }

  function renderReview() {
    if (!review) return;
    if (deps.shapeReview && !review.profileShaped) {
      const shaped = deps.shapeReview(review);
      review = shaped.review || review;
      if (shaped.note) setStatus(shaped.note);
    }
    const count = acceptedCount();
    const ordered = orderReviewItems(review.items);
    const foundCards = [];
    const missingCards = [];
    for (const item of ordered) {
        const kicker = review.idea && item.raw ? `<p class="import-kicker">${escapeHtml(item.raw)}</p>` : "";
        if (item.status === "missing" || !item.choices?.length) {
          missingCards.push(`<li class="import-tile import-missing" data-key="${escapeHtml(item.key)}">
            ${kicker}
            <h3>${escapeHtml(item.raw || item.name)}</h3>
            <p class="import-note">${/\b(?:kotex|tampax|always|head\s*&?\s*shoulders|shampoo|conditioner|deodorant|toothpaste|lotion)\b/i.test(`${item.raw || ""} ${item.name || ""}`) ? "Not in this grocery catalog. Skip it or add it as your own item." : "Not on the shelf."}</p>
            <div class="import-tools">
              <button type="button" class="ghost" data-custom="${escapeHtml(item.key)}">Add as your own item</button>
              <button type="button" class="ghost" data-search="${escapeHtml(item.key)}">Search for it</button>
              <button type="button" class="text-btn" data-skip="${escapeHtml(item.key)}">Skip</button>
              <button type="button" class="text-btn" data-remove="${escapeHtml(item.key)}" aria-label="Remove ${escapeHtml(item.raw || item.name || "item")}">×</button>
            </div>
            ${catalogSearchMarkup(item, escapeHtml)}
          </li>`);
          continue;
        }
        const product = choiceProduct(item);
        const title = reviewProductTitle(product, item.raw || item.name);
        const brand = product?.brand && !String(title).toLowerCase().includes(String(product.brand).toLowerCase()) ? product.brand : "";
        const image = product?.imageUrls?.[0] || "";
        const sizeButtons = sizesForFlavor(product)
          .map((variant) => {
            const label = sizeName(variant);
            if (!label) return "";
            const on = variant.id === item.selectedId;
            return `<button type="button" class="ghost import-size" aria-pressed="${on}" data-size="${escapeHtml(item.key)}" data-id="${escapeHtml(variant.id)}">${escapeHtml(label)}</button>`;
          })
          .filter(Boolean);
        const sizes =
          sizeButtons.length > 1
            ? `<div class="import-size-row" role="group" aria-label="Size">${sizeButtons.join("")}</div>`
            : "";
        const alts =
          item.openAlts && item.choices.length > 1
            ? `<div class="import-choice-row" role="radiogroup" aria-label="Choices for ${escapeHtml(item.raw || item.name)}">${item.choices
                .map((choice) => {
                  const name = choice.product?.familyName || choice.product?.name || "Item";
                  const on = choice.product?.id === item.selectedId;
                  return `<button type="button" class="ghost import-choice" role="radio" aria-checked="${on}" data-choice="${escapeHtml(item.key)}" data-id="${escapeHtml(choice.product?.id || "")}">${escapeHtml(name)}</button>`;
                })
                .join("")}</div>`
            : "";
        const listed = Boolean(deps.isOnList?.(product, item.raw || item.name || title));
        const flag = listed
          ? `<p class="match-flag" data-already-on-list>Already on your list</p>`
          : item.lowConfidence
            ? `<p class="match-flag">Check this match</p>`
            : "";
        const change =
          item.choices.length > 1
            ? `<button type="button" class="text-btn import-change" data-change="${escapeHtml(item.key)}">${item.openAlts ? "Hide choices" : "Change"}</button>`
            : item.status !== "missing"
              ? `<button type="button" class="text-btn import-change" data-search="${escapeHtml(item.key)}">Change</button>`
              : "";
        foundCards.push(`<li class="import-tile" data-key="${escapeHtml(item.key)}">
          <div class="import-tile-head">
            ${productPhotoHtml(image, { resolve: media })}
            <div>
              ${kicker}
              ${brand ? `<p class="brand">${escapeHtml(brand)}</p>` : ""}
              <h3>${escapeHtml(title)}</h3>
              <button type="button" class="fav-star" data-fav-star="1" data-fav-name="${escapeHtml(title)}" data-fav-brand="${escapeHtml(brand || "")}" data-fav-id="${escapeHtml(product?.id || "")}" aria-label="Favorite ${escapeHtml(title)}">★</button>
              ${flag}
              ${item.shelfNote ? `<p class="import-note">${escapeHtml(item.shelfNote)}</p>` : ""}
            </div>
          </div>
          ${alts}
          ${sizes}
          <div class="import-entry-row">
            <label class="import-check"><input type="checkbox" data-accept="${escapeHtml(item.key)}" ${item.accepted ? "checked" : ""} /> Add</label>
            <div class="import-stepper">
              <button type="button" data-qty="${escapeHtml(item.key)}" data-delta="-1" aria-label="Decrease ${escapeHtml(title)}">−</button>
              <output>${item.quantity}</output>
              <button type="button" data-qty="${escapeHtml(item.key)}" data-delta="1" aria-label="Increase ${escapeHtml(title)}">+</button>
            </div>
            ${change}
            <button type="button" class="text-btn import-remove" data-remove="${escapeHtml(item.key)}" aria-label="Remove ${escapeHtml(title)}">Remove</button>
          </div>
        </li>`);
    }
    const missing = missingCards.length;
    const missingNote = missing > 1 ? `<p class="import-missing-note">${missing} items need a pick. Search or skip each one.</p>` : missing === 1 ? `<p class="import-missing-note">1 item needs a pick. Search or skip it.</p>` : "";
    const foundHtml = foundCards.join("");
    const missingHtml = missingCards.join("");
    reviewHeading();
    reviewHost.innerHTML = `
      <div class="import-review-scroll">
      ${reviewLead()}
      ${foundHtml ? `<ul class="import-review">${foundHtml}</ul>` : ""}
      ${missingNote}
      ${missingHtml ? `<ul class="import-review">${missingHtml}</ul>` : ""}
      </div>
      <label class="import-save"><input type="checkbox" id="import-save" /> <span>Remember these for my next trip</span></label>
      <div class="import-review-actions">
        <button type="button" class="ghost" id="import-back">Back</button>
        <button type="button" class="primary" id="import-accept" ${count ? "" : "disabled"}>${escapeHtml(acceptLabel(count))}</button>
      </div>`;
    show("review");
  }

  async function runText(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) {
      setStatus("Paste a list first.", "error");
      return;
    }
    setStatus("Matching what you already buy…", "busy");
    setImportBusy(true);
    try {
      review = prepareReview(await post("/api/import/text", { text: trimmed }));
      const found = review?.found ?? 0;
      const total = review?.total ?? 0;
      setStatus(total ? `Found ${found} of ${total}.` : "Done.", "done");
      renderReview();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Something went wrong reading that. Paste the list instead.", "error");
      show("home");
    } finally {
      setImportBusy(false);
    }
  }

  async function runPdf(file) {
    setStatus("Reading the PDF…", "busy");
    setImportBusy(true);
    show("home");
    try {
      const pdfBase64 = await blobToBase64(file);
      const analysis = await post("/api/import/pdf", { pdfBase64 });
      const lines = Array.isArray(analysis?.lines) ? analysis.lines : [];
      const text = lines
        .map((line) => [line.quantity > 1 ? line.quantity : "", line.brand, line.name].filter(Boolean).join(" "))
        .filter(Boolean)
        .join("\n");
      if (!text.trim()) {
        setStatus(analysis?.error || "Couldn't read that PDF. Try a screenshot, or paste the list.", "error");
        return;
      }
      setStatus("Matching what you already buy…", "busy");
      review = prepareReview(await post("/api/import/text", { text }));
      const found = review?.found ?? 0;
      const total = review?.total ?? review?.items?.length ?? 0;
      setStatus(total ? `Found ${found} of ${total}.` : "Done.", "done");
      renderReview();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn't read that PDF. Try a screenshot, or paste the list.", "error");
      show("home");
    } finally {
      setImportBusy(false);
    }
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const value = String(reader.result || "");
        resolve(value.includes(",") ? value.slice(value.indexOf(",") + 1) : value);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function runPhoto(file) {
    if (!file) {
      setStatus("Choose a photo first.", "error");
      show("home");
      return;
    }
    setStatus("Reading the photo…", "busy");
    setImportBusy(true);
    show("home");
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        /* keep going even if the sheet was dismissed by the picker */
      }
    }
    try {
      await loadStatus();
      const { imageBlobs } = await import("./receiptImages.js");
      const prepared = await imageBlobs(file);
      let merged = null;
      for (const blob of prepared) {
        if (blob.size > 4_000_000) {
          setStatus("That file is too large. Try a smaller screenshot or paste the text.", "error");
          show("home");
          return;
        }
        const imageBase64 = await blobToBase64(blob);
        const part = await post("/api/import/photo", { imageBase64, mimeType: blob.type || "image/jpeg" });
        if (!merged) merged = part;
        else if (Array.isArray(part.items)) merged = prepareReview({ ...merged, items: [...(merged.items || []), ...part.items] });
      }
      review = prepareReview(merged);
      const found = review?.found ?? 0;
      const total = review?.total ?? review?.items?.length ?? 0;
      if (!total) {
        review = null;
        setStatus("No grocery items in that photo. Try a receipt, a shopping list, or paste the text.", "error");
        show("home");
        return;
      }
      setStatus(`Found ${found} of ${total}.`, "done");
      renderReview();
    } catch (error) {
      review = null;
      const message = error instanceof Error ? error.message : "";
      setStatus(message || "That photo didn't open. Try a screenshot, or paste the text.", "error");
      show("home");
    } finally {
      setImportBusy(false);
    }
  }

  async function runFile(file) {
    if (!file) {
      setStatus("Nothing was selected.", "error");
      show("home");
      return;
    }
    const name = String(file.name || "").toLowerCase();
    const type = String(file.type || "").toLowerCase();
    if (type === "application/pdf" || name.endsWith(".pdf")) return runPdf(file);
    if (type.startsWith("image/")) return runPhoto(file);
    if (type.startsWith("audio/") || type.startsWith("video/")) return runAudioBlob(file);
    let text = "";
    try {
      text = await file.text();
    } catch {
      setStatus("That file didn't open. Try a PDF, a photo, or paste the list.", "error");
      show("home");
      return;
    }
    if (!String(text || "").trim() || type === "application/octet-stream") {
      setStatus("Couldn't read that file. Try a PDF, a photo, or paste the list.", "error");
      show("home");
      return;
    }
    return runText(text);
  }

  function showTranscript(text) {
    $("import-heard").value = text || "";
    syncFindButtons();
    show("transcript");
    setStatus(text ? "" : "We didn't catch any words. Type them here, or paste the list.");
    $("import-heard").focus();
  }

  async function runAudioBlob(blob, seconds) {
    if (!status.speech) {
      setStatus("Voice import isn't switched on yet. Type or paste your list instead.", "error");
      show("home");
      return;
    }
    if (blob.size > 8_000_000) {
      setStatus("That recording is too long. Keep it under a minute and a half, or paste the list.", "error");
      return;
    }
    setStatus("Hearing your list…");
    try {
      const audioBase64 = await blobToBase64(blob);
      const body = await post("/api/import/audio", {
        audioBase64,
        mimeType: blob.type || "audio/webm",
        durationSec: seconds || undefined,
      });
      setStatus("");
      showTranscript(body.transcript || "");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "That recording didn't open. Try again, or paste the list.", "error");
      show("home");
    }
  }

  function nativePlugin() {
    const plugin = window.Capacitor?.Plugins?.SpeechRecognition;
    if (!plugin?.start || window.Capacitor?.isNativePlatform?.() !== true) return null;
    return plugin;
  }

  function webRecognizer() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    return Ctor ? new Ctor() : null;
  }

  function withMicTimeout(promise, ms) {
    let timer = 0;
    return Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = window.setTimeout(() => reject(new Error("mic-timeout")), ms);
      }),
    ]).finally(() => window.clearTimeout(timer));
  }

  async function startRecording() {
    setStatus("Starting the microphone…", "busy");
    const plugin = nativePlugin();
    if (plugin) {
      try {
        const perm = await plugin.requestPermissions();
        const state = perm?.speechRecognition || perm?.microphone;
        if (state === "denied") {
          setStatus("The microphone is off. You can allow it in your phone settings, or paste the list instead.", "error");
          return;
        }
        let heard = "";
        const silence = createSilenceWatch({
          onSilence: () => {
            void stopRecording(false);
          },
        });
        const listener = await plugin.addListener?.("partialResults", (event) => {
          heard = event?.matches?.[0] || heard;
          const live = $("import-live");
          if (live) live.textContent = heard;
          syncFindButtons();
          if (heard.trim()) silence.heard();
        });
        await plugin.start({ language: "en-US", partialResults: true, maxResults: 1, popup: false });
        recording = {
          seconds: 0,
          async stop(cancel) {
            silence.stop();
            await plugin.stop?.().catch(() => undefined);
            await listener?.remove?.().catch(() => undefined);
            if (!cancel) await deliverSpoken(heard);
          },
        };
        show("listen");
        return;
      } catch {
        setStatus("The microphone is off. You can allow it in your phone settings, or paste the list instead.", "error");
        return;
      }
    }

    const serverFirst = preferServerSpeech(navigator);
    let recognizer = null;
    let heard = "";
    const silence = createSilenceWatch({
      onSilence: () => {
        void stopRecording(false);
      },
    });
    const live = $("import-live");
    if (live) live.textContent = "";
    if (!serverFirst) {
      const web = webRecognizer();
      if (web) {
        recognizer = web;
        recognizer.continuous = true;
        recognizer.interimResults = true;
        recognizer.lang = "en-US";
        recognizer.onresult = (event) => {
          let next = "";
          for (let i = 0; i < event.results.length; i += 1) {
            if (!event.results[i].isFinal) continue;
            next += `${event.results[i][0]?.transcript || ""} `;
          }
          next = next.replace(/\s+/g, " ").trim();
          if (!next) return;
          heard = next;
          if (live && !serverFirst) live.textContent = heard;
          syncFindButtons();
          silence.heard();
        };
        try {
          recognizer.start();
        } catch {
          recognizer = null;
        }
      }
    }

    let recorder = null;
    const canRecord = navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
    if ((status.speech || serverFirst) && canRecord) {
      let stream = null;
      try {
        stream = await withMicTimeout(navigator.mediaDevices.getUserMedia({ audio: true }), 8000);
        const mime = recorderMime((type) => MediaRecorder.isTypeSupported(type));
        const mediaRecorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        const chunks = [];
        mediaRecorder.ondataavailable = (event) => {
          if (event.data?.size) chunks.push(event.data);
        };
        mediaRecorder.start(250);
        recorder = { mediaRecorder, chunks, stream, mime: mediaRecorder.mimeType || mime || "audio/mp4" };
      } catch (error) {
        releaseMicrophone({ stream });
        if (!recognizer || serverFirst) {
          const denied = error && (error.name === "NotAllowedError" || error.name === "SecurityError");
          const timedOut = error instanceof Error && error.message === "mic-timeout";
          setStatus(
            denied
              ? "The microphone is off. You can allow it in your browser settings, or paste the list instead."
              : timedOut
                ? "The microphone didn't start. Try again, or paste the list."
                : "Voice import isn't switched on yet. Type or paste your list instead.",
            "error"
          );
          show("home");
          return;
        }
      }
    }

    if (serverFirst && !recorder) {
      setStatus("Voice import isn't switched on yet. Type or paste your list instead.", "error");
      show("home");
      return;
    }
    if (!recognizer && !recorder) {
      setStatus("Voice import isn't switched on yet. Type or paste your list instead.", "error");
      show("home");
      return;
    }

    const started = Date.now();
    const paintClock = () => {
      const clock = $("import-listen-clock");
      if (!clock) return;
      const seconds = Math.max(0, Math.round((Date.now() - started) / 1000));
      clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    };
    window.clearInterval(clockTimer);
    clockTimer = window.setInterval(paintClock, 250);
    paintClock();
    const session = {
      seconds: 0,
      async stop(cancel) {
        silence.stop();
        window.clearTimeout(stopTimer);
        window.clearInterval(clockTimer);
        try {
          recognizer?.stop?.();
        } catch {
          /* already stopped */
        }
        if (recorder) {
          const blob = await new Promise((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              resolve(new Blob(recorder.chunks, { type: recorder.mime }));
            };
            recorder.mediaRecorder.onstop = finish;
            try {
              recorder.mediaRecorder.requestData?.();
            } catch {
              /* no buffered chunk */
            }
            releaseMicrophone(recorder);
            window.setTimeout(finish, 800);
            if (recorder.mediaRecorder.state === "inactive") finish();
          });
          releaseMicrophone(recorder);
          session.seconds = Math.max(1, Math.round((Date.now() - started) / 1000));
          if (!cancel && blob.size > 0) {
            if (!status.speech) {
              setStatus("Voice import isn't switched on yet. Type or paste your list instead.", "error");
              show("home");
              return;
            }
            await runAudioBlob(blob, session.seconds);
            return;
          }
        }
        if (cancel) return;
        if (!serverFirst && heard.trim()) {
          await deliverSpoken(heard);
          return;
        }
        setStatus("We didn't catch that. Try again.", "error");
        show("listen");
      },
    };
    recording = session;
    show("listen");
    setStatus("");
    stopTimer = window.setTimeout(() => {
      void stopRecording(false);
    }, 60_000);
    window.setTimeout(() => {
      if (recording !== session) return;
      const spoke = Boolean(heard.trim()) || Boolean(recorder?.chunks?.some((chunk) => chunk?.size > 0));
      if (spoke) return;
      void stopRecording(false);
    }, 12_000);
  }

  async function stopRecording(cancel) {
    const current = recording;
    recording = null;
    window.clearTimeout(stopTimer);
    window.clearInterval(clockTimer);
    if (current) await current.stop(cancel);
  }

  dialog.addEventListener("close", () => {
    void stopRecording(true);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void stopRecording(true);
  });
  window.addEventListener("pagehide", () => {
    void stopRecording(true);
  });
  $("import-close")?.addEventListener("click", close);
  function openSearchField() {
    if (!review || reviewHost.hidden) return null;
    const active = document.activeElement;
    if (active instanceof HTMLInputElement && active.matches("[data-search-query]") && reviewHost.contains(active)) return active;
    const marked = reviewHost.querySelector("[data-search-query][data-active-search]");
    if (marked instanceof HTMLInputElement) return marked;
    const open = reviewHost.querySelector("[data-search-query]");
    return open instanceof HTMLInputElement ? open : null;
  }

  function submitCatalogSearch(field) {
    if (!(field instanceof HTMLInputElement) || !review) return;
    const item = review.items.find((row) => row.key === field.getAttribute("data-search-query"));
    if (!item) return;
    const now = Date.now();
    const query = field.value;
    if (item._searchStamp && item._searchQuery === query && now - item._searchStamp < 400) return;
    item._searchStamp = now;
    item._searchQuery = query;
    item.searchQuery = query;
    void searchItem(item, query);
  }

  $("import-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const field = openSearchField();
    if (field) {
      submitCatalogSearch(field);
      return;
    }
    void runText($("import-paste").value);
  });
  reviewHost.addEventListener("focusin", (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement) || !field.matches("[data-search-query]")) return;
    reviewHost.querySelectorAll("[data-search-query]").forEach((input) => input.removeAttribute("data-active-search"));
    field.setAttribute("data-active-search", "1");
  });
  reviewHost.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    const field = event.target;
    if (!(field instanceof HTMLInputElement) || !field.matches("[data-search-query]")) return;
    event.preventDefault();
    event.stopPropagation();
    submitCatalogSearch(field);
  });
  reviewHost.addEventListener("search", (event) => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement) || !field.matches("[data-search-query]")) return;
    event.preventDefault();
    submitCatalogSearch(field);
  });
  $("import-mic")?.addEventListener("click", () => void startRecording());
  $("import-stop")?.addEventListener("click", () => void stopRecording(false));
  $("import-again")?.addEventListener("click", async () => {
    await stopRecording(true);
    setStatus("");
    void startRecording();
  });
  $("import-paste")?.addEventListener("input", syncFindButtons);
  $("import-heard")?.addEventListener("input", syncFindButtons);
  $("import-heard-go")?.addEventListener("click", () => void runText($("import-heard").value));
  $("import-listen-go")?.addEventListener("click", () => {
    const text = String($("import-live")?.textContent || $("import-heard")?.value || "").trim();
    if (text) void runText(text);
  });
  let pickingFile = false;
  function openPicker(input) {
    if (!(input instanceof HTMLInputElement)) return;
    pickingFile = true;
    dialog.dataset.picking = "1";
    try {
      input.click();
    } catch {
      pickingFile = false;
      delete dialog.dataset.picking;
      setStatus("Couldn't open the file picker. Try again, or paste the list.", "error");
    }
  }
  function finishPick() {
    pickingFile = false;
    delete dialog.dataset.picking;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        /* the sheet may already be open */
      }
    }
  }
  $("import-photo")?.addEventListener("click", () => {
    lastPicker = "photo";
    openPicker($("import-photo-input"));
  });
  $("import-file")?.addEventListener("click", () => {
    lastPicker = "file";
    openPicker($("import-file-input"));
  });
  $("import-photo-input")?.addEventListener("cancel", () => {
    finishPick();
    setStatus("No photo was selected.", "error");
  });
  $("import-file-input")?.addEventListener("cancel", () => {
    finishPick();
    setStatus("No file was selected.", "error");
  });
  $("import-photo-input")?.addEventListener("change", () => {
    const files = [...($("import-photo-input").files || [])].slice(0, 4);
    const extra = ($("import-photo-input").files?.length || 0) - files.length;
    $("import-photo-input").value = "";
    finishPick();
    if (!files.length) {
      setStatus("No photo was selected. Try again, or paste the order text.", "error");
      return;
    }
    setPhotoCap(extra > 0 ? `Using the first 4 photos. ${extra} more were left out.` : "");
    setStatus(files.length === 1 ? "Reading the photo…" : `Reading ${files.length} photos…`, "busy");
    for (const file of files) void runPhoto(file);
  });
  $("import-file-input")?.addEventListener("change", () => {
    const file = $("import-file-input").files?.[0];
    $("import-file-input").value = "";
    finishPick();
    if (!file) {
      setStatus("No file was selected. Try a PDF, a screenshot, or paste the list.", "error");
      return;
    }
    setStatus("Reading that file…", "busy");
    void runFile(file);
  });
  $("import-link-toggle")?.addEventListener("click", () => {
    $("import-link-row").hidden = !$("import-link-row").hidden;
  });
  $("import-link-go")?.addEventListener("click", async () => {
    setStatus("Reading that link…");
    try {
      review = prepareReview(await post("/api/import/link", { url: $("import-link").value }));
      setStatus("");
      renderReview();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "That link can't be read from here. Paste the list or send a screenshot instead.", "error");
    }
  });
  $("import-barcode-go")?.addEventListener("click", () => void runBarcodeLookup($("import-barcode-upc")?.value));
  $("import-barcode-upc")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    void runBarcodeLookup($("import-barcode-upc")?.value);
  });
  $("import-barcode-scan")?.addEventListener("click", () => void startBarcodeScan());
  $("import-barcode-results")?.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-barcode-add]") : null;
    if (!button) return;
    const id = button.getAttribute("data-barcode-add") || "";
    const product = barcodeHits.find((row) => row.id === id);
    if (!product?.id) return;
    deps.addProduct(product, 1, { quiet: true });
    toast(`Added ${product.familyName || product.name || "that item"}.`);
    setBarcodeStatus("Added to your trip.");
  });
  $("import-ask-go")?.addEventListener("click", async () => {
    if (!status.ask) {
      setStatus("Suggestions aren't switched on yet. You can still paste or speak a list.", "error");
      return;
    }
    setStatus("Thinking of a list…");
    try {
      const constraints = deps.askConstraints ? deps.askConstraints() : null;
      const goal = $("import-goal").value;
      review = prepareReview(await post("/api/import/ask", constraints ? { goal, constraints } : { goal }));
      setStatus("");
      renderReview();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "We couldn't make a list from that. Try a shorter goal, like taco night for 6.", "error");
    }
  });

  reviewHost.addEventListener("click", (event) => {
    const link = event.target instanceof Element ? event.target.closest("[data-search-stores]") : null;
    if (link instanceof HTMLAnchorElement) {
      event.preventDefault();
      deps.persistList?.();
      window.open(link.href, "_blank", "noopener");
      return;
    }
    const origin = event.target instanceof Element ? event.target : event.target?.parentElement;
    const target = origin?.closest?.("button, [data-pick-search]");
    if (!target || !review) return;
    if (target.dataset.importUndo) {
      restoreDropped();
      return;
    }
    const key =
      target.dataset.accept ||
      target.dataset.qty ||
      target.dataset.choice ||
      target.dataset.size ||
      target.dataset.search ||
      target.dataset.searchGo ||
      target.dataset.custom ||
      target.dataset.customAdd ||
      target.dataset.skip ||
      target.dataset.remove ||
      target.dataset.pickSearch ||
      target.dataset.change;
    const item = review.items.find((row) => row.key === key);
    if (target.hasAttribute("data-add-diets")) {
      deps.onAddDiets?.();
      return;
    }
    if (target.id === "import-back") {
      show("home");
      return;
    }
    if (target.id === "import-accept") {
      acceptAll();
      return;
    }
    if (!item) return;
    if (target.dataset.change) {
      item.openAlts = !item.openAlts;
      renderReview();
      return;
    }
    if (target.dataset.qty) {
      item.quantity = Math.min(99, Math.max(1, item.quantity + Number(target.dataset.delta || 0)));
      renderReview();
      return;
    }
    if (target.dataset.choice) {
      item.selectedId = target.dataset.id;
      item.accepted = true;
      renderReview();
      return;
    }
    if (target.dataset.size) {
      const product = choiceProduct(item);
      const variant = product?.variants?.find((row) => row.id === target.dataset.id);
      if (variant) {
        const familyName = product.familyName;
        const flavors = product.flavors;
        const variants = product.variants;
        const next = { ...product, ...variant, familyName, flavors, variants, catalogName: variant.name || product.catalogName };
        const choice = item.choices.find((row) => row.product?.id === item.selectedId) || item.choices[0];
        if (choice) choice.product = next;
        item.selectedId = variant.id;
        item.accepted = true;
      }
      renderReview();
      return;
    }
    if (target.dataset.skip || target.dataset.remove) {
      dropItem(item);
      return;
    }
    if (target.dataset.search) {
      item.searchOpen = true;
      item.searchQuery = item.searchQuery || item.raw || item.name || "";
      renderReview();
      reviewHost.querySelector(`[data-search-query="${CSS.escape(item.key)}"]`)?.focus();
      return;
    }
    if (target.dataset.searchGo) {
      const field = reviewHost.querySelector(`[data-search-query="${CSS.escape(item.key)}"]`);
      item.searchQuery = field instanceof HTMLInputElement ? field.value : item.searchQuery;
      void searchItem(item, item.searchQuery);
      return;
    }
    if (target.dataset.custom || target.dataset.customAdd) {
      const product = customCatalogProduct(item.searchQuery || item.raw || item.name);
      item.choices = [{ product, score: 1 }];
      item.selectedId = product.id;
      item.accepted = true;
      item.status = "matched";
      item.custom = true;
      item.searchState = "";
      review.found = review.items.filter((row) => row.status !== "missing").length;
      renderReview();
      return;
    }
    if (target.dataset.pickSearch) {
      const hit = (item.searchHits || []).find((row) => row.id === target.dataset.id);
      if (hit) void pickSearch(item, hit);
    }
  });

  reviewHost.addEventListener("change", (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.dataset.accept || !review) return;
    const item = review.items.find((row) => row.key === input.dataset.accept);
    if (!item) return;
    item.accepted = input.checked;
    const button = $("import-accept");
    if (button) {
      const count = acceptedCount();
      button.textContent = acceptLabel(count);
      button.disabled = count === 0;
    }
  });

  let droppedReview = null;
  function restoreDropped() {
    if (!droppedReview || !review) return;
    review.items = droppedReview.items;
    review.total = droppedReview.total;
    review.found = droppedReview.found;
    droppedReview = null;
    renderReview();
  }
  function dropItem(item) {
    droppedReview = {
      items: (review.items || []).slice(),
      total: review.total,
      found: review.found,
    };
    review.items = (review.items || []).filter((row) => row.key !== item.key);
    review.total = review.items.length;
    review.found = review.items.filter((row) => row.status !== "missing").length;
    if (!review.items.length) setStatus("Nothing left to add.", "error");
    renderReview();
    const name = item.raw || item.name || "that item";
    reviewHost.insertAdjacentHTML(
      "afterbegin",
      `<p class="import-undo" role="status">Removed ${escapeHtml(name)}. <button type="button" data-import-undo="1">Undo</button></p>`
    );
    window.setTimeout(() => reviewHost.querySelector(".import-undo")?.remove(), 4500);
  }

  async function searchItem(item, query) {
    const q = String(query || item.searchQuery || item.raw || item.name || "").trim();
    item.searchOpen = true;
    if (!q) {
      item.searchState = "empty";
      item.searchHits = [];
      item.searchQuery = "";
      renderReview();
      return;
    }
    item.searchQuery = q;
    const previous = Array.isArray(item.searchHits) ? item.searchHits.slice() : [];
    item.searchState = previous.length ? "results" : "loading";
    const stamp = Date.now();
    item._searchRun = stamp;
    renderReview();
    try {
      let saved = "";
      try {
        saved = localStorage.getItem("gg-zip") || "";
      } catch {
        saved = "";
      }
      const priced = withServiceZip(`/api/catalog/suggest?q=${encodeURIComponent(q)}`, saved);
      if (!priced) {
        if (item._searchRun !== stamp) return;
        item.searchState = "empty";
        item.searchHits = [];
        renderReview();
        return;
      }
      if (typeof deps.fetchBrowse !== "function") throw new Error("queue");
      const response = await deps.fetchBrowse(apiUrl(priced));
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "search failed");
      if (item._searchRun !== stamp) return;
      const rows = Array.isArray(body) ? body : body.suggestions || [];
      item.searchHits = rows.slice(0, 8).map((hit) => ({
        id: hit.id,
        name: hit.name,
        sizeLabel: hit.sizeLabel && !String(hit.sizeLabel).includes("$") ? hit.sizeLabel : "",
      }));
      item.searchState = item.searchHits.length ? "results" : "empty";
      renderReview();
    } catch {
      if (item._searchRun !== stamp) return;
      item.searchHits = previous;
      item.searchState = "busy";
      renderReview();
    }
  }

  async function pickSearch(item, hit) {
    try {
      let saved = "";
      try {
        saved = localStorage.getItem("gg-zip") || "";
      } catch {
        saved = "";
      }
      const priced = withServiceZip(`/api/catalog/products/${encodeURIComponent(hit.id)}`, saved);
      const response = priced ? await fetch(apiUrl(priced)) : null;
      const body = response ? await response.json() : {};
      const product = body.product || { id: hit.id, name: hit.name, familyName: hit.name, brand: "" };
      product.familyName = product.familyName || hit.name;
      item.choices = [{ product, score: 1 }];
      item.selectedId = product.id;
      item.accepted = true;
      item.status = "matched";
      review.found = review.items.filter((row) => row.status !== "missing").length;
      renderReview();
    } catch {
      setStatus("That item didn't load. Try again.", "error");
    }
  }

  function acceptAll() {
    const chosen = (review?.items || []).filter((item) => item.accepted && choiceProduct(item));
    if (!chosen.length) return;
    const pending = [];
    for (const item of chosen) {
      const product = choiceProduct(item);
      const prepared = deps.prepareAdd ? deps.prepareAdd(item, product) : { product, options: { quiet: true } };
      if (!prepared?.product?.id) continue;
      pending.push({ productId: prepared.product.id, quantity: item.quantity, product: prepared.product, options: prepared.options || {} });
    }
    const addedCount = chosen.length;
    const byId = new Map();
    for (const row of pending) {
      const have = byId.get(row.productId);
      if (have) have.quantity += Math.max(1, Math.floor(Number(row.quantity) || 1));
      else byId.set(row.productId, { ...row, quantity: Math.max(1, Math.floor(Number(row.quantity) || 1)) });
    }
    for (const row of byId.values()) {
      deps.addProduct(row.product, Math.max(1, Math.min(99, row.quantity)), { quiet: true, ...row.options });
    }
    if (!addedCount) {
      toast("Those items don't fit your taste profile.");
      close();
      return;
    }
    if ($("import-save")?.checked && deps.remember) {
      deps.remember(
        chosen.map((item) => {
          const product = choiceProduct(item);
          return {
            name: product.familyName || product.catalogName || product.name,
            brand: product.brand,
            catalogId: product.id,
            quantity: item.quantity,
          };
        })
      );
    }
    toast(addedLabel(addedCount));
    if (typeof deps.holdForReceiptSheet === "function" && deps.holdForReceiptSheet()) return;
    close();
  }

  async function consumeShare() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("import") !== "shared" || !("caches" in window)) return;
    const cache = await caches.open("gg-import-share");
    const manifestResponse = await cache.match("/import-share-cache/manifest");
    if (!manifestResponse) return;
    const data = await manifestResponse.json().catch(() => ({}));
    await cache.delete("/import-share-cache/manifest");
    const files = [];
    for (const file of data.files || []) {
      const stored = await cache.match(`/import-share-cache/${file.id}`);
      await cache.delete(`/import-share-cache/${file.id}`);
      if (!stored) continue;
      const blob = await stored.blob();
      files.push(new File([blob], file.name || "list", { type: file.type || blob.type }));
    }
    params.delete("import");
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
    window.history.replaceState({}, "", next);
    open("home");
    if (files[0]) await runFile(files[0]);
    else if (data.url) {
      $("import-link").value = data.url;
      $("import-link-row").hidden = false;
      $("import-link-go").click();
    } else if (data.text || data.title) {
      $("import-paste").value = [data.title, data.text].filter(Boolean).join("\n");
      await runText($("import-paste").value);
    }
  }

  paintEntry();
  paintEmpty();
  paintOnboarding();
  syncOnboarding();
  const empty = document.getElementById("list-empty");
  if (empty) new MutationObserver(() => paintEmpty()).observe(empty, { childList: true, attributes: true, subtree: true });
  const progress = document.getElementById("onboard-progress");
  if (progress) new MutationObserver(syncOnboarding).observe(progress, { childList: true, characterData: true, subtree: true });
  document.addEventListener("gg-beta-unlocked", () => {
    status = { photo: false, speech: false, ask: false };
    void loadStatus();
  });
  void loadStatus();
  void consumeShare();
  return {
    open,
    find,
    speak,
    stopListening() {
      void stopRecording(true);
    },
  };
}

import { useState } from "preact/hooks";
import { api, fileToBase64 } from "../lib/api";
import { addNamedItem } from "../lib/list";
import type { ImportReviewItem, ListItem } from "../lib/types";
import { replaceList, showToast, useAppState } from "../state/store";

type ImportResult = {
  items?: ImportReviewItem[];
  error?: string;
};

export function ImportPanel() {
  const { zip, list } = useAppState();
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  function applyItems(items: ImportReviewItem[]) {
    let next: ListItem[] = list;
    for (const item of items) {
      if (!item?.name) continue;
      next = addNamedItem(next, item.name, {
        quantity: item.quantity || 1,
        brand: item.brand,
        sizeLabel: item.size,
        upc: item.upc,
      });
    }
    replaceList(next);
    showToast(`Added ${items.length} item${items.length === 1 ? "" : "s"}`);
  }

  async function readText() {
    if (!paste.trim()) return;
    setBusy(true);
    setStatus("Reading order text…");
    try {
      const result = await api<ImportResult>("/api/import/text", {
        method: "POST",
        body: JSON.stringify({ text: paste, zipCode: zip }),
      });
      applyItems(result.items || []);
      setPaste("");
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not read that order text.");
    } finally {
      setBusy(false);
    }
  }

  async function readFile(file: File) {
    setBusy(true);
    setStatus("Reading digital order history…");
    try {
      const base64 = await fileToBase64(file);
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const result = isPdf
        ? await api<ImportResult>("/api/import/pdf", {
            method: "POST",
            body: JSON.stringify({ pdfBase64: base64, zipCode: zip }),
          })
        : await api<ImportResult>("/api/import/photo", {
            method: "POST",
            body: JSON.stringify({ imageBase64: base64, mimeType: file.type || "image/jpeg", zipCode: zip }),
          });
      const items = result.items || [];
      if (!items.length) throw new Error("No grocery items were found in that file.");
      applyItems(items);
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section class="card">
      <h2>Import digital order history</h2>
      <p class="note">Use a screenshot or PDF from digital order history. Paper store receipts are a poor source.</p>
      <div class="stack">
        <label class="secondary" style={{ display: "grid", placeItems: "center" }}>
          Choose screenshot or PDF
          <input
            type="file"
            accept="image/*,application/pdf"
            hidden
            disabled={busy}
            onChange={(event) => {
              const file = (event.currentTarget as HTMLInputElement).files?.[0];
              if (file) void readFile(file);
              event.currentTarget.value = "";
            }}
          />
        </label>
        <textarea
          class="field"
          rows={3}
          placeholder="Or paste order text"
          value={paste}
          onInput={(event) => setPaste((event.currentTarget as HTMLTextAreaElement).value)}
        />
        <button type="button" class="primary" disabled={busy || !paste.trim()} onClick={() => void readText()}>
          Add pasted items
        </button>
        {status ? <p class="note">{status}</p> : null}
      </div>
    </section>
  );
}

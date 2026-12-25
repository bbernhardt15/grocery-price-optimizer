import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { ProductRow, ProductSkeleton } from "../components/ProductRow";
import { MicIcon, PasteIcon, ScanIcon } from "../components/Icons";
import { api } from "../lib/api";
import { parsePastedList } from "../lib/list";
import type { BrowseItem, BrowsePage, Department } from "../lib/types";
import { addName, addProduct, changeQty, showToast, useAppState } from "../state/store";

const deptCache = new Map<string, BrowsePage>();
let departmentsCache: Department[] | null = null;

function cacheKey(zip: string, department: string, query: string): string {
  return `${zip}|${department}|${query.trim().toLowerCase()}`;
}

export function Shop() {
  const { zip, list } = useAppState();
  const [departments, setDepartments] = useState<Department[]>(departmentsCache || []);
  const [department, setDepartment] = useState("all");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [page, setPage] = useState<BrowsePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const searchTimer = useRef<number>(0);

  useEffect(() => {
    if (departmentsCache) {
      setDepartments(departmentsCache);
      return;
    }
    void api<{ departments: Department[] }>("/api/catalog/departments")
      .then((result) => {
        departmentsCache = result.departments.filter((dept) => dept.id !== "other");
        setDepartments(departmentsCache);
      })
      .catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    const key = cacheKey(zip, department, query);
    const cached = deptCache.get(key);
    if (cached) {
      setPage(cached);
      setLoading(false);
      setError("");
    } else {
      setPage(null);
      setLoading(true);
    }
    let cancelled = false;
    const params = new URLSearchParams({ zip, limit: "24", sort: query ? "relevance" : "relevance" });
    if (department !== "all") params.set("department", department);
    if (query.trim()) params.set("q", query.trim());
    void api<BrowsePage>(`/api/catalog/browse?${params}`)
      .then((result) => {
        if (cancelled) return;
        deptCache.set(key, result);
        setPage(result);
        setError("");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (!cached) setError(err instanceof Error ? err.message : "Could not load this aisle.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [zip, department, query]);

  const qtyById = useMemo(() => {
    const map = new Map<string, { id: string; quantity: number }>();
    for (const item of list) {
      if (item.catalogId) map.set(item.catalogId, { id: item.id, quantity: item.quantity });
    }
    return map;
  }, [list]);

  function onSearchInput(value: string) {
    setDraft(value);
    window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(() => setQuery(value), 180);
  }

  async function listen() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      showToast("Voice search is not available in this browser.");
      return;
    }
    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript || "";
      setDraft(said);
      setQuery(said);
    };
    recognition.start();
  }

  async function scan() {
    const typed = window.prompt("Enter a UPC or barcode");
    if (!typed) return;
    try {
      const result = await api<{ products: BrowseItem[] }>(`/api/catalog/barcode?zip=${zip}&upc=${encodeURIComponent(typed)}`);
      const product = result.products[0];
      if (!product) {
        showToast("No catalog match for that barcode.");
        return;
      }
      addProduct(product);
      showToast(`Added ${product.name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Barcode lookup failed.");
    }
  }

  function pasteList() {
    const text = window.prompt("Paste a grocery list");
    if (!text) return;
    const lines = parsePastedList(text);
    for (const line of lines) addName(line);
    showToast(`Added ${lines.length} item${lines.length === 1 ? "" : "s"}`);
  }

  const items = page?.items || [];
  const showSkeleton = loading && items.length === 0;

  return (
    <section class="screen" data-screen="shop">
      <div class="search">
        <input
          value={draft}
          placeholder="Search the catalog"
          aria-label="Search the catalog"
          onInput={(event) => onSearchInput((event.currentTarget as HTMLInputElement).value)}
        />
        <button type="button" class="icon-btn" aria-label="Voice search" onClick={() => void listen()}>
          <MicIcon />
        </button>
        <button type="button" class="icon-btn" aria-label="Scan barcode" onClick={() => void scan()}>
          <ScanIcon />
        </button>
        <button type="button" class="icon-btn" aria-label="Paste a list" onClick={pasteList}>
          <PasteIcon />
        </button>
      </div>
      <div class="chips" role="toolbar" aria-label="Departments">
        <button type="button" class="chip" aria-pressed={department === "all"} onClick={() => setDepartment("all")}>
          All
        </button>
        {departments.map((dept) => (
          <button
            key={dept.id}
            type="button"
            class="chip"
            aria-pressed={department === dept.id}
            onClick={() => setDepartment(dept.id)}
          >
            {dept.name}
          </button>
        ))}
      </div>
      <p class="note">Prices are estimates, before tax. Not a receipt.</p>
      {error ? <p class="warn-box">{error}</p> : null}
      <div class="rows" data-shop-rows>
        {showSkeleton
          ? Array.from({ length: 6 }, (_, index) => <ProductSkeleton key={index} />)
          : items.map((item) => {
              const current = qtyById.get(item.id);
              return (
                <ProductRow
                  key={item.id}
                  item={item}
                  quantity={current?.quantity || 0}
                  onAdd={() => addProduct(item)}
                  onQty={(quantity) => {
                    if (!current && quantity > 0) addProduct(item);
                    else if (current) changeQty(current.id, quantity);
                  }}
                />
              );
            })}
        {!showSkeleton && items.length === 0 ? <p class="empty">No items in this aisle yet.</p> : null}
      </div>
    </section>
  );
}

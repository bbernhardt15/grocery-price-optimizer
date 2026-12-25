import { useState } from "preact/hooks";
import { ImportPanel } from "../components/ImportPanel";
import { groupByAisle } from "../lib/list";
import { changeQty, checkItem, replaceList, useAppState } from "../state/store";

export function ListScreen() {
  const { list } = useAppState();
  const [draft, setDraft] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const groups = groupByAisle(list);

  function quickAdd() {
    const name = draft.trim();
    if (!name) return;
    const next = [
      ...list,
      {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        quantity: 1,
        checked: false,
        departmentName: "Other",
      },
    ];
    replaceList(next);
    setDraft("");
  }

  return (
    <section class="screen" data-screen="list">
      <h1>List</h1>
      <div class="search">
        <input
          value={draft}
          placeholder="Quick add an item"
          aria-label="Quick add an item"
          onInput={(event) => setDraft((event.currentTarget as HTMLInputElement).value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") quickAdd();
          }}
        />
        <button type="button" class="primary" onClick={quickAdd}>
          Add
        </button>
      </div>
      {list.length === 0 ? <p class="empty">Your list is empty. Add items from Shop or type one above.</p> : null}
      {groups.map((group) => (
        <div key={group.aisle}>
          <p class="aisle-label">{group.aisle}</p>
          <div class="rows">
            {group.items.map((item) => (
              <article class={`row ${item.checked ? "checked" : ""}`} key={item.id}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <input
                    class="check"
                    type="checkbox"
                    checked={item.checked}
                    aria-label={`Check off ${item.name}`}
                    onChange={() => checkItem(item.id)}
                  />
                  <div>
                    <h2 class="row-name">{item.name}</h2>
                    <p class="row-meta">{[item.brand, item.sizeLabel].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
                <div class="stepper">
                  <button type="button" class="ghost" aria-label={`Decrease ${item.name}`} onClick={() => changeQty(item.id, item.quantity - 1)}>
                    −
                  </button>
                  <span>{item.quantity}</span>
                  <button type="button" aria-label={`Increase ${item.name}`} onClick={() => changeQty(item.id, item.quantity + 1)}>
                    +
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      ))}
      {list.length > 0 ? (
        <div class="stack" style={{ marginTop: 16 }}>
          {confirmClear ? (
            <div class="card">
              <p>Clear every item on this list?</p>
              <div class="row-actions">
                <button type="button" class="danger" onClick={() => { replaceList([]); setConfirmClear(false); }}>
                  Clear list
                </button>
                <button type="button" class="secondary" onClick={() => setConfirmClear(false)}>
                  Keep list
                </button>
              </div>
            </div>
          ) : (
            <button type="button" class="secondary" onClick={() => setConfirmClear(true)}>
              Clear all
            </button>
          )}
        </div>
      ) : null}
      <div style={{ height: 16 }} />
      <ImportPanel />
    </section>
  );
}

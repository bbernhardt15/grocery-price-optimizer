/**
 * Phase 1 four-tab shell. Shop / Compare / In-store still use the existing
 * data-flow steps. List opens the shopping list. Account opens the menu.
 */

export function bindAppTabs({ openList, openDrawer, closeDrawer, showStep } = {}) {
  const bar = document.getElementById("step-bar");
  if (!bar) return;

  bar.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-tab]") : null;
    if (!(button instanceof HTMLElement)) return;
    const tab = button.getAttribute("data-tab");
    if (tab === "list") {
      event.preventDefault();
      event.stopPropagation();
      closeDrawer?.({ restoreFocus: false });
      document.body.dataset.tab = "list";
      openList?.(true);
      return;
    }
    if (tab === "account") {
      event.preventDefault();
      event.stopPropagation();
      openList?.(false);
      document.body.dataset.tab = "account";
      openDrawer?.();
      bar.querySelectorAll("[data-tab]").forEach((node) => {
        if (node.getAttribute("data-tab") === "account") node.setAttribute("aria-current", "page");
        else node.removeAttribute("aria-current");
      });
      return;
    }
    // Shop and Compare keep data-flow so the existing click handler can
    // gate Compare on needs-input and load the plan.
    document.body.dataset.tab = tab || "shop";
    closeDrawer?.({ restoreFocus: false });
    openList?.(false);
  });
}

export function syncListBadge(count) {
  const badge = document.getElementById("tab-list-badge");
  if (!badge) return;
  const n = Math.max(0, Math.floor(Number(count) || 0));
  badge.hidden = n < 1;
  badge.textContent = n < 1 ? "" : String(n);
}

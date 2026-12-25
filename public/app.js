import { describeSavings, estimateSavings, formatMoney } from "./shopper/savingsMeter.js";
import {
  highlightMatch,
  nextSuggestIndex,
  SUGGEST_DEBOUNCE_MS,
  suggestionFacts,
  suggestionPriceLabel,
} from "./shopper/typeahead.js";
import { itemWatched, nextItemWatch, parseTargetPrice } from "./shopper/priceAlerts.js";
import {
  nextTheme,
  parseThemeChoice,
  THEME_KEY,
  themeButtonLabel,
  themeColor,
  themeIsDark,
} from "./shopper/theme.js";
import {
  attributionLine,
  deliverShare,
  isShareCancel,
  listTokenFromPath,
  mergeSnapshot,
  sharePageUrl,
  visibleItems,
} from "./shopper/shareList.js";
import {
  alertsEmptyChoice,
  catalogEmptyKind,
  emptyState,
  emptyStateInner,
  emptyStateMarkup,
  networkKind,
  searchEmpty,
  tripStoreEmpty,
} from "./shopper/emptyStates.js";
import { mountWelcome } from "./shopper/onboardingUi.js";
import { ONBOARDING_KEY } from "./shopper/onboarding.js";
import { NOT_IN_SERVICE_AREA_CODE, OUT_OF_AREA_MESSAGE, catalogZip, outOfAreaMessage, withServiceZip } from "./shopper/serviceArea.js";
import { getUserProfile, mergeProfiles, profileIsStored, saveUserProfile, shouldPromptProfile } from "./shopper/profile.js";
import {
  defaultHeadcount,
  exclusionWarning,
  filterTiles,
  pinnedUsualRows,
  profileToConstraints,
  shapeImportReview,
  slotIsExcluded,
} from "./shopper/profileConstraints.js";
import {
  acceptAlways,
  declineAlways,
  familyFromQuery,
  familyLabel,
  guideSlot,
  learnPreference,
  resolveProductPreference,
  shouldAskAlways,
} from "./shopper/productPreference.js";
import { favoriteWizardSteps, isPreferenceList, learnCategoryFromProduct, parseNeedItems, resolveCategoryPreference, resolveNeedList, savedFlavor, categorySearch, setCategoryPreference } from "./shopper/categoryPreference.js";
import { matchConfidence, selectStapleTiles } from "./shopper/stapleFamilies.js";
import { mountProfileOnboarding } from "./shopper/profileOnboardingUi.js";
import { bindAppTabs, syncListBadge } from "./shopper/appTabs.js";
import { fileToBase64, readNdjsonResponse, readReceiptBatch } from "./shopper/receiptImport.js";
import { mountShelfScan } from "./shopper/shelfScan.js";
import { mountAlwaysPrompt, mountMyProducts } from "./shopper/myProductsUi.js";
import {
  applyTripEdits,
  formatTripText,
  groupForAisle,
  moveOptionLabel,
  priceSourceLabel,
  readChecks,
  readItemChecks,
  readTripSnapshot,
  saveTripSnapshot,
  clearTripSnapshot,
  shareItemId,
  consolidateStops,
  filterTripStores,
  planningStoreNames,
  handoffMark,
  overlapSavings,
  singleStoreSavings,
  swapSentence,
  tripFingerprint,
  writeCheck,
  writeItemCheck,
  itemCheckKey,
  itemIsChecked,
  numericWalmartId,
  walmartCartUrl,
  pruneStoresToList,
  emptyStoreNotes,
} from "./shopper/tripPlan.js";
import {
  buildReviewPlans,
  dedupeStores,
  fewerDeltaText,
  formatPlanDetail,
  savingsVersusBaseline,
} from "./shopper/reviewPlans.js";
import { dedupeReviewLines } from "./shopper/reviewList.js";
import { missingAccordionHtml, rankSwapSuggestions } from "./shopper/reviewMissing.js";
import { customizeRowsHtml } from "./shopper/reviewCustomize.js";
import { placePickedLine } from "./shopper/pickedCart.js";
import { reviewCheckoutLabel, reviewStoreCardHtml, withCheckoutLabel } from "./shopper/reviewStoreCard.js";
import { productPhotoHtml } from "./shopper/productPhoto.js";
import { planStatusHtml, planStatusModel } from "./shopper/reviewProgress.js";
import {
  buildStoreReadyList,
  repairStoreUrl,
  shareStoreList,
  storeHomeUrl,
  storeSearchLinkTarget,
  storeSearchUrl,
  usesStoreReadyList,
} from "./shopper/storeReadyList.js";
import {
  couponPageFor,
  couponSavingsSummary,
  couponSummaryMarkup,
  isClipped,
  parseCouponForm,
  readCoupons,
  removeCoupon,
  saleBadgeMarkup,
  bestCouponLine,
  couponDraftFields,
  couponLineLabel,
  shopCouponHint,
  storeCouponMarkup,
  todayKey,
  upsertCoupon,
  writeClipped,
  writeCoupons,
} from "./shopper/coupons.js";
import { pathWithoutSession, sessionFromSearch, SESSION_KEY } from "./shopper/account.js";
import { packageChoices, paywallView, platformOf, sdkKeyFor } from "./shopper/billing.js";
import { displayProductName, listItemTitle, shortProductTitle, stagedQuantity } from "./shopper/familyTile.js";
import { matchPlanLinePrice } from "./shopper/summaryPrice.js";
import { selectBestValue, unitSortLabel, valueRow } from "./shopper/bestValue.js";
import { bottomChrome, planBarCopy, pricesAreIn, readFlowStep, shouldAskToSignIn, stepTitle, totalPhrase } from "./shopper/flow.js";
import { nextTrapTarget, swipeClosesDrawer } from "./shopper/drawer.js";
import { zipPlaceLabel } from "./shopper/zipPlace.js";
import {
  allowedKrogerCartUrl,
  bannerForZip,
  displayKrogerBannerName,
  locationBanner,
  openBannerCartLabel,
  readSavedBanner,
  saveBanner,
  sendToBannerCartLabel,
} from "./shopper/krogerBanners.js";
import { locationPillLabel, savingsBadgeHtml, shopQtyHtml, unitPriceLabel } from "./shopper/shopPhase2.js";
import {
  addedToBannerCartCopy,
  compareHeroHtml,
  compareSegmentHtml,
  handoffStatusHtml,
  instoreHeaderHtml,
  listCompareCta,
  listStarterHtml,
  openItemsInWalmartLabel,
  sendItemsToCartLabel,
  splitListInput,
} from "./shopper/phase3.js";
import { storesForZip } from "./shopper/nearbyStores.js";
import {
  KROGER_CART_URL,
  KROGER_CONNECTED_KEY,
  KROGER_LEAVE_NOTE,
  clearKrogerTrip,
  krogerAddedConfirmation,
  krogerBrowserShouldClose,
  krogerCallbackSucceeded,
  krogerLoginMode,
  krogerReturnMarksConnected,
  parseKrogerReturn,
  readKrogerTrip,
  saveKrogerTrip,
} from "./shopper/krogerReturn.js";
import { matchPick, migrateUnstarredUsuals, readStarredUsuals, readUsuals, rememberUsuals, starUsual, starterList, toggleStarredUsual, usualKey } from "./shopper/usuals.js";
import { SHELL_CACHE } from "./shopper/betaContext.js";
import { usualsRowHtml, usualsSummary } from "./shopper/usualsRow.js";
import { customCatalogProduct, mountImport } from "./shopper/import.js";
import {
  dismissRestock,
  mergeRestockSuggestions,
  readRestockDismissed,
  readShelfScan,
  restockHomeHtml,
} from "./shopper/restockSuggest.js";
import { askIntent } from "./shopper/askIntent.js";
import { describeMeal, mealPlan } from "./shopper/mealIdeas.js";
import { createListHome } from "./shopper/listHome.js";
import { readBook, rememberStarredSlot, writeBook } from "./shopper/themedLists.js";
import { calmPriceNote, ESTIMATE_NOTE, plainSwap, priceFigure, savingsCard, savingsChangeNote, shelfNote, shopperCopy } from "./shopper/calmPlan.js";
import { aisleIsKnown, cachedTrip, doneMessage, inStoreRoute, shopProgress, swapChoices } from "./shopper/inStore.js";
import { dedupeTripStores, inStoreSendHtml } from "./shopper/tripLines.js";
import { armHandoff, createReturnWatch, dismissReturnChoice, returnPromptDecision } from "./shopper/returnPrompt.js";
import {
  createHandoffReturnedGuard,
  noteHandoffReturned,
  readHandoffReturned,
  startHandoffReturned,
  writeHandoffReturned,
} from "./shopper/handoffReturned.js";
import {
  confirmWalmartCart,
  deferWalmartCart,
  markWalmartCartLeft,
  readWalmartCart,
  saveWalmartCartHandoff,
  walmartBannerHtml,
  walmartChecklistHtml,
  walmartResultHtml,
  walmartReturnDecision,
  walmartSentLines,
  walmartSummaryText,
  walmartUnsentNames,
} from "./shopper/walmartReturn.js";
import { allowTabChange, armClickShield, clickShielded, createTabGuard, noteTabInteraction, settleTabBoot } from "./shopper/tabGuard.js";
import { bootTab, HANDOFF_TRIP_KEY, handoffTripRecord, readHandoffTrip, richerTrip, writeHandoffTrip, writeTripKeepingItems } from "./shopper/handoffRestore.js";
import { openHandoffSheet, pullAllowed, releaseAfterLastSheet, releaseDocumentScroll, scrollRestoreOffset } from "./shopper/sheetScroll.js";
import { homeTransition, sheetBrandHtml } from "./shopper/homeButton.js";
import { alertDeliveryState } from "./shopper/alertDelivery.js";
import { SHARE_BUTTON_LABEL, listRemoveHtml } from "./shopper/shoppingListSheet.js";
import { rankSearchResults } from "./shopper/searchRank.js";
import { completionHook, finishCheckedOut, sentItemsHtml } from "./shopper/krogerReady.js";
import { fillPrintRoot, inStoreShareActionsHtml, inStoreShareText, shareInStoreList } from "./shopper/inStoreShare.js";
import { catalogTripEstimate } from "./shopper/catalogEstimate.js";
import { groupListEntries, sectionForEntry } from "./shopper/listSections.js";
import { planChecklist, planChecklistHtml } from "./shopper/planProgress.js";
import { REVIEW_FAILED_STATUS, REVIEW_GAVE_UP_STATUS, REVIEW_LOADING_STATUS, REVIEW_REFRESH_TIMEOUT_STATUS, reviewCardMinPx, reviewGaveUpHtml, reviewHeadlineReady, reviewLoadingHtml, reviewPendingCardsHtml } from "./shopper/reviewStable.js";
import { cartCardFigures, coverageVisible, createDisplayedTotal, quietRetryPlan, storeLineLabel } from "./shopper/reviewSettle.js";
import { applyInStoreScroll } from "./shopper/inStoreEntry.js";
import { cartCouponCallout } from "./shopper/cartCouponNote.js";
import { krogerSendPatch } from "./shopper/krogerSendProgress.js";
import {
  adoptReviewResult,
  clearPlanCache,
  coverageNotesFor,
  genuineUnfound,
  planHasDisplay,
  planIsComplete,
  planIsShowable,
  pricesUpdatedLabel,
  readPlanCache,
  shouldReusePlan,
  writePlanCache,
} from "./shopper/planCache.js";
import { savingsNudge, savingsNudgeHtml } from "./shopper/savingsNudge.js";
import { notInCartSection, toFindRecords, unmatchedItemNames, unfoundCopyText, unfoundSearchLinks, unfoundSectionHtml, unfoundShopSectionHtml } from "./shopper/unfoundItems.js";
import { mountMatchSheet, rankFoodMatches, productDisplayName } from "./shopper/matchSheet.js";
import { CLEAR_TRIP_EVENT, COMPLETE_TRIP_EVENT, FINISH_TRIP_UNDO_MS } from "./shopper/tripActions.js";
import { clearCompletedTrip, readCompletedAt, restoreWouldResurrect, writeCompletedTrip } from "./shopper/tripCompletion.js";
import { mergeSavedStores, setShowAdStores, visibleStoreNames } from "./shopper/storeScope.js";
import { callbackCanClose, emptyMustNotReplace, handoffResultMessage, readTripDb, returnScreenCopy, TRIP_CHANNEL, writeTripDb } from "./shopper/tripSync.js";
import {
  chromeFixIsApproximate,
  handoffBridgePath,
  handoffResultRecord,
  handoffTabPlan,
  HANDOFF_RESULT_KEY,
  locationDeniedCopy,
  pwaInstallApplies,
  readHandoffResult,
  safeHandoffUrl,
  viewportInsets,
  writeHandoffResult,
} from "./shopper/chromeIos.js";
import { mergePastTrips, pastTripsEmptyHtml, pastTripsHomeHtml, readPastTrips, receiptCardHtml, reuseLines, savePastTrip, saveTripProof, storeEstimateCents, tripReceipt } from "./shopper/pastTrips.js";
import { APPROXIMATE_ZIP_NOTE } from "./shopper/deviceZip.js";
import { listThumbHtml } from "./shopper/listRowChrome.js";
import { addLifetimeSavings, plannedLinesFromTrip, reconcilePaidToPlanned, totalAtStore, tripValueSummary } from "./shopper/tripValue.js";
import { driveCostHtml, estimateDriveCost, readStopCost, saveStopCost, stopCostFieldHtml } from "./shopper/driveCost.js";
import {
  loyaltyEstimateDisplayHtml,
  loyaltyEstimateFieldsHtml,
  readLoyaltyEstimate,
  saveLoyaltyEstimate,
  storeLoyaltyLineHtml,
} from "./shopper/loyaltyEstimate.js";
import {
  handoffMinimumHtml,
  orderMinimumFieldsHtml,
  orderMinimumNoteHtml,
  orderMinimumWarningHtml,
  readOrderMinimum,
  saveOrderMinimum,
} from "./shopper/orderMinimum.js";
import { keepAwake, keyboardOverlap, lightTap, moreChips, pullDistance, pullShouldRefresh, pullStatusText } from "./shopper/phone.js";
import { browseQueue, browseRetryDelay } from "./shopper/browseQueue.js";
import { fetchWithTimeout, PLAN_PARTIAL_NOTE, PLAN_TIMEOUT_MS, planTimedOut } from "./shopper/planLoad.js";
import { chooseDisplayedPlan, listDisplayPlan, savingsClaimAllowed, storeCheckSettled } from "./shopper/planFallback.js";
import { joinBrandName } from "./shopper/tripAdd.js";
import { isHomeScreenApp, shouldApplyShellUpdate } from "./shopper/shellUpdate.js";
import { mountGuide, namesMatch as guideNamesMatch } from "./guide.js";

const $ = (id) => document.getElementById(id);

const searchEl = $("search");
const suggestionsEl = $("suggestions");
const zipEl = $("zip");
const gridEl = $("grid");
const tripEl = $("trip");
const resultCountEl = $("result-count");
const coverageBannerEl = $("coverage-banner");
const catalogErrorEl = $("catalog-error");
const sentinelEl = $("sentinel");
const sortEl = $("sort");
const listItemsEl = $("list-items");
const listEmptyEl = $("list-empty");
const listCountEl = $("list-count");
const estimateTotalEl = $("estimate-total");
const estimateNoteEl = $("estimate-note");
const meterFillEl = $("meter-fill");
const barMeterEl = $("bar-meter");
const meterEl = $("savings-meter");
const meterCaptionEl = $("meter-caption");
const suggestPanel = $("suggest-panel");
const suggestStatus = $("suggest-status");
const planBtn = $("plan-btn");
const planErrorEl = $("plan-error");
const allowSubsEl = $("allow-subs");
const listAlertsEl = $("list-alerts");
const listPanel = $("list-panel");
const alertsDialog = $("alerts-dialog");
const alertsListEl = $("alerts-list");
const alertsEmptyEl = $("alerts-empty");
const alertsToggle = $("alerts-toggle");
const toastEl = $("toast");
const productDialog = $("product-dialog");
productDialog?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeProductDetail(false);
});
productDialog?.addEventListener("click", (event) => {
  if (event.target === productDialog) closeProductDetail(false);
});
document.addEventListener("pointerdown", (event) => {
  if (!productDialog?.open) return;
  const target = event.target;
  if (!(target instanceof Node)) return;
  if (productDialog.contains(target)) return;
  if (target instanceof Element && target.closest(".topbar, .bottom-nav, .shop-bar, #list-panel, .list-panel")) return;
  closeProductDetail(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && productDialog?.open) {
    event.preventDefault();
    closeProductDetail(false);
  }
});
const coverageDialog = $("coverage-dialog");

const STEP_KEY = "gg-step";
const SHELL_UPDATED_KEY = "gg-shell-updated";
const WALMART_RETURN_KEY = "gg-walmart-return";
const ZIP_KEY = "gg-zip";
const LIST_KEY = "gg-list";
const SUBS_KEY = "gg-subs";
const ALERTS_KEY = "gg-list-alerts";
const DEVICE_KEY = "gg-device";
const LIST_ID_KEY = "gg-list-id";
const PUSH_KEY = "gg-push";
const SYNC_FLAG = "gg-watch-synced";
const WATCH_LIST_KEY = "gg-watch-list";
const SHARE_KEY = "gg-share";
const OWNER_KEY = "gg-owner";
const NAME_KEY = "gg-display-name";
const PERSONAL_KEY = "gg-list-personal";
const REMOVED_KEY = "gg-list-removed";
const REVISION_KEY = "gg-list-revision";
const ZIP_PATTERN = /^\d{5}(?:-\d{4})?$/;

function isNative() {
  return window.Capacitor?.isNativePlatform?.() === true;
}

function apiOrigin() {
  return window.GroceryGitterNative.resolveApiOrigin({
    native: isNative(),
    location: window.location,
    configured: window.GROCERY_GITTER_API_ORIGIN,
  });
}

function apiUrl(path) {
  const origin = apiOrigin();
  return origin ? `${origin}${path}` : path;
}

function mediaUrl(url) {
  return window.GroceryGitterNative.resolveMediaUrl(url, apiOrigin());
}

async function openExternal(url) {
  const browser = window.Capacitor?.Plugins?.Browser;
  if (isNative() && browser?.open) {
    await browser.open({ url });
    return;
  }
  window.open(url, "_blank", "noopener");
}

/** A store handoff opens our return page. Chrome on iPhone cannot close that tab or message its opener. */
function openStoreHandoff(url, store, kind) {
  const safe = safeHandoffUrl(url, window.location.origin) || url;
  const record = handoffResultRecord(store, kind, { phase: "opened" });
  writeHandoffResult(localStorage, record);
  try {
    tripChannel?.postMessage(record);
  } catch {
    /* the storage write is the fallback */
  }
  returnWatch = armHandoff(returnWatch, { store: record.store, kind: record.kind, at: record.at });
  beginHandoffReturned(record.at);
  captureHandoffTrip(record.store, record.kind);
  if (isNative()) {
    void openExternal(safe);
    return;
  }
  // noopener makes window.open return null even when the tab opened, which used to
  // send this page to the store as well. Drop the opener after a real tab.
  const opened = window.open(safe, "_blank");
  if (opened) {
    try {
      opened.opener = null;
    } catch {
      /* the new tab can already be cross-origin */
    }
    return;
  }
  window.location.assign(safe);
}

function publishHandoff(store, kind, detail) {
  const record = handoffResultRecord(store, kind, detail || null);
  writeHandoffResult(localStorage, record);
  try {
    tripChannel?.postMessage(record);
  } catch {
    /* storage event covers the other tab */
  }
  const plan = handoffTabPlan(navigator.userAgent, window.opener);
  if (plan.postToOpener) {
    try {
      window.opener.postMessage(record, window.location.origin);
    } catch {
      /* opener is gone on Chrome for iPhone */
    }
  }
  return { record, plan };
}

let appliedHandoffAt = 0;
function applySharedHandoff() {
  const record = readHandoffResult(localStorage);
  if (!record || record.at <= appliedHandoffAt) return;
  appliedHandoffAt = record.at;
  emitHandoffReturned();
  rehydrateTrip();
  maybeShowWalmartReturn("pageshow");
  if (record.kind === "cart") {
    const saved = readKrogerTrip(localStorage);
    showStep(saved?.step && saved.step !== "add" ? saved.step : "plan", "handoff");
    guide?.holdAfterReturn?.();
  }
}

/* Phone test 10. The finish sheet, tab changes, and handoff restore
   are decided in the shopper modules imported above. */

function captureHandoffTrip(store, kind) {
  let items = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
    items = Array.isArray(parsed) ? parsed : [];
  } catch {
    items = [];
  }
  const record = handoffTripRecord({
    items,
    plan: lastOptimize,
    step: flowStep,
    scroll: window.scrollY || 0,
    store,
    kind,
    at: Date.now(),
  });
  writeHandoffTrip(localStorage, record);
  void writeTripKeepingItems(typeof indexedDB !== "undefined" ? indexedDB : null, {
    items: record.items,
    plan: record.plan,
    step: record.step,
    handoff: { store: record.store, kind: record.kind, at: record.at },
    savedAt: record.at,
  });
}

function handoffSheetOpen() {
  return Boolean(
    $("cart-ready")?.open || $("handoff-return")?.open || $("store-return")?.open || $("walmart-return-check")?.open
  );
}

function syncHandoffSheetFlag() {
  document.body.dataset.handoffSheet = handoffSheetOpen() ? "open" : "closed";
  if (handoffSheetOpen()) releaseDocumentScroll(document);
}

function presentHandoffSheet(dialog) {
  const opened = openHandoffSheet(dialog, {
    readScroll: () => window.scrollY || 0,
    writeScroll: (y) => window.scrollTo(0, y),
    releaseScroll: () => releaseDocumentScroll(document),
  });
  syncHandoffSheetFlag();
  return opened;
}

function armTabShield() {
  tabGuard = armClickShield(tabGuard, Date.now());
}

function maybeShowReturnPrompt(source) {
  const decision = returnPromptDecision(returnWatch, {
    source,
    visibility: source === "visibility" ? document.visibilityState : "visible",
    now: Date.now(),
    cartReadyOpen: Boolean($("cart-ready")?.open),
    returnScreenOpen: Boolean($("handoff-return")?.open),
  });
  returnWatch = decision.state;
  if (maybeShowWalmartReturn(source === "browser-finished" ? "browser-finished" : "visibility")) {
    returnWatch = { ...returnWatch, hiddenAt: 0, promptedAt: returnWatch.armedAt };
    return;
  }
  if (decision.show) {
    emitHandoffReturned();
    showStoreReturn(decision.store, decision.kind);
  }
}

function chooseBootStep() {
  const handoff = readHandoffTrip(localStorage);
  const kroger = readKrogerTrip(localStorage);
  return bootTab({
    krogerStep: kroger?.step || "",
    handoffStep: handoff?.step,
    hasHandoff: Boolean(handoff && (handoff.items?.length || handoff.plan)),
    storedStep: localStorage.getItem(STEP_KEY),
    idbStep: idbBootStep,
  });
}

function clearStuckLayers() {
  document.body.dataset.deptList = "";
  document.querySelector(".filters")?.classList.remove("open");
  $("filters-open")?.setAttribute("aria-expanded", "false");
  document.querySelector(".list-panel")?.classList.remove("open");
  document.getElementById("list-backdrop")?.setAttribute("hidden", "");
  for (const dialog of document.querySelectorAll("dialog[open]")) {
    try {
      dialog.close();
    } catch {
      /* already closed */
    }
  }
}

function goHome() {
  const typed = String(searchEl?.value || query || "").trim();
  if (typed) {
    query = "";
    browseOpen = true;
    activeDepartment = "all";
    if (searchEl) searchEl.value = "";
    closeSuggestions();
    syncBrowse();
  }
  clearStuckLayers();
  const open = [...document.querySelectorAll("dialog[open]")].map((dialog) => dialog.id);
  const transition = homeTransition(open);
  for (const id of transition.closeDialogIds) {
    try {
      $(id)?.close();
    } catch {
      /* already closed */
    }
  }
  closeDrawer();
  showStep(transition.step, transition.reason);
  window.scrollTo(0, 0);
  releaseAfterLastSheet(document);
}

function syncHomeProxy() {
  document.querySelectorAll(".sheet-home, #brand-home-proxy").forEach((node) => node.remove());
  const openDialogs = [...document.querySelectorAll("dialog")].filter((dialog) => dialog.open);
  for (const dialog of openDialogs) {
    const host = dialog.querySelector(".sheet-body") || dialog;
    let button = dialog.querySelector("[data-sheet-home]");
    if (!button) {
      host.insertAdjacentHTML("afterbegin", sheetBrandHtml());
      button = host.querySelector("[data-sheet-home]");
      button?.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        goHome();
      });
      bindBrandPress(button);
    }
  }
  if (!openDialogs.length) {
    hidePullStatus();
    releaseAfterLastSheet(document);
  } else {
    hidePullStatus();
  }
}

function bindBrandPress(button) {
  if (!button) return;
  const press = (on) => button.classList.toggle("is-pressed", on);
  button.addEventListener("pointerdown", () => press(true));
  button.addEventListener("pointerup", () => press(false));
  button.addEventListener("pointercancel", () => press(false));
  button.addEventListener("pointerleave", () => press(false));
}

async function syncSystemBars(dark) {
  const systemBars = window.Capacitor?.Plugins?.SystemBars;
  if (!isNative() || !systemBars?.setStyle) return;
  try {
    await systemBars.setStyle({ style: dark ? "DARK" : "LIGHT" });
  } catch {
    /* status bar styling is native-only */
  }
}

async function hideSplash() {
  const splash = window.Capacitor?.Plugins?.SplashScreen;
  if (!isNative() || !splash?.hide) return;
  try {
    await splash.hide();
  } catch {
    /* splash already hidden */
  }
}

/** @type {Map<string, { product: Record<string, any>, quantity: number }>} */
const list = new Map();
/** @type {Map<string, Record<string, any>>} */
const productsById = new Map();
const familiesByKey = new Map();
let departments = [];
let activeDepartment = "all";
let query = "";
let browseOpen = true;
let localBanner = bannerForZip("");
let importer = null;
let guide = null;
let matchSheet = null;
let profileUi = null;
let myProducts = null;
let alwaysPrompt = null;
let nextCursor = null;
let loading = false;
let total = 0;
let coverage = [];
let weeklyAdBanners = [];
let catalogSource = "demo";
let instacartEnabled = false;
/** @type {Record<string, any> | null} */
let lastOptimize = null;
let tripEdits = { lockedStore: null, moves: {} };
let searchTimer = 0;
let shelfTimer = 0;
let suggestLoadingTimer = 0;
let suggestAbort = null;
let activeSuggest = -1;
let listLoading = false;
let listReady = false;
let guideHydrated = false;
let watchTimer = 0;
let deletingData = false;
let unreadAlerts = 0;
/** @type {Array<Record<string, any>>} */
let priceAlerts = [];
let alertsLoadError = "";
let pushPublicKey = "";
let alertsPushOn = false;
/** @type {Array<Record<string, any>>} */
let suggestions = [];
/** Query the current suggestion rows belong to. */
let suggestionQuery = "";
/** @type {{ shareToken: string, mode?: string, role?: string, canEdit: boolean, seq: number, revoked: boolean, title?: string } | null} */
let shareState = null;
let applyingRemote = false;
let shareBusy = false;
let shareProblem = "";
let shareProblemToken = "";
/** @type {Map<string, Record<string, any>>} */
const pendingWrites = new Map();
let pushTimer = 0;
let pushChain = Promise.resolve();
let pollTimer = 0;
/** @type {EventSource | null} */
let listEvents = null;
let syncGeneration = 0;
/** @type {{ id: string, email?: string, displayName?: string, providers?: string[] } | null} */
let accountState = null;
/** @type {Record<string, any> | null} */
let authStatus = null;
let listRevision = 0;
let listSyncTimer = 0;
let applyingAccount = false;
let arrivedWithSession = false;

const money = formatMoney;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function normalizeZip(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length >= 9) return `${digits.slice(0, 5)}-${digits.slice(5, 9)}`;
  if (digits.length >= 5) return digits.slice(0, 5);
  return digits;
}

function fillEmpty(el, state, role) {
  if (!el) return;
  el.className = "empty-state";
  if (role) el.setAttribute("role", role);
  else el.removeAttribute("role");
  el.innerHTML = emptyStateInner(state, escapeHtml);
}

function hasActiveFilters() {
  return Boolean($("filter-brand").value || $("filter-sale").checked || $("filter-budget").checked || $("filter-priced")?.checked || $("filter-mine")?.checked);
}

function savedBrandNeedles() {
  const profile = getUserProfile(localStorage);
  const needles = [];
  for (const pref of Object.values(profile.categoryPreferences || {})) {
    for (const value of [pref?.brand, pref?.variant, ...(pref?.brands || [])]) {
      const text = String(value || "").trim().toLowerCase();
      if (text.length > 1) needles.push(text);
    }
  }
  return needles;
}

function applyClientFilters() {
  if (!gridEl) return;
  const pricedOnly = Boolean($("filter-priced")?.checked);
  const mine = Boolean($("filter-mine")?.checked);
  const needles = mine ? savedBrandNeedles() : [];
  for (const card of gridEl.querySelectorAll(".card")) {
    const text = (card.textContent || "").toLowerCase();
    const price = card.querySelector("[data-price]")?.textContent || "";
    const brandOk = !mine || !needles.length || needles.some((needle) => text.includes(needle));
    const priceOk = !pricedOnly || /\$\s?\d/.test(price);
    card.hidden = !(brandOk && priceOk);
  }
}

function refineCount() {
  let count = 0;
  if ($("filter-brand")?.value) count += 1;
  if ($("filter-sale")?.checked) count += 1;
  if ($("filter-budget")?.checked) count += 1;
  if ($("filter-priced")?.checked) count += 1;
  if ($("filter-mine")?.checked) count += 1;
  if (sortEl?.value && sortEl.value !== "relevance") count += 1;
  return count;
}

function paintRefine() {
  const count = refineCount();
  const badge = $("refine-count");
  const button = $("filters-open");
  if (badge) {
    badge.hidden = count === 0;
    badge.textContent = String(count);
  }
  if (button) button.setAttribute("aria-label", count ? `Refine, ${count} active` : "Refine");
}

function shelfRequested() {
  return true;
}

function krogerBannerName() {
  return localBanner?.name || "Kroger";
}

function displayStoreName(name) {
  return displayKrogerBannerName(name, krogerBannerName());
}

function paintBannerChrome() {
  const name = krogerBannerName();
  const cartUrl = allowedKrogerCartUrl(localBanner?.cartUrl);
  for (const id of ["kroger-cart-link", "settings-kroger-cart", "cart-ready-open"]) {
    const link = $(id);
    if (!link) continue;
    link.href = cartUrl;
    if (link.id === "kroger-send" || link.id === "settings-kroger-send") continue;
    link.textContent = openBannerCartLabel(name);
  }
  for (const id of ["kroger-send", "settings-kroger-send"]) {
    const button = $(id);
    if (button && /Send to .+ cart/.test(button.textContent || "")) button.textContent = sendToBannerCartLabel(name);
  }
  const title = $("kroger-card-title");
  if (title && /connected/i.test(title.textContent || "")) title.textContent = `${name} connected`;
  document.querySelectorAll("[data-coupon-callout]").forEach((node) => {
    const store = node.getAttribute("data-coupon-callout") || "Kroger";
    node.outerHTML = cartCouponCallout(store, couponPageFor(store), displayStoreName(store));
  });
  paintKrogerConnected(krogerConnectedNow());
  paintZipPill();
  paintBannerNames();
  paintStorePicker();
}

function paintBannerNames() {
  const name = krogerBannerName();
  if (!name || name === "Kroger") return;
  const nodes = document.querySelectorAll(".store-fold-name, .review-store h3, .store-choice-name, [data-kroger], .handoff-btn");
  for (const node of nodes) {
    if (!(node instanceof HTMLElement)) continue;
    if (node.matches("[data-kroger], .handoff-btn") && /Kroger/.test(node.textContent || "")) {
      node.textContent = (node.textContent || "").replace(/Kroger/g, name);
    } else if ((node.textContent || "").trim() === "Kroger") {
      node.textContent = name;
    }
  }
}

function paintZipPill() {
  const pill = $("shop-zip-pill");
  if (!pill) return;
  const zip = normalizeZip(zipEl?.value || localStorage.getItem(ZIP_KEY) || "");
  const nearby = /^\d{5}$/.test(zip) ? storesForZip(zip) : { stores: [] };
  const hasWalmart = (nearby.stores || []).some((name) => /walmart/i.test(name));
  const names = /^\d{5}$/.test(zip) ? [krogerBannerName(), hasWalmart || !(nearby.stores || []).length ? "Walmart" : ""].filter(Boolean) : [];
  pill.textContent = locationPillLabel(zip, names);
}

async function loadLocalBanner() {
  const zip = normalizeZip(zipEl?.value || localStorage.getItem(ZIP_KEY) || "");
  const saved = readSavedBanner(localStorage);
  localBanner = saved?.name && saved.zip === zip ? saved : bannerForZip(zip);
  paintBannerChrome();
  if (!/^\d{5}$/.test(zip)) return;
  try {
    const response = await fetch(apiUrl(`/api/kroger/banner?zip=${encodeURIComponent(zip)}`), { cache: "no-store" });
    if (!response.ok) return;
    const body = await response.json();
    localBanner = {
      id: body.banner,
      name: body.name || "Kroger",
      oauth: body.oauth,
      cartUrl: allowedKrogerCartUrl(body.cartUrl),
      zip,
    };
    saveBanner(localStorage, localBanner);
    paintBannerChrome();
  } catch {
    /* ZIP fallback already painted */
  }
}

function syncBrowse() {
  const add = flowStep === "add";
  const showShelf = add;
  const panel = $("browse-panel");
  const toggle = $("browse-toggle");
  const hint = $("ask-hint");
  const browse = $("browse");
  if (panel) panel.hidden = !showShelf;
  if (browse) browse.hidden = !add;
  if (hint) hint.hidden = true;
  const start = $("start-here");
  if (start) start.hidden = !add || Boolean(query);
  if (toggle) {
    toggle.hidden = true;
    toggle.setAttribute("aria-expanded", "true");
  }
  document.body.dataset.browse = "open";
  document.body.dataset.results = query ? "search" : "";
  paintRefine();
  paintZipPill();
  if (showShelf) requestAnimationFrame(syncChipHint);
}

function openBrowse() {
  browseOpen = true;
  syncBrowse();
  if (gridEl && !gridEl.querySelector(".card, .empty-state, .skeleton")) void loadPage(true);
}

function paintListEmpty() {
  if (!listEmptyEl) return;
  const show = list.size === 0 && !listLoading;
  listEmptyEl.hidden = !show;
  listPanel?.classList.toggle("is-empty", show);
  if (!show) return;
  if (listIsLocked()) {
    fillEmpty(listEmptyEl, {
      title: "This list is view-only",
      body: "You can look, but only the owner can add items.",
      action: "Browse the aisle",
      actionId: "browse",
    });
    return;
  }
  fillEmpty(listEmptyEl, emptyState("list"));
  if (!listEmptyEl.querySelector("#list-starters")) {
    listEmptyEl.insertAdjacentHTML("beforeend", listStarterHtml());
  }
}

function compareToolbarHtml() {
  return `<div class="compare-toolbar">
    <p class="compare-kicker">Compare stores</p>
    <button type="button" class="ghost shop-instore-btn" data-flow="shop" aria-label="Shop In-Store">Shop In-Store</button>
  </div>`;
}

async function locatePosition(high) {
  const geo = window.Capacitor?.Plugins?.Geolocation;
  if (geo?.getCurrentPosition) {
    if (geo.requestPermissions) {
      const perm = await geo.requestPermissions({ permissions: ["location"] });
      const state = perm?.location || perm?.coarseLocation;
      if (state === "denied") {
        const error = new Error("Location permission denied");
        error.code = 1;
        throw error;
      }
    }
    return geo.getCurrentPosition({ enableHighAccuracy: high, timeout: high ? 12000 : 8000, maximumAge: 0 });
  }
  if (!navigator.geolocation) throw new Error("Location is unavailable");
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: high,
      timeout: high ? 12000 : 8000,
      maximumAge: 0,
    });
  });
}

/** Device GPS only. A coarse or reduced-accuracy fix is labeled approximate. Never the server IP. */
async function readDeviceCoords() {
  let pos = null;
  let forcedApproximate = false;
  try {
    pos = await locatePosition(true);
  } catch (error) {
    if (Number(error?.code) === 1) throw error;
    forcedApproximate = true;
    pos = await locatePosition(false);
  }
  const accuracy = Number(pos?.coords?.accuracy);
  const meters = Number.isFinite(accuracy) ? accuracy : null;
  return {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracy: meters,
    approximate: chromeFixIsApproximate(navigator.userAgent, meters, forcedApproximate),
  };
}

async function openAuthorize(url) {
  if (isNative()) {
    await armKrogerBrowserWatch();
    await openExternal(url);
    return;
  }
  window.location.assign(url);
}

function paintZipPlace() {
  const el = $("zip-place");
  if (!el) return;
  const zip = normalizeZip(zipEl.value);
  el.textContent = ZIP_PATTERN.test(zip) ? zipPlaceLabel(zip) : "Add a ZIP for nearby stores";
}

function showOutOfArea(message = OUT_OF_AREA_MESSAGE) {
  planning = false;
  if (planErrorEl) {
    planErrorEl.hidden = false;
    planErrorEl.textContent = message;
  }
  if (tripEl) {
    tripEl.innerHTML = emptyStateMarkup(
      {
        title: "Not available here yet",
        body: message,
        action: "Change ZIP",
        actionId: "change-zip",
      },
      escapeHtml,
      "alert"
    );
  }
  paintPlanBar();
}

function applyZip(zip, { reload = true } = {}) {
  const normalized = normalizeZip(zip);
  zipEl.value = normalized;
  paintZipPlace();
  if (!ZIP_PATTERN.test(normalized)) {
    betaEvent("zip_rejected");
    return { ok: false, reason: "invalid" };
  }
  localStorage.setItem(ZIP_KEY, normalized);
  void loadLocalBanner();
  const blocked = outOfAreaMessage(normalized);
  if (blocked) {
    showZipStatus(blocked, "error");
    paintStorePicker();
    if (flowStep === "plan" || flowStep === "shop") showOutOfArea(blocked);
    betaEvent("zip_rejected");
    return { ok: false, reason: "out", message: blocked };
  }
  scheduleWatchSync();
  if (reload) void loadPage(true);
  betaEvent("zip_accepted");
  return { ok: true };
}

let toastTimer = 0;
let flowStep = "add";
let tabGuard = createTabGuard();
let returnWatch = createReturnWatch();
let idbBootStep = "";
let planning = false;
/** @type {AbortController | null} */
let planAbort = null;
let wakeLock = null;
let showReturnBanner = false;
let sawAppHidden = false;
let accountAskNext = null;
let accountAskDeclined = false;
let pullStart = null;
let pullTravel = 0;
let pullActive = false;
let lastBarTotal = 0;

function parkToast() {
  const dialog = document.querySelector("dialog[open]");
  const panel = document.getElementById("list-panel");
  const host = dialog?.querySelector(".sheet-body") || dialog || (panel?.classList.contains("open") ? panel : null);
  if (host instanceof HTMLElement) {
    const head = host.querySelector(":scope > .list-head");
    const before = head ? head.nextSibling : host.firstChild;
    if (toastEl.parentElement !== host || toastEl.previousElementSibling !== head) host.insertBefore(toastEl, before);
    toastEl.dataset.place = "sheet";
    return;
  }
  if (toastEl.parentElement !== document.body) document.body.appendChild(toastEl);
  toastEl.dataset.place = "page";
}

function clearToastOffset() {
  if (!toastEl) return;
  toastEl.style.top = "";
  toastEl.style.bottom = "";
  toastEl.style.left = "";
  toastEl.style.right = "";
  toastEl.style.width = "";
  toastEl.style.maxWidth = "";
  toastEl.style.transform = "";
}

function releaseToastClearance() {
  document.body.removeAttribute("data-toast-clear");
  document.getElementById("shelf-entry")?.removeAttribute("data-toast-hide");
  const guide = document.getElementById("gitter-guide");
  if (guide) {
    guide.style.bottom = "";
    guide.style.top = "";
    guide.style.maxHeight = "";
    guide.style.minHeight = "";
    guide.removeAttribute("data-guide-scroll");
  }
  clearToastOffset();
}

function placePageToast() {
  if (!toastEl || toastEl.dataset.place === "sheet") {
    releaseToastClearance();
    return;
  }
  const guide = document.getElementById("gitter-guide");
  const guideBox = guide instanceof HTMLElement && !guide.hidden ? guide.getBoundingClientRect() : null;
  const guideOpen = Boolean(guideBox && guideBox.height > 24);
  const browse = document.getElementById("browse");
  const onAdd = document.body.dataset.step === "add" && browse instanceof HTMLElement;
  if (!guideOpen || !onAdd) {
    releaseToastClearance();
    if (!guideOpen) {
      toastEl.dataset.toastPlace = toastEl.dataset.place || "page";
      liftToastOffFooter();
      return;
    }
    const gap = Math.max(12, Math.round(window.innerHeight - guideBox.top + 12));
    toastEl.style.top = "auto";
    toastEl.style.left = "50%";
    toastEl.style.right = "auto";
    toastEl.style.width = "min(28rem, calc(100% - 24px))";
    toastEl.style.maxWidth = "min(28rem, calc(100% - 24px))";
    toastEl.style.transform = "translateX(-50%)";
    toastEl.style.bottom = `${gap}px`;
    toastEl.dataset.toastPlace = "above-guide";
    return;
  }
  const shelf = document.getElementById("shelf-entry");
  if (shelf && shelf.getBoundingClientRect().height < 1) shelf.dataset.toastHide = "1";
  document.body.dataset.toastClear = "1";
  const search = document.querySelector("#search-form");
  const anchor = search instanceof HTMLElement ? search : browse;
  if (toastEl.previousElementSibling !== anchor) {
    anchor.insertAdjacentElement("afterend", toastEl);
  }
  clearToastOffset();
  toastEl.dataset.toastPlace = "after-aisle";
  const toastBox = toastEl.getBoundingClientRect();
  const nextGuide = guide.getBoundingClientRect();
  const dockBox = document.getElementById("bottom-dock")?.getBoundingClientRect();
  const overlap = Math.ceil(toastBox.bottom + 4 - nextGuide.top);
  if (overlap > 0) {
    const room = dockBox ? Math.floor(dockBox.top - nextGuide.bottom - 8) : overlap;
    const computed = parseFloat(getComputedStyle(guide).bottom) || 0;
    const shift = Math.min(overlap, Math.max(0, room));
    if (shift > 0) guide.style.bottom = `${Math.max(0, computed - shift)}px`;
  }
  const placed = toastEl.getBoundingClientRect();
  const aisleNode = document.getElementById("browse-toggle");
  const aisle = aisleNode && getComputedStyle(aisleNode).display !== "none" ? aisleNode.getBoundingClientRect() : null;
  const guideNow = guide.getBoundingClientRect();
  const blockBottom = Math.max(placed.bottom, aisle?.bottom || 0);
  const stillCovered = Math.ceil(blockBottom + 4 - guideNow.top);
  if (stillCovered > 1) {
    const dockTop = document.getElementById("bottom-dock")?.getBoundingClientRect().top ?? window.innerHeight;
    guide.style.top = `${Math.ceil(blockBottom + 4)}px`;
    guide.style.bottom = `${Math.max(8, Math.round(window.innerHeight - dockTop + 8))}px`;
    guide.style.maxHeight = "none";
    guide.style.minHeight = "0";
    guide.dataset.guideScroll = "1";
  }
}

function liftToastOffFooter() {
  if (!toastEl?.classList.contains("show") || toastEl.dataset.place === "sheet") return;
  if (getComputedStyle(toastEl).position !== "fixed") return;
  const footer = document.querySelector(".site-footer");
  if (!(footer instanceof HTMLElement)) return;
  const foot = footer.getBoundingClientRect();
  const viewH = window.innerHeight;
  if (foot.height < 8 || foot.bottom < 40 || foot.top > viewH - 4) return;
  const box = toastEl.getBoundingClientRect();
  const hits = box.bottom > foot.top + 1 && box.top < foot.bottom - 1 && box.right > foot.left && box.left < foot.right;
  if (!hits) return;
  toastEl.style.bottom = `${Math.round(viewH - foot.top + 8)}px`;
  toastEl.style.top = "auto";
  toastEl.style.transform = "translateX(-50%)";
}

function toast(message, durationMs = 1600) {
  parkToast();
  const text = $("toast-text");
  const action = $("toast-action");
  if (text) text.textContent = message;
  else toastEl.textContent = message;
  if (action) {
    action.hidden = true;
    action.onclick = null;
  }
  toastEl.classList.add("show");
  placePageToast();
  const started = performance.now();
  const followGuide = () => {
    if (!toastEl.classList.contains("show")) return;
    placePageToast();
    if (performance.now() - started < 1000) requestAnimationFrame(followGuide);
  };
  requestAnimationFrame(followGuide);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove("show");
    parkToast();
    releaseToastClearance();
  }, durationMs);
}

function toastAction(message, label, onClick, durationMs = 4500) {
  toast(message, durationMs);
  const action = $("toast-action");
  if (!action) return;
  action.hidden = false;
  action.textContent = label;
  action.onclick = () => {
    action.hidden = true;
    toastEl.classList.remove("show");
    onClick();
  };
}

const PURCHASE_MARKS_KEY = "gg-purchase-marks";
let undoTrip = null;
let explicitClear = false;
let tripEpoch = 0;
let tripWriteChain = Promise.resolve();
let planProgress = {};
const shopChecked = new Set();
let tripChannel = null;

function readPurchaseMarks() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PURCHASE_MARKS_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function markPurchase(storeName, status) {
  const marks = readPurchaseMarks();
  const view = currentTrip();
  for (const store of view?.stores || []) {
    if (store.storeName !== storeName) continue;
    for (const item of store.items || []) {
      if (item?.lineId) marks[item.lineId] = status;
    }
  }
  try {
    localStorage.setItem(PURCHASE_MARKS_KEY, JSON.stringify(marks));
  } catch {
    /* private browsing */
  }
  return marks;
}

function showTripValue() {
  const view = currentTrip();
  const host = $("trip-value-body");
  const dialog = $("trip-value");
  if (!view?.stores?.length || !host || !dialog) return;
  betaEvent("trip_completed");
  const lines = view.stores.flatMap((store) => store.items || []);
  const comparison = singleStoreSavings(lines);
  const profile = getUserProfile(localStorage);
  const usualStore = profile.savings?.usualStore || profile.shopStores?.[0] || comparison.singleStore?.storeName || "";
  const usualTotal = totalAtStore(lines, usualStore);
  const saved = Math.max(0, Number(comparison.savings) || 0);
  const fingerprint = tripFingerprint(view.stores);
  let lifetime = profile.savings?.lifetimeCents || 0;
  const seenKey = "gg-savings-fingerprint";
  if (saved > 0 && localStorage.getItem(seenKey) !== fingerprint) {
    const next = addLifetimeSavings(profile, saved);
    saveUserProfile(localStorage, { ...profile, savings: { ...next, usualStore: usualStore || next.usualStore } });
    localStorage.setItem(seenKey, fingerprint);
    lifetime = next.lifetimeCents;
    scheduleAccountSync();
  }
  const summary = tripValueSummary({
    stores: view.stores,
    planTotal: view.total,
    singleStore: comparison.singleStore,
    usualStore,
    usualTotal,
    lifetimeCents: lifetime,
    marks: readPurchaseMarks(),
  });
  const receipt = tripReceipt({
    id: tripFingerprint(view.stores) || `trip-${Date.now()}`,
    at: Date.now(),
    stores: view.stores,
    total: estimatedTripTotal(view),
    savedCents: Math.round((Number(summary.savedVsSingle) || 0) * 100),
  });
  savePastTrip(localStorage, receipt);
  scheduleAccountSync();
  paintPastTrips();
  const single = summary.savedVsSingleLabel
    ? `<p>You save ${escapeHtml(summary.savedVsSingleLabel)} versus ${escapeHtml(summary.singleStore)} (${escapeHtml(summary.singleTotalLabel)}).</p>`
    : "";
  const usual = summary.savedVsUsualLabel
    ? `<p>You save ${escapeHtml(summary.savedVsUsualLabel)} versus your usual store, ${escapeHtml(summary.usualStore)}.</p>`
    : "";
  host.innerHTML = `<div class="list-head"><h2 id="trip-value-title">What this trip saved</h2><button type="button" class="text-btn" id="trip-value-close">Close</button></div>
    ${receiptCardHtml(receipt, escapeHtml)}
    ${single}
    ${usual}
    <p class="value-lifetime">Lifetime savings <strong>${escapeHtml(summary.lifetimeLabel)}</strong></p>
    <p class="muted">${escapeHtml(ESTIMATE_NOTE)}</p>
    <button type="button" class="ghost" id="back-to-trip">Back to my trip</button>`;
  $("trip-value-close")?.addEventListener("click", () => dialog.close());
  $("back-to-trip")?.addEventListener("click", () => {
    const backTo = dialog.dataset.returnStep || flowStep || "add";
    dialog.close();
    if (backTo !== flowStep) showStep(backTo, "user");
  });
  host.querySelector("[data-reuse-trip]")?.addEventListener("click", () => {
    dialog.close();
    reuseTrip(receipt);
  });
  handoffStatus = {
    kind: "trip-value",
    title: summary.savedVsSingleLabel ? `You saved ${summary.savedVsSingleLabel}` : "Trip saved",
    body: "This trip is in Past trips. Buy It Again will remember these items.",
    actions: [{ id: "dismiss", label: "Done", kind: "primary" }],
  };
  if (dialog?.open) dialog.close();
  if (flowStep !== "plan") showStep("plan", "handoff");
  else paintTrip();
}

function reuseTrip(receipt, { review = false } = {}) {
  const lines = reuseLines(receipt);
  if (!lines.length) {
    toast("That receipt has no items to shop again.");
    return;
  }
  for (const line of lines) {
    addProduct(customCatalogProduct(line.name), line.quantity, { quiet: true, skipAsk: true });
  }
  showStep(review ? "plan" : "add");
  renderEstimate();
  toast(lines.length === 1 ? "Added 1 item to your list." : `Added ${lines.length} items to your list.`);
  if (review) void planTrip({ stay: true });
}

function paintPastTrips() {
  const trips = readPastTrips(localStorage);
  const home = $("past-trips-home");
  if (home) home.innerHTML = pastTripsHomeHtml(trips.length);
  const sheet = $("past-trips-body");
  if (sheet) {
    const cards = trips.map((trip) => receiptCardHtml(trip, escapeHtml)).join("");
    const addSelected = trips.length > 1 ? `<button type="button" class="primary" id="past-add-selected">Add selected to my list</button>` : "";
    sheet.innerHTML = trips.length ? `${cards}${addSelected}` : pastTripsEmptyHtml();
  }
}

function proveTripFromReceipt(tripId, result) {
  const lines = Array.isArray(result?.lines) ? result.lines : [];
  if (!tripId || !lines.length) return false;
  if (result?.paper) {
    toast("Use digital order history. Paper receipts are a poor source.");
    return false;
  }
  const trip = readPastTrips(localStorage).find((row) => row.id === tripId);
  if (!trip) return false;
  const proof = reconcilePaidToPlanned(plannedLinesFromTrip(trip), lines);
  saveTripProof(localStorage, tripId, proof);
  scheduleAccountSync();
  paintPastTrips();
  return proof.matchedLines > 0;
}

function proveLatestTripFromReceipt(result) {
  const latest = readPastTrips(localStorage).find((row) => !row.proof);
  if (!latest) return;
  proveTripFromReceipt(latest.id, result);
}

async function comparePastTrip(tripId) {
  const field = document.querySelector(`[data-proof-text="${CSS.escape(tripId)}"]`);
  const text = field instanceof HTMLTextAreaElement ? field.value.trim() : "";
  if (!text) {
    toast("Paste digital order history to compare.");
    return;
  }
  try {
    const result = await postImport("/api/import/receipt", { text });
    if (proveTripFromReceipt(tripId, result)) toast("Compared paid prices with this plan.");
    else if (!result?.paper) toast(result?.error || "No matching priced lines on that order history.");
  } catch (error) {
    toast(error instanceof Error ? error.message : "We couldn't read that order history.");
  }
}

function openPastTrips() {
  paintPastTrips();
  const dialog = $("past-trips");
  if (dialog && !dialog.open) dialog.showModal();
}

function summaryLinePrice(entry) {
  const index = [...list.values()].indexOf(entry);
  const matched = matchPlanLinePrice(entry, currentTrip()?.stores || [], index);
  if (matched > 0) return matched;
  return catalogTripEstimate([entry]).total;
}

function openTripSummary() {
  const dialog = $("trip-summary");
  const host = $("trip-summary-body");
  if (!dialog || !host) return;
  const rows = [...list.values()];
  if (!rows.length) {
    host.innerHTML = `<p class="muted">Nothing in this trip yet.</p>`;
  } else {
    const catalog = catalogTripEstimate(rows);
    const lineTotal = rows.reduce((sum, entry) => sum + summaryLinePrice(entry), 0);
    const total = Number(lastBarTotal) > 0 ? lastBarTotal : lineTotal > 0 ? lineTotal : catalog.total;
    host.innerHTML = `<ul class="trip-summary-list">${rows
      .map((entry) => {
        const id = entry.itemId || entry.product?.id || "";
        const title = listItemTitle(entry.product).title;
        const price = summaryLinePrice(entry);
        return `<li>
          <span>${escapeHtml(title)}</span>
          <span>${price > 0 ? escapeHtml(money(price)) : ""}</span>
          <span class="stepper">
            <button type="button" data-summary-dec="${escapeHtml(id)}" aria-label="Decrease ${escapeHtml(title)}">−</button>
            <output>${entry.quantity}</output>
            <button type="button" data-summary-inc="${escapeHtml(id)}" aria-label="Increase ${escapeHtml(title)}">+</button>
          </span>
          <button type="button" class="text-btn" data-summary-remove="${escapeHtml(id)}">Remove</button>
        </li>`;
      })
      .join("")}</ul>${total > 0 ? `<p class="value-paid"><span>Estimated total <span class="before-tax">before tax</span></span><strong>${escapeHtml(money(total))}</strong></p>` : ""}`;
  }
  if (!dialog.open) dialog.showModal();
}

function openClearTrip() {
  const dialog = $("clear-trip");
  if (dialog && !dialog.open) dialog.showModal();
}

let completedListSave = null;

function listRowsForSave() {
  return [...list.values()]
    .map((entry) => ({
      name: entry.product?.familyName || entry.product?.catalogName || entry.product?.name || "",
      brand: entry.product?.brand || "",
      catalogId: String(entry.product?.id || ""),
      quantity: entry.quantity || 1,
    }))
    .filter((row) => row.name);
}

function estimatedTripTotal(view) {
  const stated = Number(view?.total);
  if (Number.isFinite(stated) && stated > 0) return Math.round(stated * 100) / 100;
  const cents = (view?.stores || []).reduce((sum, store) => sum + storeEstimateCents(store), 0);
  return Math.round(cents) / 100;
}

function finishCurrentTrip() {
  const view = currentTrip();
  if (!view?.stores?.length) {
    toast("Nothing to finish.");
    return;
  }
  const lines = view.stores.flatMap((store) => store.items || []);
  const comparison = singleStoreSavings(lines);
  const profile = getUserProfile(localStorage);
  const usualStore = profile.savings?.usualStore || profile.shopStores?.[0] || comparison.singleStore?.storeName || "";
  const realized = comparison.singleStore && Number(comparison.savings) > 0.009 ? Number(comparison.savings) : 0;
  const fingerprint = tripFingerprint(view.stores);
  const seenKey = "gg-savings-fingerprint";
  if (realized > 0 && localStorage.getItem(seenKey) !== fingerprint) {
    const next = addLifetimeSavings(profile, realized);
    saveUserProfile(localStorage, { ...profile, savings: { ...next, usualStore: usualStore || next.usualStore } });
    localStorage.setItem(seenKey, fingerprint);
    scheduleAccountSync();
  }
  const estimated = estimatedTripTotal(view);
  completedListSave = listRowsForSave();
  const receipt = tripReceipt({
    id: fingerprint || `trip-${Date.now()}`,
    at: Date.now(),
    stores: view.stores,
    total: estimated,
    savedCents: Math.round(realized * 100),
  });
  savePastTrip(localStorage, receipt);
  scheduleAccountSync();
  paintPastTrips();
  betaEvent("trip_completed");
  const snapshot = {
    entries: [...list.entries()],
    plan: lastOptimize,
    edits: { ...tripEdits, moves: { ...(tripEdits.moves || {}) } },
    step: flowStep,
    signature: listSignature(),
    zip: normalizeZip(zipEl?.value || ""),
  };
  const at = writeCompletedTrip(localStorage, Date.now());
  guide?.noteTrip?.({
    saved: realized,
    total: estimated,
    savedToPastTrips: true,
    items: lines.map((item) => ({
      name: item.name || item.familyName || "",
      quantity: item.quantity || 1,
    })),
  });
  explicitClear = true;
  tripEpoch += 1;
  list.clear();
  lastOptimize = null;
  clearPlanCache(localStorage);
  clearTripSnapshot(localStorage);
  try {
    localStorage.removeItem(HANDOFF_TRIP_KEY);
  } catch {
    /* private browsing */
  }
  saveList();
  enqueueTripWrite({ items: [], plan: null, step: "add", savedAt: at, completedAt: at, clearedAt: at });
  showStep("add", "user");
  renderEstimate();
  toastAction("Saved this trip to Past trips.", "Undo", () => {
    guide?.clearTrip?.();
    clearCompletedTrip(localStorage);
    for (const [id, entry] of snapshot.entries) {
      list.set(id, entry);
    }
    lastOptimize = snapshot.plan;
    tripEdits = snapshot.edits;
    explicitClear = false;
    saveList();
    if (snapshot.plan && planIsComplete(snapshot.plan)) {
      writePlanCache(localStorage, {
        signature: snapshot.signature,
        zip: snapshot.zip,
        payload: snapshot.plan,
        savedAt: snapshot.plan.pricedAt || Date.now(),
      });
    }
    enqueueTripWrite({
      items: snapshot.entries.map(([, entry]) => ({
        id: entry.product?.id,
        itemId: entry.itemId || entry.product?.id,
        name: entry.product?.familyName || entry.product?.name,
        quantity: entry.quantity,
      })),
      plan: snapshot.plan,
      step: snapshot.step === "shop" ? "shop" : "plan",
      savedAt: Date.now(),
    });
    showStep(snapshot.step === "shop" ? "shop" : "plan", "user");
    toast("Trip restored.");
  }, FINISH_TRIP_UNDO_MS);
}

function clearTripItems() {
  closeProductDetail(false);
  tripEpoch += 1;
  explicitClear = true;
  undoTrip = [...list.entries()];
  for (const [id, entry] of undoTrip) {
    entry.writtenAt = Date.now();
    queueWrite(entry, true);
    list.delete(id);
  }
  saveList();
  lastOptimize = null;
  clearPlanCache(localStorage);
  clearTripSnapshot(localStorage);
  const clearedAt = Date.now();
  try {
    localStorage.setItem("gg-trip-cleared", JSON.stringify({ at: clearedAt }));
    localStorage.removeItem(HANDOFF_TRIP_KEY);
  } catch {
    /* private browsing */
  }
  publishTripState();
  void pushAccountList();
  renderEstimate();
  if (document.body.dataset.tab === "account") {
    renderEstimate();
  } else if (flowStep === "plan" || flowStep === "shop") showStep("add", "user");
  else {
    if (flowStep === "plan") paintTrip();
    if (flowStep === "shop") renderShop();
  }
  toastAction("Trip cleared.", "Undo", () => {
    if (!undoTrip) return;
    for (const [id, entry] of undoTrip) {
      list.set(id, entry);
      queueWrite(entry, false);
    }
    undoTrip = null;
    saveList();
    renderEstimate();
    toast("Trip restored.");
  });
}

function setBusy(el, on) {
  if (!(el instanceof HTMLElement)) return;
  el.classList.toggle("is-busy", Boolean(on));
  if (on) el.setAttribute("aria-busy", "true");
  else el.removeAttribute("aria-busy");
}

function hidePullStatus() {
  pullActive = false;
  pullStart = null;
  pullTravel = 0;
  const status = $("pull-status");
  if (status) status.hidden = true;
}

function syncPullStatus() {
  const status = $("pull-status");
  if (!status) return;
  const label = pullStatusText(pullTravel, pullActive);
  status.hidden = !label;
  if (label) status.textContent = label;
}

function markStoreHandoff(storeName, kind = "store") {
  const store = String(storeName || "Walmart");
  const mode = kind === "coupons" ? "coupons" : kind === "cart" ? "cart" : "store";
  const at = Date.now();
  try {
    sessionStorage.setItem(WALMART_RETURN_KEY, store);
    localStorage.setItem("gg-handoff-pending", JSON.stringify({ store, kind: mode, at }));
  } catch {
    /* private browsing */
  }
  returnWatch = armHandoff(returnWatch, { store, kind: mode, at });
  beginHandoffReturned(at);
  captureHandoffTrip(store, mode);
  try {
    tripChannel?.postMessage({ type: "gg-handoff", store, kind: mode, at: Date.now() });
  } catch {
    /* no channel */
  }
}

function markWalmartHandoff(url) {
  markStoreHandoff("Walmart", "cart");
  markPurchase("Walmart", "sent");
  const store = walmartStoreNow();
  saveWalmartCartHandoff(localStorage, {
    lines: walmartSentLines(store),
    unsent: walmartUnsentNames(store),
    url: url || store?.handoff?.action?.url || "",
    at: Date.now(),
  });
}

function walmartStoreNow() {
  const stores = currentTrip()?.stores || lastOptimize?.stores || [];
  return stores.find((store) => /walmart/i.test(String(store?.storeName || ""))) || null;
}

function walmartBannerNow() {
  return walmartBannerHtml(readWalmartCart(localStorage));
}

function openWalmartChecklist(record) {
  const dialog = $("walmart-return-check");
  const body = $("walmart-return-body");
  const list = $("walmart-return-list");
  const result = $("walmart-return-saved");
  const save = $("walmart-return-save");
  if (dialog && list) {
    if (body) {
      body.textContent =
        "Walmart does not report the cart back. Check each line that landed. Unchecked lines are marked skipped.";
    }
    list.innerHTML = walmartChecklistHtml(record);
    if (result) {
      result.hidden = true;
      result.innerHTML = "";
    }
    if (save) save.hidden = false;
    const done = $("walmart-return-done");
    const skip = $("walmart-return-skip");
    const dismiss = $("walmart-return-dismiss");
    if (done) done.hidden = true;
    if (skip) skip.hidden = false;
    if (dismiss) dismiss.hidden = false;
  }
  handoffStatus = {
    kind: "walmart-return",
    title: "Did your Walmart cart look right?",
    body: "Walmart does not report the cart back. Confirm it, or fix any missing lines.",
    actions: [
      { id: "walmart-yes", label: "Yes", kind: "primary" },
      { id: "walmart-fix", label: "Fix", kind: "ghost" },
    ],
  };
  if (dialog?.open) dialog.close();
  if (flowStep !== "plan") showStep("plan", "handoff");
  else paintTrip();
}

function maybeShowWalmartReturn(source) {
  const record = readWalmartCart(localStorage);
  const decision = walmartReturnDecision(record, {
    source,
    visibility: document.visibilityState,
    sheetOpen: handoffSheetOpen(),
  });
  if (!decision.show) return false;
  emitHandoffReturned();
  openWalmartChecklist(record);
  return true;
}

function applyWalmartChecks(record) {
  if (!record || record.status !== "confirmed") return;
  const id = tripId() || "gg-trip";
  for (const line of record.lines || []) {
    const added = record.added.includes(line.id);
    if (line.lineId) {
      writeCheck(localStorage, id, line.lineId, added);
      if (added) shopChecked.add(line.lineId);
      else shopChecked.delete(line.lineId);
    }
  }
}

function saveWalmartChecklist() {
  const dialog = $("walmart-return-check");
  const boxes = dialog ? [...dialog.querySelectorAll("[data-walmart-line]")] : [];
  const added = boxes.filter((box) => box instanceof HTMLInputElement && box.checked).map((box) => box.getAttribute("data-walmart-line") || "");
  const record = confirmWalmartCart(localStorage, added);
  applyWalmartChecks(record);
  const result = $("walmart-return-saved");
  const list = $("walmart-return-list");
  const save = $("walmart-return-save");
  if (list) list.innerHTML = "";
  if (result) {
    result.hidden = false;
    result.innerHTML = `${walmartResultHtml(record)}<p class="muted">${escapeHtml(walmartSummaryText(record))}</p>`;
  }
  if (save) save.hidden = true;
  const done = $("walmart-return-done");
  const skip = $("walmart-return-skip");
  const dismiss = $("walmart-return-dismiss");
  if (done) done.hidden = false;
  if (skip) skip.hidden = true;
  if (dismiss) dismiss.hidden = true;
  if (flowStep === "plan" && lastOptimize) paintTrip();
  if (flowStep === "shop") renderShop();
}

function closeWalmartChecklist(choice) {
  deferWalmartCart(localStorage, choice);
  $("walmart-return-check")?.close();
  if (flowStep === "plan" && lastOptimize) paintTrip();
  if (flowStep === "shop") renderShop();
}

function takeWalmartReturn() {
  let pending = "";
  try {
    pending = sessionStorage.getItem(WALMART_RETURN_KEY) || "";
    if (pending) sessionStorage.removeItem(WALMART_RETURN_KEY);
  } catch {
    pending = "";
  }
  return pending;
}

function takeHandoffPending() {
  const fromSession = takeWalmartReturn();
  let pending = null;
  try {
    pending = JSON.parse(localStorage.getItem("gg-handoff-pending") || "null");
    if (pending) localStorage.removeItem("gg-handoff-pending");
  } catch {
    pending = null;
  }
  if (pending?.store) return pending;
  if (!fromSession) return null;
  return { store: fromSession === "1" ? "Walmart" : fromSession, kind: "store" };
}

function showStoreReturn(store, kind = "store") {
  const name = store === "1" ? "Walmart" : displayStoreName(store || "the store");
  showReturnBanner = false;
  const dialog = $("store-return");
  const title = $("store-return-title");
  const body = dialog?.querySelector("p");
  if (dialog && title) {
    dialog.dataset.store = name;
    dialog.dataset.kind = kind;
    if (kind === "coupons") {
      title.textContent = "Did you finish clipping?";
      if (body) body.textContent = `Clipping stays on ${name}. Grocery Gitter cannot clip coupons for you.`;
    } else {
      title.textContent = `Did you finish at ${name}?`;
      if (body) body.textContent = "A website can't come back from the store on its own.";
    }
  }
  if (/walmart/i.test(name) && kind !== "coupons") {
    openWalmartChecklist(readWalmartCart(localStorage) || { lines: [] });
    return;
  }
  handoffStatus = {
    kind: kind === "coupons" ? "coupons-return" : "store-return",
    title: kind === "coupons" ? "Did you finish clipping?" : `Did you finish at ${name}?`,
    body: kind === "coupons" ? `Clipping stays on ${name}.` : "Still shopping keeps this trip. I finished saves it to Past trips.",
    actions: [
      { id: "still-shopping", label: "Still shopping", kind: "ghost" },
      { id: "finished", label: "I finished", kind: "primary" },
    ],
  };
  if (dialog?.open) dialog.close();
  if (flowStep !== "plan") showStep("plan", "handoff");
  else paintTrip();
}

function showWalmartReturn() {
  /* Scroll, focus, and pageshow used to call this. The finish sheet
     opens only from maybeShowReturnPrompt after a real leave. */
}

function noteAppHidden() {
  if (document.visibilityState === "hidden") sawAppHidden = true;
}

function noteAppVisible() {
  if (flowStep === "shop") void engageWake();
  rehydrateTrip();
}

function showKrogerConnected() {
  const card = document.getElementById("connect-confirm");
  if (!(card instanceof HTMLElement)) return;
  card.hidden = false;
  window.setTimeout(() => {
    card.hidden = true;
  }, 2000);
}

let krogerJustConnected = false;

function toastShellUpdate() {
  try {
    if (localStorage.getItem(SHELL_UPDATED_KEY) !== "1") return;
    localStorage.removeItem(SHELL_UPDATED_KEY);
  } catch {
    return;
  }
  if (krogerJustConnected) return;
  toast("Updated.", 2400);
}

function shellFlag(key) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function setShellFlag(key, on) {
  try {
    if (on) sessionStorage.setItem(key, "1");
    else sessionStorage.removeItem(key);
  } catch {
    /* private browsing */
  }
}

function markShellPending() {
  try {
    localStorage.setItem(SHELL_UPDATED_KEY, "1");
  } catch {
    /* private browsing */
  }
  setShellFlag("gg-apply-shell", true);
}

function applyShellOnOpen() {
  const homeScreen =
    pwaInstallApplies(typeof navigator === "undefined" ? "" : navigator.userAgent) &&
    isHomeScreenApp(
      typeof navigator === "undefined" ? null : navigator,
      typeof window.matchMedia === "function" ? (query) => window.matchMedia(query) : undefined
    );
  if (
    !shouldApplyShellUpdate({
      pending: shellFlag("gg-apply-shell"),
      hidden: document.visibilityState === "hidden",
      homeScreen,
      alreadyReloaded: shellFlag("gg-shell-reloaded"),
      sawHidden: sawAppHidden,
    })
  ) {
    return;
  }
  setShellFlag("gg-shell-reloaded", true);
  setShellFlag("gg-apply-shell", false);
  window.location.reload();
}

function nudgeShell(registration) {
  if (!registration) return;
  if (registration.waiting && navigator.serviceWorker.controller) {
    registration.waiting.postMessage({ type: "skip-waiting" });
  }
  void registration.update().catch(() => {});
}

function watchShellUpdates() {
  if (isNative() || !("serviceWorker" in navigator)) return;
  let hadController = Boolean(navigator.serviceWorker.controller);
  /** @type {ServiceWorkerRegistration | null} */
  let registration = null;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) {
      hadController = true;
      return;
    }
    if (shellFlag("gg-shell-reloaded")) return;
    markShellPending();
    // A tap can focus the window. Reloading here would swallow that tap.
    if (document.visibilityState === "hidden") return;
  });
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type === "price-alerts") void openAlerts(true);
    if (event.data?.type === "shell-updated" && hadController && !shellFlag("gg-shell-reloaded")) markShellPending();
  });
  const onOpen = () => {
    nudgeShell(registration);
    applyShellOnOpen();
  };
  window.addEventListener("pageshow", onOpen);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") onOpen();
  });
  navigator.serviceWorker
    .register("/sw.js", { updateViaCache: "none" })
    .then((next) => {
      registration = next;
      nudgeShell(next);
      next.addEventListener("updatefound", () => {
        const worker = next.installing;
        if (!worker) return;
        worker.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            worker.postMessage({ type: "skip-waiting" });
          }
        });
      });
    })
    .catch(() => {});
}

let landedFromKroger = false;
/** @type {Promise<void> | null} */
let krogerWatch = null;

function krogerConnectedNow() {
  try {
    return localStorage.getItem(KROGER_CONNECTED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Drop sign-in sheets, the drawer scrim, and scroll locks so the dock can take taps. */
function releasePageForTaps(keepIds) {
  const keep = keepIds instanceof Set ? keepIds : new Set();
  document.querySelectorAll("dialog[open]").forEach((dialog) => {
    if (keep.has(dialog.id)) return;
    try {
      dialog.close();
    } catch {
      /* already closing */
    }
  });
  document.querySelector(".filters")?.classList.remove("open");
  document.querySelector(".list-panel")?.classList.remove("open");
  $("filters-open")?.setAttribute("aria-expanded", "false");
  $("list-toggle")?.setAttribute("aria-expanded", "false");
  closeDrawer({ restoreFocus: false });
  const scrim = $("drawer-scrim");
  if (scrim) scrim.hidden = true;
  document.body.inert = false;
  document.querySelector(".shell")?.removeAttribute("inert");
  document.body.style.overflow = "";
  document.documentElement.style.overflow = "";
  document.body.style.position = "";
  document.body.style.pointerEvents = "";
  document.documentElement.style.pointerEvents = "";
  document.body.classList.remove("modal-open");
}

function paintKrogerConnected(connected) {
  const on = Boolean(connected);
  const card = $("kroger-card");
  if (card) card.hidden = !on;
  const line = $("settings-kroger");
  const connect = $("settings-kroger-connect");
  const ready = $("settings-kroger-ready");
  const settingsSend = $("settings-kroger-send");
  if (ready && settingsSend && !ready.querySelector("[data-coupon-callout]")) {
    settingsSend.insertAdjacentHTML("beforebegin", cartCouponCallout("Kroger", couponPageFor("Kroger"), krogerBannerName()));
  }
  const banner = krogerBannerName();
  const status = $("account-kroger-status");
  if (on) {
    if (line) line.textContent = `${banner} connected`;
    if (connect) connect.hidden = true;
    if (ready) ready.hidden = false;
    if (status) status.textContent = `${banner} is signed in on this phone.`;
  } else if (status) {
    status.textContent = `${banner} sign-in is optional. Connect when you want cart handoff.`;
  }
  const connectBtn = $("account-kroger-connect");
  if (connectBtn) {
    connectBtn.hidden = on;
    const label = connectBtn.querySelector("span:last-child");
    if (label) label.textContent = `Connect ${banner}`;
  }
}

function rememberKrogerConnected() {
  try {
    localStorage.setItem(KROGER_CONNECTED_KEY, "1");
  } catch {
    /* private browsing */
  }
  paintKrogerConnected(true);
  if (flowStep === "plan" && lastOptimize) paintTrip();
  if (flowStep === "shop") renderShop();
}

function krogerBannerHtml() {
  return "";
}

let krogerRetry = null;
let handoffStatus = null;
let instoreReturnTab = "compare";

function paintHandoffStatus() {
  return handoffStatusHtml(handoffStatus);
}

function setHandoffStatus(next) {
  handoffStatus = next;
  if (flowStep === "plan") paintTrip();
  else if (flowStep === "shop") renderShop();
}

function bindHandoffStatusActions() {
  tripEl?.querySelectorAll("[data-handoff-action]").forEach((node) => {
    node.addEventListener("click", (event) => {
      const id = node.getAttribute("data-handoff-action") || "";
      if (id === "open-cart") return;
      event.preventDefault();
      if (id === "dismiss" || id === "walmart-yes") {
        if (id === "walmart-yes") {
          const record = readWalmartCart(localStorage);
          const added = (record?.lines || []).map((line) => line.id);
          const confirmed = confirmWalmartCart(localStorage, added);
          applyWalmartChecks(confirmed);
        }
        handoffStatus = null;
        paintTrip();
        return;
      }
      if (id === "walmart-fix") {
        const record = readWalmartCart(localStorage);
        handoffStatus = {
          kind: "walmart-fix",
          title: "Which Walmart items landed?",
          body: "Uncheck anything that did not make the cart.",
          actions: [
            { id: "walmart-save", label: "Save cart check", kind: "primary" },
            { id: "dismiss", label: "Skip", kind: "ghost" },
          ],
          lines: record?.lines || [],
        };
        paintTrip();
        const host = tripEl?.querySelector("#handoff-status");
        if (host && record?.lines?.length) {
          host.insertAdjacentHTML(
            "beforeend",
            `<ul class="walmart-check-list">${record.lines
              .map(
                (line) =>
                  `<li><label class="check-row"><input type="checkbox" data-walmart-line="${escapeHtml(line.id)}" checked /> ${escapeHtml(line.name || "Item")}</label></li>`
              )
              .join("")}</ul>`
          );
        }
        bindHandoffStatusActions();
        return;
      }
      if (id === "walmart-save") {
        const boxes = [...(tripEl?.querySelectorAll("[data-walmart-line]") || [])];
        const added = boxes.filter((box) => box instanceof HTMLInputElement && box.checked).map((box) => box.getAttribute("data-walmart-line") || "");
        const confirmed = confirmWalmartCart(localStorage, added);
        applyWalmartChecks(confirmed);
        handoffStatus = {
          kind: "walmart-saved",
          title: "Walmart cart check saved",
          body: "",
          actions: [{ id: "dismiss", label: "Done", kind: "primary" }],
        };
        paintTrip();
        return;
      }
      if (id === "retry" && typeof krogerRetry === "function") {
        krogerRetry();
        return;
      }
      if (id === "connect") {
        $("connect-sheet")?.showModal?.();
        return;
      }
      if (id === "finished") {
        handoffStatus = null;
        if (typeof finishCurrentTrip === "function") finishCurrentTrip();
        return;
      }
      if (id === "still-shopping") {
        handoffStatus = null;
        paintTrip();
      }
    });
  });
}

function krogerSentNames() {
  const stores = lastOptimize?.stores || [];
  const kroger = stores.find((store) => /kroger/i.test(String(store?.storeName || "")));
  const items = kroger?.items?.length ? kroger.items : stores.flatMap((store) => store.items || []);
  return items.map((item) => String(item?.name || "").trim()).filter(Boolean);
}

let checkedOutClosing = false;

async function markCheckedOut(store) {
  checkedOutClosing = true;
  $("cart-ready")?.close();
  if (typeof finishCurrentTrip === "function") {
    finishCurrentTrip();
    return "hook";
  }
  return finishCheckedOut(
    {
      completeTrip: completionHook(globalThis) || undefined,
      didYouFinish(name) {
        markPurchase(name, "bought");
        showTripValue();
      },
    },
    store || "Kroger"
  );
}

function openCartReady(storeName, { error = "", retry = null, summary = "", items = [] } = {}) {
  const dialog = $("cart-ready");
  const title = $("cart-ready-title");
  const body = $("cart-ready-body");
  const again = $("cart-ready-retry");
  const sent = $("cart-ready-sent");
  const note = $("cart-ready-note");
  const open = $("cart-ready-open");
  const checked = $("cart-ready-checked");
  const store = displayStoreName(storeName || "store");
  const ready = !error && /kroger|ralphs|harris|king|fry|fred|smith|mariano|pick|metro|dillon|qfc|food/i.test(storeName || store);
  const names = (items || []).map((item) => String(item || "").trim()).filter(Boolean);
  if (title) title.textContent = error ? `Couldn't send to ${store}` : summary || "Your cart is ready";
  if (body) {
    body.textContent = error
      ? friendlyCartError(error)
      : "Stay here to send another store. Open the store cart when you want to check out.";
  }
  if (sent) {
    sent.hidden = !(ready && names.length);
    sent.innerHTML = ready ? sentItemsHtml(names) : "";
  }
  if (note) note.hidden = !ready;
  const minimumNote = $("cart-ready-minimum");
  if (minimumNote) {
    minimumNote.innerHTML = error ? "" : handoffMinimumHtml(tripStoreFromName(storeName), readOrderMinimum(localStorage), escapeHtml);
  }
  if (open) {
    open.hidden = !ready;
    open.href = allowedKrogerCartUrl(localBanner?.cartUrl);
    open.textContent = openBannerCartLabel(krogerBannerName());
  }
  if (checked) checked.hidden = !ready;
  if (again) again.hidden = !retry;
  krogerRetry = retry;
  const count = names.length || Number(readKrogerTrip(localStorage)?.itemCount) || 0;
  handoffStatus = error
    ? {
        kind: "kroger-error",
        title: `Couldn't send to ${store}`,
        body: friendlyCartError(error),
        actions: retry ? [{ id: "retry", label: "Retry", kind: "primary" }] : [{ id: "dismiss", label: "Dismiss", kind: "ghost" }],
      }
    : {
        kind: "kroger-ready",
        title: addedToBannerCartCopy(count || names.length, krogerBannerName()),
        body: summary && !/added to your/i.test(summary) ? summary : "Open the cart when you are ready to check out.",
        actions: [
          { id: "open-cart", label: openBannerCartLabel(krogerBannerName()), kind: "primary", href: allowedKrogerCartUrl(localBanner?.cartUrl) },
          { id: "dismiss", label: "Stay here", kind: "ghost" },
        ],
      };
  if (dialog?.open) dialog.close();
  if (flowStep !== "plan") showStep("plan", "handoff");
  else paintTrip();
}

function shortenForSearch(value) {
  const text = String(value || "")
    .split("|")[0]
    .replace(/\([^)]*\)/g, " ")
    .replace(/[®™©]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.split(" ").slice(0, 6).join(" ");
}

function krogerUnpricedHtml(items) {
  const names = (items || []).map((name) => String(name || "").trim()).filter(Boolean);
  if (!names.length) return "";
  const rows = names
    .map(
      (name) =>
        `<li><span>${escapeHtml(name)}</span> <button type="button" class="text-btn" data-kroger-sub="${escapeHtml(name)}">Choose a substitute</button></li>`
    )
    .join("");
  return `<section class="kroger-unpriced"><p>A few items couldn't be priced at Kroger.</p><ul>${rows}</ul></section>`;
}

function calmPlanError(message) {
  const text = String(message || "");
  if (/products request failed|locations request failed/i.test(text)) {
    return "A few items couldn't be priced at Kroger.";
  }
  return text;
}

function betaEvent(name) {
  try {
    document.dispatchEvent(new CustomEvent("gg-beta-event", { detail: name }));
  } catch {
    /* product counters are optional */
  }
}

let handoffReturnedGuard = readHandoffReturned(typeof sessionStorage !== "undefined" ? sessionStorage : null);

function beginHandoffReturned(token) {
  handoffReturnedGuard = startHandoffReturned(handoffReturnedGuard, token || Date.now());
  writeHandoffReturned(typeof sessionStorage !== "undefined" ? sessionStorage : null, handoffReturnedGuard);
}

function emitHandoffReturned() {
  const next = noteHandoffReturned(handoffReturnedGuard);
  handoffReturnedGuard = next.state;
  writeHandoffReturned(typeof sessionStorage !== "undefined" ? sessionStorage : null, handoffReturnedGuard);
  if (next.emit) betaEvent("handoff_returned");
}

const FIRST_ITEM_KEY = "gg-first-item";

function noteFirstItemAdded() {
  try {
    if (localStorage.getItem(FIRST_ITEM_KEY) === "1") return;
    localStorage.setItem(FIRST_ITEM_KEY, "1");
  } catch {
    /* private browsing still counts this session's first add */
  }
  betaEvent("first_item_added");
}

function friendlyCartError(message) {
  const text = String(message || "").trim();
  if (!text || /invalid response|upstream|authorize\.json|^\{|products request failed|locations request failed/i.test(text)) {
    return "Kroger didn't open. Nothing was added to your cart.";
  }
  return text;
}

let pendingKrogerReturn = null;
let profileConnectResume = false;
let profileConnectHandoff = false;

function applyKrogerReturn(parsed) {
  if (!parsed) return;
  profileConnectHandoff = false;
  let marker = "";
  try {
    marker = sessionStorage.getItem("gg-profile-connect") || "";
    if (marker) sessionStorage.removeItem("gg-profile-connect");
  } catch {
    /* private browsing */
  }
  if (marker === "connected" && parsed.kind === "connected") {
    profileConnectResume = true;
    krogerJustConnected = true;
    rememberKrogerConnected();
    showKrogerConnected();
    profileUi?.resumeAfterConnect?.();
    return;
  }
  if (marker === "connected" && parsed.kind !== "added") {
    profileConnectHandoff = true;
    toast(parsed.kind === "error" ? parsed.message || "Kroger sign-in was cancelled." : "Kroger sign-in was not finished.");
    return;
  }
  landedFromKroger = true;
  emitHandoffReturned();
  if (parsed.kind === "added") {
    const saved = readKrogerTrip(localStorage);
    toast(krogerAddedConfirmation(parsed.message, saved?.itemCount), 5000);
    betaEvent("kroger_cart_sent");
  }
  try {
    localStorage.setItem(ONBOARDING_KEY, "1");
  } catch {
    /* private browsing */
  }
  if (!listReady) {
    pendingKrogerReturn = parsed;
    // The callback can arrive while boot is still fetching. Land on Review
    // (or In-store) immediately so a slow list restore cannot leave Build up.
    const saved = readKrogerTrip(localStorage);
    releasePageForTaps(new Set(["cart-ready", "handoff-return"]));
    if (krogerReturnMarksConnected(parsed.kind)) rememberKrogerConnected();
    showStep(saved?.step === "shop" ? "shop" : "plan", "handoff");
    return;
  }
  finishKrogerReturn(parsed);
}

function finishKrogerReturn(parsed) {
  const saved = readKrogerTrip(localStorage);
  releasePageForTaps(new Set(["cart-ready"]));
  if (krogerReturnMarksConnected(parsed.kind)) rememberKrogerConnected();
  if (saved?.plan) {
    lastOptimize = saved.plan;
    tripEdits = {
      ...tripEdits,
      lockedStore: saved.edits?.lockedStore || null,
      moves: { ...(saved.edits?.moves || {}) },
      fewerStops: Boolean(saved.edits?.fewerStops),
      ...(saved.edits?.planMode ? { planMode: saved.edits.planMode } : {}),
    };
  } else if (!lastOptimize) {
    loadCachedTrip();
  }
  const landing = saved?.step === "shop" ? "shop" : "plan";
  showStep(landing, "handoff");
  guide?.holdAfterReturn?.();
  const openingSheet = parsed.kind === "added" || parsed.kind === "error";
  const y = scrollRestoreOffset(saved?.scroll, window.scrollY || 0, { sheetOpen: openingSheet, touching: false });
  if (y != null) window.scrollTo(0, y);
  clearKrogerTrip(localStorage);
  if (parsed.kind === "added") {
    const confirmation = krogerAddedConfirmation(parsed.message, saved?.itemCount);
    const summary = /items sent|couldn't be matched/i.test(parsed.message || "") ? parsed.message : confirmation;
    markPurchase("Kroger", "confirmed");
    if (finishOnReturn) {
      finishOnReturn = false;
      void markCheckedOut("Kroger");
      return;
    }
    openCartReady("Kroger", { summary, items: krogerSentNames() });
    $("cart-ready")?.addEventListener(
      "close",
      () => {
        if (checkedOutClosing) {
          checkedOutClosing = false;
          return;
        }
        showTripValue();
      },
      { once: true }
    );
    return;
  }
  if (parsed.kind === "error") {
    openCartReady("Kroger", {
      error: parsed.message,
      retry: () => {
        const button = document.querySelector("[data-kroger], [data-kroger-send], #kroger-send");
        const store = button?.getAttribute?.("data-kroger") || "Kroger";
        if (button) void startKroger(store, button);
      },
    });
    return;
  }
  toast(parsed.message, 6500);
}

function showKrogerLeaveNote(_button) {
  toast(KROGER_LEAVE_NOTE, 6000);
}

function paintKrogerSend(button, phase) {
  if (!(button instanceof HTMLElement)) return;
  const patch = krogerSendPatch(phase, { connected: krogerConnectedNow() });
  button.textContent = patch.text;
  button.disabled = patch.disabled;
  if (patch.busy) button.setAttribute("aria-busy", "true");
  else button.removeAttribute("aria-busy");
  button.setAttribute("aria-label", patch.ariaLabel);
  button.classList.remove("is-busy");
}

function rememberKrogerHandoff(itemCount) {
  rememberTrip();
  try {
    localStorage.setItem(STEP_KEY, flowStep);
  } catch {
    /* private browsing */
  }
  saveKrogerTrip(localStorage, {
    step: flowStep,
    scroll: window.scrollY || 0,
    itemCount,
    plan: lastOptimize,
    edits: tripEdits,
    checks: readChecks(localStorage, tripId()),
    itemChecks: readItemChecks(localStorage),
  });
  const at = Date.now();
  returnWatch = armHandoff(returnWatch, { store: "Kroger", kind: "cart", at });
  beginHandoffReturned(at);
  captureHandoffTrip("Kroger", "cart");
}

function watchKrogerPopup(popup) {
  const timer = window.setInterval(() => {
    if (!popup || popup.closed) {
      window.clearInterval(timer);
      const saved = readKrogerTrip(localStorage);
      if (saved?.step && flowStep !== saved.step) showStep(saved.step, "handoff");
      return;
    }
    let parsed = null;
    try {
      parsed = parseKrogerReturn(popup.location.href);
    } catch {
      return;
    }
    if (!parsed) return;
    window.clearInterval(timer);
    try {
      popup.close();
    } catch {
      /* popup already gone */
    }
    applyKrogerReturn(parsed);
  }, 400);
}

async function openKrogerLogin(url) {
  const mode = krogerLoginMode({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: pwaInstallApplies(navigator.userAgent) && isHomeScreenApp(navigator, (query) => window.matchMedia(query)),
  });
  if (mode === "bridge") {
    openStoreHandoff(url, "Kroger", "store");
    return;
  }
  if (mode === "popup") {
    const popup = window.open(url, "kroger-login", "popup,width=480,height=720");
    if (popup) {
      watchKrogerPopup(popup);
      return;
    }
  }
  window.location.assign(url);
}

/** OAuth callback lands on /?kroger=connected|added|error&step=…&message=… */
let finishOnReturn = false;

function consumeKrogerReturn() {
  const parsed = parseKrogerReturn(window.location.search);
  if (!parsed) {
    try {
      sessionStorage.removeItem("gg-profile-connect");
    } catch {
      /* private browsing */
    }
    return;
  }
  const params = new URLSearchParams(window.location.search);
  finishOnReturn = params.get("checkedOut") === "1";
  params.delete("kroger");
  params.delete("message");
  params.delete("step");
  params.delete("checkedOut");
  const query = params.toString();
  const next = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
  history.replaceState({}, "", next);
  const kind = parsed.kind === "added" ? "cart" : "store";
  const shared = publishHandoff("Kroger", kind, { phase: "returned", message: parsed.message });
  applyKrogerReturn(parsed);
  if (profileConnectResume || profileConnectHandoff) return;
  const copy = returnScreenCopy("Kroger", kind);
  showHandoffReturn(copy.title, copy.body);
  if (shared.plan.tryClose && callbackCanClose(window.opener)) window.close();
}

function showHandoffReturn(title, body) {
  const dialog = $("handoff-return");
  const heading = $("handoff-return-title");
  const text = $("handoff-return-body");
  if (heading) heading.textContent = title;
  if (text) text.textContent = body;
  if (handoffStatus?.kind === "kroger-ready" || handoffStatus?.kind === "walmart-return") {
    if (dialog?.open) dialog.close();
    return;
  }
  handoffStatus = {
    kind: "handoff-return",
    title: title || "Back in Grocery Gitter",
    body: body || "Your list is still here.",
    actions: [{ id: "dismiss", label: "Continue", kind: "primary" }],
  };
  if (dialog?.open) dialog.close();
  if (flowStep === "plan") paintTrip();
}

function rehydrateTrip() {
  if (!(storedListCount() > 0) || list.size > 0) {
    if (flowStep === "plan" && lastOptimize) paintTrip();
    if (flowStep === "shop" && lastOptimize) renderShop();
    return;
  }
  hydrateListFromStorage();
  loadCachedTrip();
  syncStepVisibility();
  renderEstimate();
  if (flowStep === "plan") paintTrip();
  if (flowStep === "shop") renderShop();
  paintPlanBar();
}

function listenForTripTabs() {
  if (tripChannel) return;
  try {
    tripChannel = new BroadcastChannel(TRIP_CHANNEL);
    tripChannel.onmessage = (event) => {
      const handoff = handoffResultMessage(event.data);
      if (handoff) {
        rehydrateTrip();
        return;
      }
      if (event.data?.type === "gg-state") rehydrateTrip();
    };
  } catch {
    tripChannel = null;
  }
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const handoff = handoffResultMessage(event.data);
    if (!handoff) return;
    rehydrateTrip();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === LIST_KEY) rehydrateTrip();
    if (event.key === HANDOFF_RESULT_KEY) applySharedHandoff();
  });
  window.addEventListener("pageshow", () => rehydrateTrip());
}

async function refreshKrogerFromServer() {
  try {
    const response = await apiFetch("/api/kroger/auth-status", {
      headers: { Accept: "application/json" },
      credentials: "include",
    });
    const body = await response.json().catch(() => ({}));
    if (body.connected) {
      rememberKrogerConnected();
      return;
    }
    if (response.ok && body.oauthConfigured && body.connected === false && !apiOrigin()) {
      try {
        localStorage.removeItem(KROGER_CONNECTED_KEY);
      } catch {
        /* private browsing */
      }
    }
  } catch {
    /* the phone can still show the connected state from this device */
  }
  paintKrogerConnected(krogerConnectedNow());
}

async function armKrogerBrowserWatch() {
  const browser = window.Capacitor?.Plugins?.Browser;
  if (!isNative() || !browser?.addListener || krogerWatch) return;
  let sawCode = false;
  let applied = false;
  /** @type {Array<{ remove?: () => Promise<void> | void }>} */
  const handles = [];
  const stop = async () => {
    krogerWatch = null;
    for (const handle of handles.splice(0)) {
      try {
        await handle.remove?.();
      } catch {
        /* listener already removed */
      }
    }
  };
  const applyOnce = (parsed) => {
    if (!parsed || applied) return;
    applied = true;
    applyKrogerReturn(parsed);
  };
  krogerWatch = Promise.resolve();
  try {
    handles.push(
      await browser.addListener("browserPageLoaded", (event) => {
        const url = String(event?.url || "");
        if (krogerCallbackSucceeded(url)) sawCode = true;
        if (!krogerBrowserShouldClose(url)) return;
        applyOnce(parseKrogerReturn(url));
        void browser.close?.();
        void stop();
      })
    );
    handles.push(
      await browser.addListener("browserFinished", () => {
        if (!applied && sawCode) {
          applyOnce({
            kind: "connected",
            message: "Kroger connected.",
            step: "plan",
          });
        } else {
          releasePageForTaps();
        }
        void refreshKrogerFromServer();
        void stop();
      })
    );
  } catch {
    krogerWatch = null;
  }
}

function readSessionToken() {
  return localStorage.getItem(SESSION_KEY) || "";
}

function apiFetch(path, init = {}) {
  const headers = new Headers(init.headers || {});
  const token = readSessionToken();
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);
  return globalThis.fetch(apiUrl(path), {
    ...init,
    headers,
    credentials: init.credentials ?? (apiOrigin() ? "omit" : "include"),
  });
}

function readStoredJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function readDisplayName() {
  const typed = $("display-name")?.value;
  const value = String(typed ?? localStorage.getItem(NAME_KEY) ?? "").trim().slice(0, 40);
  return value;
}

function readOwned() {
  const owned = readStoredJson(OWNER_KEY);
  if (!owned?.ownerToken || !owned?.shareToken) return null;
  return owned;
}

function rememberOwner(shareToken, ownerToken) {
  localStorage.setItem(OWNER_KEY, JSON.stringify({ shareToken, ownerToken }));
}

function rememberSession(state) {
  if (!state?.shareToken) {
    localStorage.removeItem(SHARE_KEY);
    return;
  }
  localStorage.setItem(SHARE_KEY, JSON.stringify({ shareToken: state.shareToken }));
  if (state.role === "owner") {
    const owned = readOwned();
    if (owned?.ownerToken) rememberOwner(state.shareToken, owned.ownerToken);
  }
}

function ownerHeaders(token) {
  const owned = readOwned();
  if (owned?.ownerToken && owned.shareToken === token) return { "x-list-owner": owned.ownerToken };
  return {};
}

function listIsLocked() {
  return Boolean(shareState?.shareToken && !shareState.canEdit);
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  const copied = document.execCommand("copy");
  area.remove();
  if (!copied) throw new Error("Could not copy the link.");
}

function sourceLabel(source) {
  if (source === "live") return "Live";
  if (source === "partner_feed") return "Partner";
  if (source === "weekly_ad") return "Weekly ad, not shelf price";
  return "Demo";
}

function badgeLabel(source) {
  if (source === "weekly_ad") return "Weekly ad";
  return sourceLabel(source);
}

function bestOffer(product, store) {
  const offers = product.offers.filter((offer) => offer.availability !== "out_of_stock");
  const pool = store ? offers.filter((offer) => offer.storeName === store) : offers;
  return [...(pool.length ? pool : product.offers)].sort((a, b) => a.price - b.price)[0];
}

function randomId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `gg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function deviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = randomId();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

function savedListId() {
  let id = localStorage.getItem(LIST_ID_KEY);
  if (!id) {
    id = randomId();
    localStorage.setItem(LIST_ID_KEY, id);
  }
  return id;
}

function activeListId() {
  if (shareState?.shareToken && !shareState.revoked) return shareState.shareToken;
  return savedListId();
}

function alertFields(source, product) {
  const offer = product?.offers?.length ? bestOffer(product) : null;
  const stored = Number(source?.baselinePrice);
  return {
    baselinePrice: stored > 0 ? stored : offer?.price ?? null,
    baselineStore: source?.baselineStore || offer?.storeName || "",
    watch: source?.watch === "on" || source?.watch === "off" ? source.watch : "inherit",
    targetPrice: Number(source?.targetPrice) > 0 ? Number(source.targetPrice) : null,
  };
}

function findListEntry(id) {
  if (!id) return null;
  return list.get(id) || [...list.values()].find((entry) => entry.product?.id === id || entry.itemId === id) || null;
}

function storedListCount() {
  try {
    const rows = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
    return Array.isArray(rows) ? rows.filter((row) => row?.id || row?.itemId || row?.name).length : 0;
  } catch {
    return 0;
  }
}

function storedPreferredStores() {
  const pins = new Map();
  try {
    const rows = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
    if (!Array.isArray(rows)) return pins;
    for (const row of rows) {
      const store = String(row?.preferredStore || "").trim();
      if (!store) continue;
      if (row.itemId) pins.set(row.itemId, store);
      if (row.id) pins.set(row.id, store);
    }
  } catch {
    /* the current list is the source when storage is unreadable */
  }
  return pins;
}

function saveList() {
  if (deletingData) return;
  if (emptyMustNotReplace(storedListCount(), list.size, explicitClear)) return;
  const pins = storedPreferredStores();
  const rows = [...list.values()].map((entry) => ({
    id: entry.product.id,
    itemId: entry.itemId || entry.product.id,
    quantity: entry.quantity,
    checked: Boolean(entry.checked),
    addedBy: entry.addedBy,
    checkedBy: entry.checkedBy,
    writtenAt: entry.writtenAt || 0,
    name: entry.product.familyName || entry.product.name,
    catalogName: entry.product.catalogName || entry.product.name,
    familyName: entry.product.familyName || entry.product.name,
    brand: entry.product.brand,
    sizeLabel: entry.product.variantLabel || entry.product.sizeLabel,
    variantLabel: entry.product.variantLabel || entry.product.sizeLabel,
    preferredStore: entry.preferredStore || pins.get(entry.itemId) || pins.get(entry.product?.id) || "",
    offers: (entry.product?.offers || [])
      .filter((offer) => offer?.storeName)
      .slice(0, 8)
      .map((offer) => ({ storeName: offer.storeName, price: Number(offer.price) })),
    baselinePrice: entry.baselinePrice,
    baselineStore: entry.baselineStore,
    watch: entry.watch || "inherit",
    targetPrice: entry.targetPrice ?? null,
  }));
  localStorage.setItem(LIST_KEY, JSON.stringify(rows));
  if (list.size > 0) explicitClear = false;
  scheduleWatchSync();
  scheduleAccountSync();
  publishTripState();
}

function scheduleWatchSync() {
  if (!listReady) return;
  window.clearTimeout(watchTimer);
  watchTimer = window.setTimeout(() => void syncWatch(), 400);
}

async function syncWatch() {
  if (deletingData) return;
  const listOn = Boolean(listAlertsEl?.checked);
  const items = [];
  for (const entry of list.values()) {
    if (!(Number(entry.baselinePrice) > 0)) continue;
    items.push({
      productId: entry.product.id,
      name: entry.product.name,
      brand: entry.product.brand || "",
      watch: entry.watch || "inherit",
      baselinePrice: entry.baselinePrice,
      baselineStore: entry.baselineStore || "",
      targetPrice: entry.targetPrice ?? null,
    });
  }
  const active = listOn || items.some((item) => item.watch === "on");
  if (!active && localStorage.getItem(SYNC_FLAG) !== "1") return;
  const zip = normalizeZip(zipEl.value);
  const listId = activeListId();
  const previous = localStorage.getItem(WATCH_LIST_KEY);
  let retired = !previous || previous === listId;
  if (previous && previous !== listId) {
    try {
      const off = await apiFetch("/api/price-alerts/watches", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: deviceId(),
          listId: previous,
          listName: "My list",
          zip: "",
          enabled: false,
          items: [],
        }),
      });
      retired = off.ok;
    } catch {
      retired = false;
    }
  }
  try {
    const response = await apiFetch("/api/price-alerts/watches", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId: deviceId(),
        listId,
        listName: shareState?.title || "My list",
        zip: ZIP_PATTERN.test(zip) ? zip.slice(0, 5) : "",
        enabled: listOn,
        items,
      }),
    });
    if (response.status === 402) {
      const body = await response.json().catch(() => ({}));
      toast(body.error || "Price alerts are part of Grocery Gitter Pro.");
      openPaywall();
      return;
    }
    if (response.ok) {
      localStorage.setItem(SYNC_FLAG, "1");
      if (retired) localStorage.setItem(WATCH_LIST_KEY, listId);
    }
  } catch {
    /* the list stays on this device; the next change tries again */
  }
}

function releaseStoreQuote(name) {
  const key = String(name || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!key) return false;
  if (key === "walmart" || key.startsWith("walmart ")) return true;
  return [
    "kroger",
    "ralphs",
    "fred meyer",
    "frys",
    "fry s",
    "king soopers",
    "smiths",
    "smith s",
    "harris teeter",
    "marianos",
    "mariano s",
    "pick n save",
    "metro market",
    "qfc",
    "dillons",
    "dillon s",
    "bakers",
    "baker s",
    "city market",
    "food 4 less",
    "foods co",
    "pay less",
    "gerbes",
    "jay c",
    "jayc",
    "owens",
    "owen s",
    "ruler",
    "ruler foods",
  ].some((banner) => key === banner || key.startsWith(`${banner} `));
}

function quotesForProduct(product, allowSubs) {
  const quotes = [];
  for (const offer of product?.offers ?? []) {
    if (offer.availability === "out_of_stock") continue;
    if (!releaseStoreQuote(offer.storeName)) continue;
    quotes.push({ storeName: offer.storeName, price: Number(offer.price) });
  }
  if (allowSubs) {
    for (const gap of product?.gaps ?? []) {
      if (!gap.substitute) continue;
      if (!releaseStoreQuote(gap.storeName)) continue;
      if (quotes.some((quote) => quote.storeName === gap.storeName)) continue;
      quotes.push({ storeName: gap.storeName, price: Number(gap.substitute.price) });
    }
  }
  return quotes;
}

function listLines() {
  const allow = allowSubsEl.checked;
  return [...list.values()].map((entry) => ({
    quantity: entry.quantity,
    quotes: quotesForProduct(entry.product, allow),
  }));
}

function renderEstimate() {
  const count = [...list.values()].reduce((sum, entry) => sum + entry.quantity, 0);
  const savingsEl = $("savings");
  const badgeEl = $("savings-badge");
  const barSave = $("bar-save");
  const barCaption = $("bar-caption");
  const listBar = $("list-bar");
  listCountEl.textContent = String(count);
  syncListBadge(count);
  planBtn.disabled = list.size === 0 || listLoading;
  paintListEmpty();
  paintListCta();

  const loadingNote = $("savings-loading");
  if (listLoading) {
    savingsEl.dataset.state = "loading";
    savingsEl.setAttribute("aria-busy", "true");
    loadingNote.hidden = false;
    listBar.dataset.state = "loading";
    meterEl.setAttribute("aria-valuenow", "0");
    meterEl.setAttribute("aria-valuetext", "Checking prices for your list.");
    barMeterEl.style.width = "0%";
    badgeEl.hidden = true;
    barSave.hidden = true;
    barCaption.textContent = "Checking prices…";
    lastBarTotal = 0;
    renderListRows();
    paintPlanBar();
    return;
  }

  const meter = estimateSavings(listLines());
  const copy = describeSavings(meter, { allowSubstitutes: allowSubsEl.checked });
  const width = meter.saved > 0 ? Math.max(meter.ratio, 8) : 0;
  savingsEl.dataset.state = meter.status;
  savingsEl.setAttribute("aria-busy", "false");
  loadingNote.hidden = true;
  listBar.dataset.state = meter.status;
  const catalog = catalogTripEstimate([...list.values()]);
  const planned = currentTrip();
  const settledFigures = planReady(lastOptimize) && planned?.stores?.length ? cartCardFigures(planned.stores) : null;
  const plannedTotal = settledFigures && settledFigures.total > 0 ? settledFigures.total : planned?.stores?.length && Number(planned.total) > 0 ? planned.total : null;
  let shownTotal = plannedTotal == null ? meter.splitTotal : plannedTotal;
  if (!(Number(shownTotal) > 0) && catalog.total > 0) shownTotal = catalog.total;
  estimateTotalEl.textContent = Number(shownTotal) > 0 ? money(shownTotal) : "";
  lastBarTotal = Number(shownTotal) > 0 ? shownTotal : 0;
  estimateNoteEl.textContent = copy.note;
  meterCaptionEl.textContent = copy.caption;
  barCaption.textContent = meter.status === "empty" ? "Add items to see savings" : copy.caption;
  meterFillEl.style.width = `${width}%`;
  barMeterEl.style.width = `${width}%`;
  meterEl.setAttribute("aria-valuenow", String(meter.ratio));
  meterEl.setAttribute("aria-valuetext", copy.meterText);
  if (copy.badge) {
    badgeEl.hidden = false;
    badgeEl.textContent = copy.badge;
    barSave.hidden = false;
    barSave.textContent = copy.badge;
  } else {
    badgeEl.hidden = true;
    badgeEl.textContent = "";
    barSave.hidden = true;
  }
  renderListRows();
  renderShareChrome();
  paintListCta();
  paintPlanBar();
}

function savingsBlock(total, subject) {
  const meter = estimateSavings(listLines(), Number.isFinite(total) ? { splitTotal: total } : {});
  const copy = describeSavings(meter, { subject });
  if (meter.status === "empty") return "";
  const width = meter.saved > 0 ? Math.max(meter.ratio, 8) : 0;
  const badge = copy.badge ? `<p class="savings-badge">${escapeHtml(copy.badge)}</p>` : "";
  return `<div class="trip-savings">
    ${badge}
    <p class="muted">${escapeHtml(copy.note)}</p>
    <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${meter.ratio}" aria-valuetext="${escapeHtml(copy.meterText)}">
      <span class="meter-fill" style="width:${width}%"></span>
    </div>
    <p class="meter-caption">${escapeHtml(copy.caption)}</p>
  </div>`;
}

function renderListRows() {
  const locked = listIsLocked();
  const groups = groupListEntries([...list.values()]);
  listItemsEl.innerHTML = groups
    .map((group) => {
      const rows = group.entries
        .map((entry) => listRowHtml(entry, locked))
        .join("");
      return `<li class="list-section" role="presentation"><h3 class="list-section-title">${escapeHtml(group.section)}</h3></li>${rows}`;
    })
    .join("");
}

function listRowHtml(entry, locked) {
      const watched = itemWatched(Boolean(listAlertsEl?.checked), entry.watch || "inherit");
      const targetValue = entry.targetPrice ? String(entry.targetPrice) : "";
      const credit = attributionLine(entry);
      const itemId = entry.itemId || entry.product.id;
      const image = mediaUrl(entry.product.imageUrls?.[0] || "");
      const heading = listItemTitle(entry.product);
      const subtitle = [entry.product?.brand, heading.detail || entry.product?.sizeLabel].filter(Boolean).join(" · ");
      return `<li class="list-row${entry.checked ? " done" : ""}" data-list-row="${escapeHtml(itemId)}">
        ${listThumbHtml(image, heading.title)}
        <div class="list-copy">
          <label class="got-it">
            <input type="checkbox" data-list-check="${escapeHtml(itemId)}" ${entry.checked ? "checked" : ""} ${locked ? "disabled" : ""} aria-label="Check off ${escapeHtml(heading.title)}" />
            <strong>${escapeHtml(heading.title)}</strong>
          </label>
          <p class="muted">${escapeHtml(subtitle)}</p>
          ${entry.confidence === "low" ? `<span class="match-flag">Check this match</span>` : ""}
          ${entry.preferenceFamily ? `<button type="button" class="text-btn" data-pref-change="${escapeHtml(entry.preferenceFamily)}">Change</button>` : ""}
          ${credit ? `<p class="muted attribution">${escapeHtml(credit)}</p>` : ""}
          <button type="button" class="watch-opt" data-watch-open="${escapeHtml(itemId)}" aria-expanded="${watched || targetValue ? "true" : "false"}" aria-controls="watch-${escapeHtml(itemId)}" aria-label="Price watch for ${escapeHtml(heading.title)}">${watched || targetValue ? "Hide price watch" : "Price watch"}</button>
          <div class="alert-controls" id="watch-${escapeHtml(itemId)}"${watched || targetValue ? "" : " hidden"}>
            <label class="check-row item-watch">
              <input type="checkbox" data-watch="${escapeHtml(entry.product.id)}" ${watched ? "checked" : ""} />
              Watch price
            </label>
            <label class="target-price">Target $
              <input data-target="${escapeHtml(entry.product.id)}" inputmode="decimal" value="${escapeHtml(targetValue)}" placeholder="optional" aria-label="Target price for ${escapeHtml(heading.title)}" />
            </label>
          </div>
        </div>
        <div class="list-qty">
          <div class="stepper">
            <button type="button" data-list-dec="${escapeHtml(itemId)}" aria-label="Decrease quantity of ${escapeHtml(heading.title)}" ${locked ? "disabled" : ""}>−</button>
            <output>${entry.quantity}</output>
            <button type="button" data-list-inc="${escapeHtml(itemId)}" aria-label="Increase quantity of ${escapeHtml(heading.title)}" ${locked ? "disabled" : ""}>+</button>
            <button type="button" class="text-btn" data-star-item="${escapeHtml(itemId)}" aria-pressed="${entry.starred ? "true" : "false"}" aria-label="Favorite ${escapeHtml(heading.title)}">★</button>
          </div>
          ${locked ? "" : listRemoveHtml(itemId, heading.title, escapeHtml)}
        </div>
      </li>`;
}

function setQuantity(id, quantity, options = {}) {
  const entry = list.get(id);
  if (!entry) return;
  if (listIsLocked()) {
    toast("This list is view-only.");
    return;
  }
  if (quantity < 1) {
    const snapshot = { ...entry, product: entry.product };
    entry.writtenAt = Date.now();
    entry.itemId = entry.itemId || id;
    queueWrite(entry, true);
    if (!shareState?.shareToken) noteRemoved(entry.itemId || id, entry.writtenAt);
    list.delete(id);
    if (!options.quiet) {
      toastAction("Removed from list.", "Undo", () => {
        if (!list.has(id)) list.set(id, snapshot);
        saveList();
        renderEstimate();
        syncCards();
        onListChanged();
      });
    }
  } else {
    entry.quantity = Math.min(99, quantity);
    entry.writtenAt = Date.now();
    entry.itemId = entry.itemId || entry.product.id;
    queueWrite(entry, false);
  }
  saveList();
  renderEstimate();
  syncCards();
  onListChanged();
}

function addProduct(product, quantity = 1, options = {}) {
  if (listIsLocked()) {
    toast("This list is view-only.");
    return;
  }
  if (readCompletedAt(localStorage)) clearCompletedTrip(localStorage);
  const existing = list.get(product.id) || findListEntry(product.id);
  const wasEmpty = list.size === 0;
  const next = Math.min(99, (existing?.quantity ?? 0) + quantity);
  const entry = {
    product,
    quantity: existing ? next : Math.max(1, quantity),
    itemId: existing?.itemId || product.id,
    checked: existing?.checked ?? false,
    addedBy: existing?.addedBy || readDisplayName() || undefined,
    checkedBy: existing?.checkedBy,
    writtenAt: Date.now(),
    ...alertFields(existing, product),
    preferredStore: options.preferredStore || existing?.preferredStore || "",
  };
  const key = existing?.itemId || product.id;
  for (const [storedId, stored] of [...list]) {
    if (storedId !== key && (stored === existing || stored.product?.id === product.id)) list.delete(storedId);
  }
  list.set(key, entry);
  productsById.set(product.id, product);
  if (wasEmpty && list.size > 0) noteFirstItemAdded();
  saveList();
  renderEstimate();
  syncCards();
  onListChanged();
  queueWrite(entry, false);
  const card = gridEl.querySelector(`[data-product-id="${CSS.escape(product.id)}"]`);
  if (card) {
    card.classList.remove("just-added");
    void card.offsetWidth;
    card.classList.add("just-added");
  }
  if (options.preference?.swapped) {
    entry.preferenceSwap = options.preference.swapped;
    entry.preferenceFamily = options.preference.family;
  } else if (options.preference?.family) {
    entry.preferenceFamily = options.preference.family;
  } else if (options.preferenceFamily) {
    entry.preferenceFamily = options.preferenceFamily;
  }
  if (options.preferenceMode) entry.preferenceMode = options.preferenceMode;
  if (options.preferenceBrands?.length) entry.preferenceBrands = options.preferenceBrands.slice(0, 12);
  if (options.confidence === "low" || options.confidence === "high") entry.confidence = options.confidence;
  renderListRows();
  const family = entry.preferenceFamily || familyFromQuery(`${product.familyName || ""} ${product.name || ""}`);
  if (family) entry.preferenceFamily = family;
  if (options.learn !== false && family && !options.skipLearn) {
    const profile = getUserProfile(localStorage);
    const learned = learnPreference(profile, product, {
      family,
      locked: Boolean(options.lock),
      source: options.source || "add",
      replace: Boolean(options.replace),
    });
    saveUserProfile(localStorage, learned);
    scheduleAccountSync();
  }
  const added = listItemTitle(product);
  if (!options.quiet) {
    haptic();
    toast(`Added ${added.title}${added.detail ? ` (${added.detail})` : ""}`);
  }
  if (!options.quiet && !options.skipAsk) {
    const pref = family ? getUserProfile(localStorage).categoryPreferences?.[family] : null;
    const chosen = Boolean(pref && pref.mode && pref.mode !== "skip");
    if (family && !chosen) profileUi?.askCategory?.(family);
    else if (shouldAskAlways(getUserProfile(localStorage), product)) alwaysPrompt?.ask(product, familyLabel(family) || added.title);
  }
  paintPlanBar();
  paintUsuals();
}

function syncCards() {
  for (const card of gridEl.querySelectorAll("[data-product-id]")) {
    const id = card.getAttribute("data-product-id");
    const entry = findListEntry(id);
    const box = card.querySelector("input[type=checkbox]");
    const output = card.querySelector("output");
    if (box) box.checked = Boolean(entry);
    if (output) output.textContent = String(entry?.quantity ?? card.dataset.qty ?? 1);
    const host = card.querySelector(".card-media") || card.querySelector(".card-open");
    const title = card.querySelector("h3")?.textContent || "item";
    if (host) {
      host.querySelector(".shop-plus, .shop-stepper")?.remove();
      host.insertAdjacentHTML(
        "beforeend",
        shopQtyHtml({
          id: id || "",
          title,
          quantity: entry?.quantity ?? card.dataset.qty ?? 1,
          added: Boolean(entry),
        })
      );
    }
  }
}

function rememberTile(tile) {
  if (!tile) return;
  const familyKey = tile.familyKey || tile.id || "";
  if (familyKey) familiesByKey.set(familyKey, { ...tile, familyKey });
  const variants = Array.isArray(tile.variants) && tile.variants.length ? tile.variants : [tile];
  for (const variant of variants) {
    if (!variant?.id) continue;
    productsById.set(variant.id, {
      ...variant,
      catalogName: variant.catalogName || variant.name,
      familyKey: tile.familyKey || variant.familyKey || tile.id || "",
      familyName: tile.familyName || variant.familyName || tile.name,
      flavorLabel: variant.flavorLabel || "",
      variantLabel: variant.variantLabel || variant.label || tile.variantLabel || variant.sizeLabel,
    });
  }
}

function variantChoices(tile) {
  return Array.isArray(tile?.variants) ? tile.variants : [];
}

function packCountOf(variant) {
  const count = Number(variant?.count);
  if (Number.isFinite(count) && count > 1) return count;
  const match = `${variant?.variantLabel || ""} ${variant?.label || ""} ${variant?.sizeLabel || ""}`.match(/\b(\d{1,2})\s*(?:pk|pack)\b/i);
  return match ? Number(match[1]) : 0;
}

function packWanted(text) {
  const match = String(text || "").match(/\b(6|8|12|18|24|30|32|36)\b/);
  return match ? Number(match[1]) : 0;
}

function selectedVariant(tile) {
  const variants = variantChoices(tile);
  const wanted = packWanted(query);
  if (wanted) {
    const matches = variants.filter((variant) => packCountOf(variant) === wanted);
    const classic = matches.find((variant) => !variant.flavorKey || variant.flavorLabel === "Classic" || variant.flavorLabel === "Original");
    if (classic || matches[0]) return classic || matches[0];
  }
  return variants.find((variant) => variant.id === tile.defaultVariantId) || variants[0] || tile;
}

function brandLine(tile, title) {
  const brand = String(tile.brand || "").trim();
  if (!brand || String(title).toLowerCase().startsWith(brand.toLowerCase())) return "";
  return brand;
}

function priceText(variant) {
  const amount = variant?.typicalPrice ?? variant?.bestOffer?.price ?? variant?.price;
  return Number.isFinite(Number(amount)) ? money(amount) : "";
}

function flavorVariants(family, flavorKey) {
  const all = family?.variants || [];
  const matched = all.filter((variant) => (variant.flavorKey || "") === (flavorKey || ""));
  return matched.length ? matched : all;
}

function paintChoice(card, selector, value) {
  card.querySelectorAll(selector).forEach((button) => {
    const on = button.getAttribute(selector.slice(1, -1)) === value;
    button.setAttribute("aria-checked", String(on));
  });
}

function phoneShelf() {
  return window.matchMedia("(max-width: 1099px)").matches;
}

/** Nudge a tall card's add row above the plan bar. The row also sticks while the card scrolls. */
function settleCard(card) {
  if (!card || !phoneShelf()) return;
  const actions = card.querySelector(".card-actions");
  const bar = document.querySelector(".list-bar");
  if (!actions || !bar || getComputedStyle(bar).display === "none") return;
  const limit = bar.getBoundingClientRect().top - 8;
  const rect = actions.getBoundingClientRect();
  if (rect.bottom > limit + 1) window.scrollBy({ top: rect.bottom - limit, left: 0 });
}

function applyFlavor(card, flavorKey) {
  if (!card) return;
  const family = familiesByKey.get(card.dataset.familyKey || "");
  if (!family) return;
  const choices = flavorVariants(family, flavorKey);
  const current = productsById.get(card.dataset.productId);
  const wanted = packCountOf(current) || packWanted(`${current?.variantLabel || ""} ${current?.label || ""} ${current?.sizeLabel || ""}`);
  const samePack = wanted ? choices.find((variant) => packCountOf(variant) === wanted) : null;
  const sameSize = choices.find((variant) => variant.label && variant.label === current?.label);
  const next = samePack || sameSize || choices.find((variant) => (variant.flavorKey || "") === (flavorKey || "")) || choices[0];
  card.dataset.selectedFlavor = flavorKey || "";
  paintChoice(card, "[data-flavor]", flavorKey || "");
  if (next) applyVariant(card, next.id);
  settleCard(card);
}

function applyVariant(card, variantId) {
  if (!card) return;
  const family = familiesByKey.get(card.dataset.familyKey || "");
  const variant = family?.variants?.find((item) => item.id === variantId) || productsById.get(variantId);
  if (!variant) return;
  const showFlavor = (family?.flavors?.length || 0) > 1;
  const stored = {
    ...variant,
    familyKey: family?.familyKey || variant.familyKey,
    familyName: family?.familyName || variant.familyName || variant.name,
    flavorLabel: showFlavor ? variant.flavorLabel || "" : "",
    variantLabel: variant.variantLabel || variant.label,
  };
  productsById.set(variant.id, stored);
  card.dataset.productId = variant.id;
  card.dataset.selectedFlavor = variant.flavorKey || "";
  const title = productDisplayName(family || stored, stored);
  const images = variant.imageUrls?.length ? variant.imageUrls : family?.imageUrls || [];
  const img = card.querySelector("img");
  if (img) {
    img.src = mediaUrl(images[0] || "");
    img.dataset.rest = images.slice(1).join("\n");
  }
  const open = card.querySelector("[data-open]");
  if (open) {
    open.setAttribute("data-open", variant.id);
    open.setAttribute("aria-label", `Details for ${title}`);
  }
  const heading = card.querySelector("h3");
  if (heading) heading.textContent = title;
  const star = card.querySelector("[data-fav-star]");
  if (star) {
    star.setAttribute("data-fav-name", title);
    star.setAttribute("data-fav-id", variant.id);
    star.setAttribute("data-fav-flavor", stored.flavorLabel || "");
    star.setAttribute("data-fav-size", stored.sizeLabel || stored.label || "");
    const pressed = readStarredUsuals(localStorage).some(
      (row) => usualKey(row) === usualKey({ catalogId: variant.id, name: title, flavor: stored.flavorLabel || "", size: stored.sizeLabel || stored.label || "" })
    );
    star.setAttribute("aria-pressed", pressed ? "true" : "false");
    star.setAttribute("aria-label", `${pressed ? "Unfavorite" : "Favorite"} ${title}`);
  }
  const priceEl = card.querySelector("[data-price]");
  if (priceEl) priceEl.textContent = priceText(variant);
  const sizeHost = card.querySelector("[data-size-row]");
  if (sizeHost && family) {
    const sizes = flavorVariants(family, variant.flavorKey || "");
    sizeHost.innerHTML = sizePanel(title, sizes, variant.id, card.dataset.sizeSort || "unit");
  }
  paintChoice(card, "[data-flavor]", variant.flavorKey || "");
  paintChoice(card, "[data-size-id]", variant.id);
  const note = stored.variantLabel || variant.label || "selected size";
  const box = card.querySelector("[data-check]");
  if (box) {
    box.setAttribute("data-check", variant.id);
    box.setAttribute("aria-label", `Add ${title}, ${note}, to my list`);
  }
  const dec = card.querySelector("[data-dec]");
  const inc = card.querySelector("[data-inc]");
  if (dec) {
    dec.setAttribute("data-dec", variant.id);
    dec.setAttribute("aria-label", `Decrease quantity of ${title}`);
  }
  if (inc) {
    inc.setAttribute("data-inc", variant.id);
    inc.setAttribute("aria-label", `Increase quantity of ${title}`);
  }
  syncCards();
}

function currentCatalogZip() {
  return catalogZip(normalizeZip(zipEl?.value || localStorage.getItem(ZIP_KEY) || ""));
}

function pricedApi(path) {
  const next = withServiceZip(path, currentCatalogZip());
  return next ? apiUrl(next) : "";
}

function filterQuery() {
  const params = new URLSearchParams();
  if (activeDepartment !== "all") params.set("department", activeDepartment);
  if (query) params.set("q", query);
  const brand = $("filter-brand").value;
  if (brand) params.set("brand", brand);
  if ($("filter-sale").checked) params.set("onSale", "1");
  if ($("filter-budget").checked) params.set("storeBrand", "1");
  params.set("sort", sortEl.value || "relevance");
  const zip = currentCatalogZip();
  if (zip) params.set("zip", zip);
  params.set("limit", "12");
  return params;
}

function choiceChips(title, kind, choices, selected) {
  return choices
    .map((choice) => {
      const on = choice.value === selected;
      return `<button type="button" class="choice-chip" role="radio" aria-checked="${on}" data-${kind}="${escapeHtml(choice.value)}">${escapeHtml(choice.label)}</button>`;
    })
    .join("");
}

function sizeChips(title, sizes, selectedId) {
  return sizePanel(title, sizes, selectedId, "unit");
}

function sizePanel(title, sizes, selectedId, sort) {
  const list = sizes || [];
  const rows = list.map(valueRow);
  const hasUnits = rows.filter((row) => row.totalAmount != null && row.totalDimension).length >= 2;
  const mode = hasUnits && sort !== "item" ? "unit" : "item";
  const verdict = selectBestValue(rows, list.length > 1 ? mode : "unit");
  const byId = new Map(list.map((variant) => [variant.id, variant]));
  const ordered = (verdict.orderedIds.length ? verdict.orderedIds : list.map((variant) => variant.id))
    .map((id) => byId.get(id))
    .filter(Boolean);
  const basis = verdict.basis && verdict.basis !== "item" ? verdict.basis : ordered.find((variant) => variant.valueBasis)?.valueBasis || null;
  if (ordered.length <= 1) {
    const only = ordered[0];
    const label = only?.label || only?.sizeLabel || "This size";
    return `<p class="size-current">Current selection <span>${escapeHtml(label)}</span></p>`;
  }
  const showUnitToggle = hasUnits;
  const active = showUnitToggle && mode === "unit" ? "unit" : "item";
  const options = ordered
    .map((variant) => {
      const on = variant.id === selectedId;
      const badge = verdict.winnerId === variant.id ? `<span class="best-badge">Best value</span>` : "";
      const unit = active === "item" ? "" : variant.valueText ? `<span class="size-unit">${escapeHtml(variant.valueText)}</span>` : "";
      const pack = active === "item" ? `<span class="size-unit">${escapeHtml(money(variant.price))}</span>` : unit;
      const current = on ? `<span class="size-current-label">Current selection</span>` : "";
      return `<li><button type="button" class="size-option" role="radio" aria-checked="${on}" data-size-id="${escapeHtml(variant.id)}">${current}<span class="size-name">${escapeHtml(variant.label || variant.sizeLabel || "Size")}</span>${badge}${pack}</button></li>`;
    })
    .join("");
  const toggle = showUnitToggle
    ? `<div class="value-toggle" role="group" aria-label="Sort sizes for ${escapeHtml(title)}"><button type="button" data-value-sort="unit" aria-pressed="${active === "unit"}">${escapeHtml(unitSortLabel(basis))}</button><button type="button" data-value-sort="item" aria-pressed="${active === "item"}">Per item</button></div>`
    : "";
  const reason = verdict.reason ? `<p class="value-reason">${escapeHtml(verdict.reason)}</p>` : "";
  const flag = verdict.largePackNote ? `<p class="value-flag">${escapeHtml(verdict.largePackNote)}</p>` : "";
  return `${toggle}<ul class="size-list" role="radiogroup" aria-label="Size for ${escapeHtml(title)}">${options}</ul>${reason}${flag}`;
}

function cardHtml(tile) {
  const selected = selectedVariant(tile);
  const entry = findListEntry(selected.id);
  const checked = entry ? "checked" : "";
  const qty = entry?.quantity ?? 1;
  const title = productDisplayName(tile, selected);
  const brand = brandLine(tile, title);
  const flavorKey = selected.flavorKey || "";
  const variantNote = selected.variantLabel || selected.label || tile.variantLabel || selected.sizeLabel || "";
  const image = selected.imageUrls?.[0] || tile.imageUrls?.[0] || "";
  const photo = productPhotoHtml(image, {
    resolve: mediaUrl,
    rest: (selected.imageUrls || tile.imageUrls || []).slice(1),
  });
  const unit = unitPriceLabel(selected);
  const meta = [brand, variantNote].filter(Boolean).join(" · ");
  return `<article class="card shop-tile" data-family-key="${escapeHtml(tile.familyKey || "")}" data-product-id="${escapeHtml(selected.id)}" data-selected-flavor="${escapeHtml(flavorKey)}" data-size-sort="unit" data-qty="${qty}">
    <div class="card-lead">
      <div class="card-media">
        <button class="card-open" type="button" data-open="${escapeHtml(selected.id)}" aria-label="Details for ${escapeHtml(title)}">
          ${photo}
        </button>
        ${shopQtyHtml({ id: selected.id, title, quantity: qty, added: Boolean(entry) })}
      </div>
      <div class="card-summary">
        <p class="price" data-price>${escapeHtml(priceText(selected))}</p>
        ${unit ? `<p class="unit-price">${escapeHtml(unit)}</p>` : ""}
        ${savingsBadgeHtml(selected)}
        <h3>${escapeHtml(title)}</h3>
        ${meta ? `<p class="shop-meta">${escapeHtml(meta)}</p>` : ""}
        <input class="shop-check" type="checkbox" data-check="${escapeHtml(selected.id)}" ${checked} aria-label="Add ${escapeHtml(title)}${variantNote ? `, ${escapeHtml(variantNote)},` : ""} to my list" />
      </div>
    </div>
  </article>`;
}

function skeletons() {
  gridEl.innerHTML = Array.from({ length: 6 }, () => '<div class="skeleton" aria-hidden="true"></div>').join("");
}

function fillFacets(facets) {
  const brand = $("filter-brand");
  if (!brand) return;
  const current = brand.value;
  const folded = new Map();
  for (const value of facets.brands ?? []) {
    const key = String(value || "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9'%. ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!key) continue;
    const prev = folded.get(key);
    if (!prev || (String(value).includes("&") && !String(prev).includes("&"))) folded.set(key, value);
  }
  const values = [...folded.values()];
  brand.innerHTML = [`<option value="">All brands</option>`]
    .concat(values.map((value) => `<option ${value === current ? "selected" : ""}>${escapeHtml(value)}</option>`))
    .join("");
}

function renderDepartments() {
  const chips = [`<button type="button" class="chip" data-dept="all" role="tab" aria-selected="${activeDepartment === "all"}">All</button>`];
  const links = [`<button type="button" class="dept-link" data-dept="all" ${activeDepartment === "all" ? 'aria-current="page"' : ""}>All departments</button>`];
  const visible = departments.filter((department) => department.id !== "other" && !department.generalMerchandise);
  for (const department of visible) {
    const selected = activeDepartment === department.id;
    chips.push(`<button type="button" class="chip" data-dept="${escapeHtml(department.id)}" role="tab" aria-selected="${selected}">${escapeHtml(department.name)}</button>`);
    links.push(`<button type="button" class="dept-link" data-dept="${escapeHtml(department.id)}" ${selected ? 'aria-current="page"' : ""}>${escapeHtml(department.name)}</button>`);
  }
  $("dept-chips").innerHTML = chips.join("");
  $("dept-nav").innerHTML = links.join("");
  const departmentFilter = $("filter-department");
  if (departmentFilter) {
    const options = [`<option value="all">All departments</option>`]
      .concat(visible.map((department) => `<option value="${escapeHtml(department.id)}"${activeDepartment === department.id ? " selected" : ""}>${escapeHtml(department.name)}</option>`))
      .join("");
    departmentFilter.innerHTML = options;
  }
  const hint = $("chip-hint");
  if (hint) hint.hidden = true;
}

function syncChipHint() {
  const row = $("dept-chips");
  const hint = $("chip-hint");
  if (!row || !hint) return;
  const bounds = row.getBoundingClientRect();
  const view = Math.min(row.clientWidth || window.innerWidth, Math.max(0, window.innerWidth - bounds.left));
  hint.hidden = !moreChips(row.scrollLeft, view, row.scrollWidth);
}

function bindKeyboardInset() {
  let last = "";
  const apply = () => {
    const viewport = window.visualViewport;
    const focused = document.activeElement instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    const insets = viewport
      ? viewportInsets({
          innerHeight: window.innerHeight,
          visualHeight: viewport.height,
          offsetTop: viewport.offsetTop,
          focused,
        })
      : { keyboard: 0, toolbar: 0 };
    const next = `${insets.keyboard}|${insets.toolbar}|${viewport ? Math.round(viewport.height) : 0}`;
    if (next === last) return;
    last = next;
    document.documentElement.dataset.keyboard = insets.keyboard > 80 ? "1" : "0";
    document.documentElement.style.setProperty("--keyboard", `${insets.keyboard}px`);
    document.documentElement.style.setProperty("--browser-bottom", `${insets.toolbar}px`);
    const fullHeight = Math.round(window.innerHeight || viewport?.height || 0);
    if (fullHeight) document.documentElement.style.setProperty("--vv-height", `${fullHeight}px`);
    if (insets.keyboard > 80 && document.activeElement instanceof HTMLElement) {
      const field = document.activeElement;
      if (field.id === "search") {
        const bar = document.querySelector(".topbar")?.getBoundingClientRect().height || 64;
        const top = field.getBoundingClientRect().top;
        window.scrollBy({ top: top - bar - 12, left: 0 });
      } else field.scrollIntoView({ block: "center", inline: "nearest" });
    }
  };
  apply();
  window.visualViewport?.addEventListener("resize", apply);
  document.addEventListener("focusin", apply);
  document.addEventListener("focusout", apply);
}

function showCatalogError(message) {
  catalogErrorEl.hidden = !message;
  catalogErrorEl.textContent = message;
}

function showProfileWarning(message) {
  const el = $("profile-warning");
  if (!el) return;
  el.hidden = !message;
  el.textContent = message || "";
}

function shelfForProfile(items, search) {
  const profile = getUserProfile(localStorage);
  const warning = search ? exclusionWarning(profile, search) : "";
  if (warning) return { items, warning, resolved: null };
  const filtered = filterTiles(profile, items, search);
  if (!search) return { items: filtered, warning: "", resolved: null };
  const resolved = resolveProductPreference({ profile, query: search, products: flattenTiles(filtered) });
  if (!resolved.product || (resolved.status !== "preferred" && resolved.status !== "brand" && resolved.status !== "swapped")) {
    return { items: filtered, warning: "", resolved: null };
  }
  const id = resolved.product.id;
  const only = filtered.filter((tile) => {
    const variants = Array.isArray(tile.variants) ? tile.variants : [];
    return tile.id === id || tile.defaultVariantId === id || variants.some((variant) => variant.id === id);
  });
  return { items: only.length ? only : [resolved.product], warning: "", resolved };
}

function searchRankContext(text) {
  const queryText = String(text || "");
  const profile = getUserProfile(localStorage);
  const preferences = Object.values(profile?.categoryPreferences || {}).filter(Boolean);
  const usuals = readUsuals(localStorage).map((row) => ({ name: row.name, brand: row.brand }));
  const history = [];
  for (const trip of readPastTrips(localStorage)) {
    for (const store of trip.stores || []) {
      for (const item of store.items || []) {
        if (item?.name) history.push({ name: item.name, brand: item.brand || "" });
      }
    }
  }
  return { query: queryText, family: familyFromQuery(queryText), preferences, usuals, history };
}

let catalogGeneration = 0;
let catalogAbort = null;
const AISLE_TIMEOUT_MS = 12000;

function waitMs(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Every catalog browse shares one queue. A 503 or a dropped connection waits, then tries again. */
async function fetchBrowse(url, options = {}, timeout = AISLE_TIMEOUT_MS) {
  return browseQueue.enqueue(url, async () => {
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (options.signal?.aborted) throw new DOMException("The aisle was cancelled.", "AbortError");
      try {
        const response = await fetchWithTimeout(fetch, url, options, timeout);
        if (response.status !== 503) return response;
        const wait = browseRetryDelay(attempt);
        if (!wait || attempt === 2) return response;
        await waitMs(wait);
      } catch (error) {
        lastError = error;
        if (planTimedOut(error) || options.signal?.aborted) throw error;
        const wait = browseRetryDelay(attempt);
        if (!wait || attempt === 2) throw error;
        await waitMs(wait);
      }
    }
    if (lastError) throw lastError;
    throw new Error("The aisle is busy.");
  });
}

function discontinuedTitle(product) {
  const text = [product?.name, product?.familyName, product?.catalogName, product?.brand].filter(Boolean).join(" ");
  return /discontinued/i.test(text);
}

async function loadPage(reset) {
  if (loading && !reset) return;
  if (!reset && !nextCursor) return;
  if (reset) catalogAbort?.abort();
  const controller = reset ? new AbortController() : null;
  if (controller) catalogAbort = controller;
  const generation = (catalogGeneration += 1);
  const requestedDepartment = activeDepartment;
  const requestedQuery = query;
  loading = true;
    if (reset) {
    if (flowStep === "add" && !gridEl.querySelector(".card") && !gridEl.querySelector(".shelf-loading")) skeletons();
    nextCursor = null;
  }
  showCatalogError("");
  const params = filterQuery();
  const cacheKey = params.toString();
  if (reset && aisleCache.has(cacheKey)) {
    const cached = aisleCache.get(cacheKey);
    loading = false;
    coverage = cached.coverage ?? coverage;
    weeklyAdBanners = cached.weeklyAdBanners || [];
    total = cached.total ?? 0;
    nextCursor = cached.nextCursor;
    const items = query ? rankFoodMatches(cached.items || [], query, query, eggRankStore()) : cached.items || [];
    for (const product of items) rememberTile(product);
    gridEl.innerHTML = items.map(cardHtml).join("");
    applyClientFilters();
    if (resultCountEl) resultCountEl.textContent = cached.countLabel || "";
    const more = $("show-more");
    if (more) more.hidden = !nextCursor;
    return;
  }
  if (!params.get("zip")) {
    loading = false;
    nextCursor = null;
    if (reset && gridEl) {
      const blocked = outOfAreaMessage(normalizeZip(zipEl?.value || localStorage.getItem(ZIP_KEY) || ""));
      const state = {
        title: blocked ? "Not available here yet" : "Add a ZIP to see prices",
        body: blocked || "Enter a ZIP so store prices can show up.",
        action: "Change ZIP",
        actionId: "change-zip",
      };
      gridEl.innerHTML = emptyStateMarkup(state, escapeHtml, "status");
      if (resultCountEl) resultCountEl.textContent = state.title;
    }
    return;
  }
  if (!reset && nextCursor) params.set("cursor", nextCursor);
  try {
    const response = await fetchBrowse(
      apiUrl(`/api/catalog/browse?${params.toString()}`),
      controller ? { signal: controller.signal } : {},
      AISLE_TIMEOUT_MS
    );
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Browse failed (${response.status})`);
    if (generation !== catalogGeneration || requestedDepartment !== activeDepartment || requestedQuery !== query) return;
    coverage = body.coverage ?? coverage;
    weeklyAdBanners = Array.isArray(body.weeklyAdBanners) ? body.weeklyAdBanners : [];
    catalogSource = body.catalogSource || catalogSource;
    total = body.total ?? 0;
    nextCursor = body.nextCursor;
    if (reset) fillFacets(body.facets ?? {});
    const ranked = rankSearchResults((body.items ?? []).filter((item) => !discontinuedTitle(item)), searchRankContext(query));
    const items = query ? rankFoodMatches(ranked, query, query, eggRankStore()) : ranked;
    for (const product of items) rememberTile(product);
    const viewed = reset ? shelfForProfile(items, query) : { items, warning: "", resolved: null };
    if (reset) showProfileWarning(viewed.warning);
    const banner = viewed.resolved
      ? `<p class="swap-quiet">Your ${escapeHtml(familyLabel(viewed.resolved.family) || "usual")}. <button type="button" class="linkish" data-pref-change="${escapeHtml(viewed.resolved.family)}">Change</button></p>`
      : "";
    const html = viewed.items.map(cardHtml).join("");
    const shelfScroll = reset ? window.scrollY : 0;
    if (reset && !(shelfScroll > 80)) gridEl.style.minHeight = "";
    gridEl.innerHTML = reset ? banner + html : gridEl.innerHTML + html;
    applyClientFilters();
    if (!viewed.items.length && reset) {
      const kind = catalogEmptyKind({ query, filtered: hasActiveFilters() });
      const state = kind === "search" ? searchEmpty(query) : emptyState(kind);
      gridEl.innerHTML = emptyStateMarkup(state, escapeHtml);
      resultCountEl.textContent = state.title;
    } else {
      if (viewed.resolved) {
        resultCountEl.textContent = `Your ${familyLabel(viewed.resolved.family) || "usual"}`;
      } else {
        const label = query ? `Results for “${query}”` : activeDepartment === "all" ? "All departments" : departments.find((d) => d.id === activeDepartment)?.name || "Aisle";
        const counted = !body.partial && Number.isFinite(total);
        resultCountEl.textContent = counted ? `${total} ${total === 1 ? "product" : "products"} · ${label}` : label;
      }
      if (reset) {
        aisleCache.set(cacheKey, {
          coverage,
          weeklyAdBanners,
          total,
          nextCursor,
          items: viewed.items,
          countLabel: resultCountEl?.textContent || "",
        });
      }
    }
    if (reset) holdShelfForScroll(shelfScroll);
    const more = $("show-more");
    if (more) more.hidden = !nextCursor;
    const zipOk = ZIP_PATTERN.test(normalizeZip(zipEl.value));
    const weeklyAds = (coverage || []).some((store) => store.mode === "weekly_ad_only");
    if (coverageBannerEl) {
      coverageBannerEl.textContent = shelfNote({
        demo: catalogSource === "demo",
        zipOk,
        weeklyAds,
      });
    }
    const hardWarnings = (body.warnings ?? [])
      .map((warning) => shopperCopy(warning))
      .filter((warning) => warning && !/5-digit US ZIP/i.test(warning));
    if (hardWarnings.length) {
      showCatalogError(hardWarnings.join(" "));
    }
  } catch (error) {
    if (generation !== catalogGeneration) return;
    const kept = Boolean(gridEl?.querySelector(".card"));
    if (kept) {
      showCatalogError("The aisle is busy. These items are still here.");
      return;
    }
    if (reset && planTimedOut(error) && catalogAbort === controller) {
      showCatalogError("");
      gridEl.innerHTML = `<div class="empty-state" role="alert"><h3>This aisle is taking a while</h3><p>The catalog didn't answer. Nothing new was added.</p><button type="button" class="primary" data-empty-action="retry-aisle">Try this aisle again</button></div>`;
      if (resultCountEl) resultCountEl.textContent = "This aisle is taking a while";
      return;
    }
    const kind = networkKind(error, navigator.onLine);
    if (reset && kind) {
      showCatalogError("");
      const state = emptyState(kind);
      gridEl.innerHTML = emptyStateMarkup(state, escapeHtml, "alert");
      resultCountEl.textContent = state.title;
    } else {
      const message = error instanceof Error ? error.message : "Could not load the catalog.";
      if (reset) {
        showCatalogError("");
        gridEl.innerHTML = `<div class="empty-state" role="status"><h3>The aisle is busy</h3><p>${escapeHtml(message)}</p><button type="button" class="primary" data-empty-action="retry-aisle">Try this aisle again</button></div>`;
        if (resultCountEl) resultCountEl.textContent = "The aisle is busy";
      } else {
        showCatalogError(message);
      }
    }
  } finally {
    if (generation !== catalogGeneration) return;
    loading = false;
    const stepNow = document.body.dataset.step || "";
    syncStepVisibility();
    if (stepNow) publishStep(stepNow);
    if (reset && nextCursor && sentinelEl.getBoundingClientRect().top < window.innerHeight + 40) {
      void loadPage(false);
    }
  }
}

let shelfHoldScroll = true;

function releaseShelfHold() {
  shelfHoldScroll = false;
}

function selectDepartment(id) {
  browseOpen = true;
  activeDepartment = id;
  query = "";
  searchEl.value = "";
  closeSuggestions();
  renderDepartments();
  syncBrowse();
  const chip = document.querySelector(`[data-dept="${CSS.escape(id)}"]`);
  const scroller = chip?.closest(".dept-scroller");
  if (chip instanceof HTMLElement && scroller instanceof HTMLElement) {
    const left = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, left) });
  }
  shelfHoldScroll = true;
  window.addEventListener("touchstart", releaseShelfHold, { capture: true, passive: true, once: true });
  window.addEventListener("wheel", releaseShelfHold, { capture: true, passive: true, once: true });
  window.addEventListener("keydown", releaseShelfHold, { capture: true, once: true });
  window.scrollTo(0, 0);
  shelfHoldScroll = false;
  if (gridEl) {
    gridEl.style.minHeight = "";
    gridEl.innerHTML = `<p class="shelf-loading" role="status">Loading this aisle…</p>`;
    if (resultCountEl) resultCountEl.textContent = "Loading…";
  }
  void loadPage(true);
}

function clearShelfFloor() {
  if (gridEl) gridEl.style.minHeight = "";
}

/** Keep the current scroll from clamping while a shorter aisle paints, then let a return to the top drop the spacer. */
function holdShelfForScroll(scrollY) {
  if (!gridEl) return;
  if (!(scrollY > 80)) {
    clearShelfFloor();
    return;
  }
  const natural = gridEl.getBoundingClientRect().height;
  const top = gridEl.getBoundingClientRect().top + window.scrollY;
  const needed = Math.ceil(scrollY + window.innerHeight - top + 24);
  if (needed > natural + 8) {
    gridEl.style.minHeight = `${needed}px`;
    armShelfFloorWatch();
    if (shelfHoldScroll && Math.abs(window.scrollY - scrollY) > 1) window.scrollTo(0, scrollY);
    return;
  }
  clearShelfFloor();
}

let shelfFloorWatch = false;
function armShelfFloorWatch() {
  if (shelfFloorWatch) return;
  shelfFloorWatch = true;
  window.addEventListener(
    "scroll",
    () => {
      if (!gridEl?.style.minHeight || window.scrollY > 80) return;
      clearShelfFloor();
    },
    { passive: true }
  );
}

function highlightHtml(text, q) {
  return highlightMatch(text, q)
    .map((part) => (part.match ? `<mark>${escapeHtml(part.text)}</mark>` : escapeHtml(part.text)))
    .join("");
}

function closeSuggestions() {
  window.clearTimeout(suggestLoadingTimer);
  suggestAbort?.abort();
  suggestPanel.hidden = true;
  suggestionsEl.hidden = true;
  suggestStatus.hidden = true;
  searchEl.setAttribute("aria-expanded", "false");
  searchEl.removeAttribute("aria-activedescendant");
}

function paintActiveSuggest() {
  const options = suggestionsEl.querySelectorAll("[role=option]");
  options.forEach((option, index) => {
    const selected = index === activeSuggest;
    option.setAttribute("aria-selected", String(selected));
    if (selected) option.scrollIntoView({ block: "nearest" });
  });
  if (activeSuggest >= 0) searchEl.setAttribute("aria-activedescendant", `suggest-${activeSuggest}`);
  else searchEl.removeAttribute("aria-activedescendant");
}

function mealLabel(meal) {
  return meal.namedPeople ? `${meal.title} for ${meal.people}` : meal.title;
}

function showMealIdea(meal) {
  suggestions = [];
  suggestionQuery = searchEl.value.trim();
  activeSuggest = -1;
  suggestStatus.hidden = true;
  suggestionsEl.hidden = false;
  suggestionsEl.innerHTML = `<li role="presentation"><button type="button" class="suggest-option meal-idea" role="option" id="suggest-meal" data-meal="1" aria-selected="false">
    <span>
      <span class="suggest-name">${escapeHtml(mealLabel(meal))}</span>
      <span class="suggest-meta">${escapeHtml(meal.blurb)}</span>
    </span>
  </button></li>`;
  suggestPanel.hidden = false;
  searchEl.setAttribute("aria-expanded", "true");
  searchEl.removeAttribute("aria-activedescendant");
}

function quietMeal(value) {
  if (isPreferenceList(value)) return null;
  const meal = describeMeal(value);
  if (!meal) return null;
  const words = String(value || "").trim().split(/\s+/).filter(Boolean);
  if (words.length < 2 && !meal.namedPeople) return null;
  return meal;
}

function showListAsk(value) {
  const meal = quietMeal(value);
  if (meal) {
    showMealIdea(meal);
    return;
  }
  showSuggestStatus("Press Enter to match these items.");
}

function showSuggestStatus(message) {
  suggestPanel.hidden = false;
  suggestionsEl.hidden = true;
  suggestionsEl.innerHTML = "";
  suggestStatus.hidden = false;
  suggestStatus.textContent = message;
  searchEl.setAttribute("aria-expanded", "true");
  searchEl.removeAttribute("aria-activedescendant");
}

function renderSuggestionRows(q) {
  suggestionsEl.innerHTML = suggestions
    .map((item, index) => {
      const facts = suggestionFacts(item).map((fact) => highlightHtml(fact, q));
      const price = suggestionPriceLabel(item.bestPrice, "", (value) => money(value));
      const meta = [...facts, price ? escapeHtml(price) : ""].filter(Boolean).join(" · ");
      const thumb = productPhotoHtml(item.imageUrl, { resolve: mediaUrl });
      return `<li role="presentation"><div class="suggest-option" role="option" data-suggest="${index}" id="suggest-${index}" aria-selected="${index === activeSuggest}">
        ${thumb}
        <button type="button" class="suggest-pick" data-suggest="${index}">
          <span class="suggest-name">${highlightHtml(productDisplayName(item, item) || item.name || "", q)}</span>
          ${meta ? `<span class="suggest-meta">${meta}</span>` : ""}
        </button>
        <button type="button" class="suggest-add" data-suggest-add="${index}" aria-label="Add ${escapeHtml(productDisplayName(item, item) || item.name || "item")}">+</button>
      </div></li>`;
    })
    .join("");
  suggestStatus.hidden = true;
  suggestionsEl.hidden = false;
  suggestPanel.hidden = false;
  searchEl.setAttribute("aria-expanded", "true");
  paintActiveSuggest();
}

function chooseSuggestion(index) {
  const item = suggestions[index];
  if (!item) return;
  query = item.name;
  searchEl.value = item.name;
  activeDepartment = "all";
  renderDepartments();
  closeSuggestions();
  syncBrowse();
  void loadPage(true);
}

async function loadSuggestions(text) {
  const q = text.trim();
  if (!q) {
    suggestions = [];
    suggestionQuery = "";
    activeSuggest = -1;
    showSuggestStatus("Type a product, or a list like bread, milk, eggs.");
    return;
  }
  if (askIntent(q) === "list" || quietMeal(q)) {
    suggestAbort?.abort();
    suggestions = [];
    suggestionQuery = q;
    activeSuggest = -1;
    showListAsk(q);
    return;
  }
  window.clearTimeout(suggestLoadingTimer);
  suggestAbort?.abort();
  const controller = new AbortController();
  suggestAbort = controller;
  const requestQuery = q;
  const kept = suggestions.slice();
  suggestLoadingTimer = window.setTimeout(() => {
    if (suggestions.length === 0) showSuggestStatus(`Searching for “${q}”…`);
  }, 200);
  try {
    const priced = pricedApi(`/api/catalog/suggest?q=${encodeURIComponent(q)}`);
    if (!priced) {
      window.clearTimeout(suggestLoadingTimer);
      suggestions = [];
      suggestionQuery = q;
      showSuggestStatus("Add a ZIP to see store prices.");
      return;
    }
    const response = await fetchBrowse(priced, { signal: controller.signal });
    const body = await response.json().catch(() => ({}));
    if (controller.signal.aborted || searchEl.value.trim() !== requestQuery) return;
    window.clearTimeout(suggestLoadingTimer);
    if (!response.ok) {
      suggestions = kept;
      if (kept.length) {
        suggestionQuery = requestQuery;
        showSuggestStatus("The catalog is busy. These matches are still here.");
        renderSuggestionRows(requestQuery);
      } else {
        showSuggestStatus("The catalog is busy. Try this search again.");
      }
      return;
    }
    const profile = getUserProfile(localStorage);
    const warning = exclusionWarning(profile, q);
    showProfileWarning(warning);
    const rows = Array.isArray(body) ? body : body.suggestions ?? [];
    const matched = warning ? rows : filterTiles(profile, rows, q);
    suggestions = rankSearchResults(matched, searchRankContext(q));
    suggestionQuery = q;
    activeSuggest = -1;
    if (suggestions.length === 0) {
      showSuggestStatus(warning || `No matches for “${q}”. Press Enter to search the shelves.`);
      return;
    }
    renderSuggestionRows(q);
  } catch (error) {
    if (error?.name === "AbortError") return;
    window.clearTimeout(suggestLoadingTimer);
    if (searchEl.value.trim() !== requestQuery) return;
    suggestions = kept;
    if (kept.length) {
      suggestionQuery = requestQuery;
      showSuggestStatus("The catalog is busy. These matches are still here.");
      renderSuggestionRows(requestQuery);
      return;
    }
    const kind = networkKind(error, navigator.onLine);
    if (kind) {
      const state = emptyState(kind);
      showSuggestStatus(`${state.title}. ${state.body}`);
      return;
    }
    showSuggestStatus(`No matches for “${q}”. Press Enter to search the shelves.`);
  }
}

function openList(open) {
  listPanel.classList.toggle("open", open);
  const backdrop = document.getElementById("list-backdrop");
  if (backdrop) backdrop.hidden = true;
  $("list-toggle")?.setAttribute("aria-expanded", String(open));
  if (open) {
    document.body.dataset.tab = "list";
    closeDrawer?.({ restoreFocus: false });
    void loadPushStatus();
    paintListCta();
  } else if (document.body.dataset.tab === "list") {
    document.body.dataset.tab = flowStep === "plan" ? "compare" : "shop";
  }
  paintPlanBar();
}

function paintListCta() {
  if (!planBtn) return;
  const planned = currentTrip();
  const settled = planReady(lastOptimize) && planned?.stores?.length ? cartCardFigures(planned.stores) : null;
  const total = settled?.total || lastBarTotal || 0;
  const comparison = planned?.stores?.length ? singleStoreSavings(planned.stores.flatMap((store) => store.items || [])) : null;
  planBtn.textContent = listCompareCta({ total, savings: comparison?.savings });
  const instore = $("list-instore");
  if (instore) instore.hidden = list.size === 0;
}

let refineSnapshot = "";
function refineKey() {
  return [
    sortEl?.value || "",
    $("filter-brand")?.value || "",
    $("filter-sale")?.checked ? "1" : "0",
    $("filter-budget")?.checked ? "1" : "0",
    $("filter-priced")?.checked ? "1" : "0",
    $("filter-mine")?.checked ? "1" : "0",
    activeDepartment,
    query,
  ].join("|");
}
const aisleCache = new Map();
function openFilters(open) {
  if (open) refineSnapshot = refineKey();
  $("filters").classList.toggle("open", open);
  $("filters-open").setAttribute("aria-expanded", String(open));
  document.body.dataset.refine = open ? "1" : "";
  paintRefine();
  if (open) {
    const panel = $("filters");
    if (panel) panel.scrollTop = 0;
    $("refine-title")?.focus();
  }
}

let detailHistory = false;
let detailReturnFocus = null;
function closeProductDetail(fromHistory = false) {
  if (!(productDialog instanceof HTMLDialogElement) || !productDialog.open) {
    detailHistory = false;
    return;
  }
  productDialog.close();
  productDialog.removeAttribute("aria-modal");
  const restore = detailReturnFocus;
  detailReturnFocus = null;
  if (restore instanceof HTMLElement) restore.focus();
  if (!fromHistory && detailHistory) {
    detailHistory = false;
    history.back();
    return;
  }
  detailHistory = false;
}

function familyForProduct(product, card) {
  const key = card?.dataset?.familyKey || product?.familyKey || "";
  if (key && familiesByKey.has(key)) return familiesByKey.get(key);
  for (const family of familiesByKey.values()) {
    if (family?.id === product?.id) return family;
    if ((family?.variants || []).some((variant) => variant.id === product?.id)) return family;
  }
  return product;
}

function openProduct(product, choices = []) {
  const family = familyForProduct(product);
  const title = productDisplayName(family, product);
  const note = product.variantLabel || product.sizeLabel || "";
  const flavors = Array.isArray(family.flavors) ? family.flavors : [];
  const flavorKey = product.flavorKey || "";
  const sizes = (choices.length ? choices : flavorVariants(family, flavorKey).length ? flavorVariants(family, flavorKey) : Array.isArray(product.variants) ? product.variants : [])
    .map((item) => ({
      id: item.id || item.variantId || "",
      label: item.label || item.variantLabel || item.sizeLabel || item.name || "",
    }))
    .filter((item) => item.id && item.label);
  const flavorHtml =
    flavors.length > 1
      ? `<p class="choice-label">Flavor</p><div class="choice-row" role="radiogroup" aria-label="Flavor for ${escapeHtml(title)}">${choiceChips(
          title,
          "detail-flavor",
          flavors.map((flavor) => ({ value: flavor.key, label: flavor.label })),
          flavorKey
        )}</div>`
      : "";
  const sizeHtml = sizes.length <= 1
    ? `<p class="size-current">Current selection <span>${escapeHtml(sizes[0]?.label || note || "This size")}</span></p>`
    : `<div class="value-toggle" role="group" aria-label="Sort sizes"><button type="button" data-value-sort="unit" aria-pressed="true">Per oz</button><button type="button" data-value-sort="item" aria-pressed="false">Per item</button></div>
      <div class="choice-row" role="group" aria-label="Size">${sizes
        .map((item, index) => {
          const on = item.id === product.id || (index === 0 && !sizes.some((row) => row.id === product.id));
          return `<button type="button" class="chip" data-detail-size="${escapeHtml(item.id)}" aria-pressed="${on ? "true" : "false"}">${escapeHtml(item.label)}</button>`;
        })
        .join("")}</div>`;
  const spread = savingsSpreadSafe(product);
  const banner = krogerBannerName();
  const priceSplit = spread
    ? `<div class="detail-price-split">
        <p><span>${escapeHtml(banner)}</span><strong>${escapeHtml(money(spread.kroger))}</strong></p>
        <p><span>Walmart</span><strong>${escapeHtml(money(spread.walmart))}</strong></p>
      </div>`
    : "";
  const starred = readStarredUsuals(localStorage).some(
    (row) => usualKey(row) === usualKey({ catalogId: product.id, name: title, flavor: product.flavorLabel || "", size: product.sizeLabel || product.label || "" })
  );
  productDialog.innerHTML = `<div class="sheet-body detail-sheet">
    <div class="detail-bar">
      <button type="button" class="text-btn" id="dialog-back">Back</button>
      <button type="button" class="icon-btn" id="dialog-close" aria-label="Close">×</button>
    </div>
    ${productPhotoHtml(product.imageUrls?.[0] || family.imageUrls?.[0] || "", { className: "hero", resolve: mediaUrl, rest: (product.imageUrls || family.imageUrls || []).slice(1) })}
    <h2 id="dialog-title">${escapeHtml(title)}</h2>
    ${note ? `<p class="muted">${escapeHtml(note)}</p>` : ""}
    <p class="price">${escapeHtml(priceText(product))}</p>
    ${priceSplit}
    <p class="muted estimate-note">${escapeHtml(ESTIMATE_NOTE)}</p>
    ${flavorHtml}
    ${sizeHtml}
    <div class="detail-toggles">
      <button type="button" class="ghost" id="dialog-fav" aria-pressed="${starred ? "true" : "false"}">${starred ? "★ Favorited" : "★ Favorite"}</button>
      <button type="button" class="ghost" id="dialog-always" aria-pressed="false">Always prefer this brand</button>
      <label class="check-row"><input id="dialog-allow-swap" type="checkbox" ${allowSubsEl?.checked ? "checked" : ""} /> Allow similar swap</label>
    </div>
    <label class="detail-qty">Quantity
      <input id="dialog-qty" inputmode="numeric" value="1" aria-label="Quantity" />
    </label>
  </div>
  <div class="detail-cta">
    <button type="button" class="primary" id="dialog-add">Add to list · ${escapeHtml(priceText(product) || "")}</button>
  </div>`;
  if (!detailReturnFocus) detailReturnFocus = document.activeElement;
  if (!productDialog.open) productDialog.showModal();
  if (!detailHistory) {
    history.pushState({ ggDetail: 1 }, "");
    detailHistory = true;
  }
  const picked = () =>
    productDialog.querySelector("[data-size-id][aria-checked='true']")?.getAttribute("data-size-id") ||
    productDialog.querySelector("[data-detail-size][aria-pressed='true']")?.getAttribute("data-detail-size") ||
    product.id;
  productDialog.querySelectorAll("[data-detail-size], [data-size-id]").forEach((button) => {
    button.addEventListener("click", () => {
      productDialog.querySelectorAll("[data-detail-size], [data-size-id]").forEach((node) => {
        node.setAttribute("aria-pressed", "false");
        node.setAttribute("aria-checked", "false");
      });
      button.setAttribute("aria-pressed", "true");
      button.setAttribute("aria-checked", "true");
      const next = productsById.get(button.getAttribute("data-detail-size") || button.getAttribute("data-size-id") || "");
      const add = productDialog.querySelector("#dialog-add");
      if (add && next) add.textContent = `Add to list · ${priceText(next) || ""}`;
    });
  });
  productDialog.querySelectorAll("[data-value-sort]").forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.getAttribute("data-value-sort") === "item" ? "item" : "unit";
      productDialog.querySelectorAll("[data-value-sort]").forEach((node) => {
        node.setAttribute("aria-pressed", node.getAttribute("data-value-sort") === mode ? "true" : "false");
      });
      const row = productDialog.querySelector(".choice-row[aria-label='Size']");
      if (!row) return;
      const chips = [...row.querySelectorAll("[data-detail-size]")];
      chips.sort((left, right) => {
        const a = productsById.get(left.getAttribute("data-detail-size") || "") || {};
        const b = productsById.get(right.getAttribute("data-detail-size") || "") || {};
        if (mode === "item") return Number(a.price ?? a.typicalPrice ?? 0) - Number(b.price ?? b.typicalPrice ?? 0);
        return Number(a.unitPrice ?? a.price ?? 0) - Number(b.unitPrice ?? b.price ?? 0);
      });
      for (const chip of chips) row.appendChild(chip);
    });
  });
  productDialog.querySelectorAll("[data-detail-flavor]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextFlavor = button.getAttribute("data-detail-flavor") || "";
      const next = flavorVariants(family, nextFlavor)[0] || product;
      openProduct({ ...next, familyKey: family.familyKey, flavors: family.flavors, variants: family.variants }, []);
    });
  });
  productDialog.querySelector("#dialog-allow-swap")?.addEventListener("change", (event) => {
    const on = event.target instanceof HTMLInputElement && event.target.checked;
    if (allowSubsEl) allowSubsEl.checked = on;
    try {
      localStorage.setItem(SUBS_KEY, on ? "1" : "0");
    } catch {
      /* private browsing */
    }
    renderEstimate();
  });
  const dismiss = () => closeProductDetail(false);
  productDialog.querySelector("#dialog-add").onclick = () => {
    const qty = Math.max(1, Math.min(99, Math.floor(Number(productDialog.querySelector("#dialog-qty")?.value) || 1)));
    const id = picked();
    const chosen = productsById.get(id) || (Array.isArray(family.variants) ? family.variants.find((item) => item.id === id) : null) || product;
    addProduct(chosen, qty);
    closeProductDetail(false);
  };
  productDialog.querySelector("#dialog-fav").onclick = () => {
    const button = productDialog.querySelector("#dialog-fav");
    const on = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.textContent = on ? "★ Favorited" : "★ Favorite";
    toggleFavoriteProduct(product, title, on);
  };
  productDialog.querySelector("#dialog-always").onclick = () => {
    const button = productDialog.querySelector("#dialog-always");
    button.setAttribute("aria-pressed", "true");
    preferBrandAlways(product);
  };
  productDialog.querySelector("#dialog-close").onclick = dismiss;
  productDialog.querySelector("#dialog-back").onclick = dismiss;
}

function savingsSpreadSafe(product) {
  const offers = Array.isArray(product?.offers) ? product.offers : [];
  const kroger = offers.find((offer) => !/walmart/i.test(offer.storeName || ""));
  const walmart = offers.find((offer) => /walmart/i.test(offer.storeName || ""));
  if (!kroger || !walmart) return null;
  return { kroger: Number(kroger.price), walmart: Number(walmart.price) };
}

function toggleFavoriteProduct(product, title, on) {
  const starred = readStarredUsuals(localStorage).some(
    (row) => usualKey(row) === usualKey({ catalogId: product.id, name: title, flavor: product.flavorLabel || "", size: product.sizeLabel || product.label || "" })
  );
  if (starred !== on) {
    toggleStarredUsual(localStorage, {
      name: title,
      brand: product.brand || "",
      catalogId: product.id,
      flavor: product.flavorLabel || "",
      size: product.sizeLabel || product.label || "",
    });
  }
  paintUsuals();
}

function preferBrandAlways(product) {
  try {
    const profile = getUserProfile(localStorage);
    const family = product.familyKey || familyFromQuery(`${product.familyName || ""} ${product.name || ""}`);
    const next = learnPreference(profile, product, { family, locked: true, source: "always", replace: true });
    saveUserProfile(localStorage, next);
    toast("We'll prefer this brand next time.");
  } catch {
    toast("Saved this brand preference.");
  }
}

function openCoverage() {
  const found = weeklyAdBanners.length
    ? `<p class="muted">This week's ads for this ZIP: ${escapeHtml(weeklyAdBanners.map((banner) => banner.storeName).join(", "))}. Those prices are the ad, not the shelf.</p>`
    : "";
  coverageDialog.innerHTML = `<div class="sheet-body">
    <h2 id="coverage-title">Catalog coverage</h2>
    ${found}
    <ul class="offer-list">
      ${(coverage || [])
        .map((store) => {
          const detail = shopperCopy(store.detail);
          return `<li><span><strong>${escapeHtml(store.storeName)}</strong> · ${escapeHtml(store.label)}${detail ? `<br /><span class="muted">${escapeHtml(detail)}</span>` : ""}</span></li>`;
        })
        .join("")}
    </ul>
    <button type="button" class="primary" id="coverage-close">Close</button>
  </div>`;
  coverageDialog.showModal();
  coverageDialog.querySelector("#coverage-close").onclick = () => coverageDialog.close();
}

function pricingClass(pricing) {
  const source = pricing?.source;
  if (source === "live" || source === "cached_live" || source === "partner_feed") return "badge-live";
  if (source === "weekly_ad" || source === "cached_weekly_ad") return "badge-ad";
  if (source === "unavailable") return "badge-demo";
  return "badge-demo";
}

function checkedStoresHtml(payload, shown) {
  const reports = payload.pricingByStore ?? [];
  const shownNames = new Set(shown.map((store) => store.storeName));
  const extras = reports.filter((report) => !shownNames.has(report.storeName));
  if (!extras.length) return "";
  return `<h3>Also checked</h3><ul class="offer-list">${extras
    .map(
      (report) => `<li><span><strong>${escapeHtml(report.storeName)}</strong> · ${escapeHtml(report.label || "Unavailable")}<br /><span class="muted">${escapeHtml(report.detail || "")}</span></span></li>`
    )
    .join("")}</ul>`;
}

function summaryOf(stores) {
  if (!stores.length) return "No stores matched this list.";
  return stores
    .map((store) => {
      const count = store.itemCount ?? (store.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
      return `${count} ${store.storeName}`;
    })
    .join(" + ");
}

function tripId() {
  return tripFingerprint(lastOptimize?.stores || []);
}

function nearbyStoreChoice() {
  return storesForZip(normalizeZip(zipEl?.value || localStorage.getItem(ZIP_KEY) || ""));
}

function emptyCheckedStoreHtml(stores) {
  const notes = emptyStoreNotes(selectedStoreNames(), stores);
  if (!notes.length) return "";
  return `<ul class="empty-store-notes">${notes.map((note) => `<li class="empty-store-note">${escapeHtml(note)}</li>`).join("")}</ul>`;
}

function eggRankStore() {
  const names = selectedStoreNames();
  if (names.some((name) => name.toLowerCase() === "kroger")) return "Kroger";
  if (names.some((name) => name.toLowerCase() === "walmart")) return "Walmart";
  return names[0] || "";
}

function selectedStoreNames() {
  const nearby = nearbyStoreChoice();
  const raw = nearby.stores.length ? nearby.stores : planningStoreNames();
  const universe = visibleStoreNames(raw);
  const fallback = universe.length ? universe : ["Kroger", "Walmart"];
  const picked = getUserProfile(localStorage).shopStores;
  if (!Array.isArray(picked) || !picked.length) return fallback;
  const next = visibleStoreNames(picked).filter((name) => fallback.includes(name));
  return next.length ? next : fallback;
}

function narrowStores(stores) {
  return filterTripStores(stores, selectedStoreNames());
}

function spreadTrip() {
  if (!lastOptimize) return null;
  const threshold = tripEdits.fewerStops ? 8 : 2;
  const base = applyTripEdits(dedupeStores(lastOptimize.stores ?? []), tripEdits, lastOptimize.capabilities || {});
  const stores = narrowStores(base.stores);
  if (planLimited("multiStoreSplit")) return { ...base, stores };
  const consolidated = consolidateStops(stores, threshold, lastOptimize.capabilities || {});
  return { ...consolidated, stores: narrowStores(consolidated.stores || []) };
}

function listEntries() {
  return [...list.values()].map((entry) => ({
    id: entry.product?.id || "",
    upc: entry.product?.upc || "",
    name: entry.product?.catalogName || entry.product?.familyName || entry.product?.name || "",
    quantity: entry.quantity,
  }));
}

function listSignature() {
  return listEntries()
    .map((entry) => `${entry.id}|${entry.name}|${entry.quantity}`)
    .sort()
    .join("\n");
}

let replanTimer = 0;
let plannedSignature = "";
let reviewSignature = "";
let pinTabTop = false;
let quietRetryAttempt = 0;
const reviewTotals = createDisplayedTotal();
let planStartedAt = 0;
let planTicker = 0;
const missingSwapProducts = new Map();

function refreshPlanSurfaces() {
  if (flowStep === "shop") renderShop();
  else if (flowStep === "plan") paintTrip();
  paintPlanBar();
}

function currentRestockSuggestions() {
  return mergeRestockSuggestions({
    trips: readPastTrips(localStorage),
    shelfItems: readShelfScan(localStorage),
    listItems: [...list.values()].map((entry) => ({
      name: entry.product?.familyName || entry.product?.name,
      upc: entry.product?.upc,
    })),
    dismissed: readRestockDismissed(localStorage),
  });
}

function paintRestock() {
  const host = $("restock-home");
  if (!host) return;
  const html = restockHomeHtml(currentRestockSuggestions(), escapeHtml);
  host.innerHTML = html;
  host.hidden = !html;
}

function onListChanged() {
  paintRestock();
  const sig = listSignature();
  if (!list.size) {
    lastOptimize = null;
    plannedSignature = "";
    clearTripSnapshot(localStorage);
    clearPlanCache(localStorage);
    window.clearTimeout(replanTimer);
    refreshPlanSurfaces();
    return;
  }
  refreshPlanSurfaces();
  if (!lastOptimize || plannedSignature === sig || flowStep === "add") return;
  window.clearTimeout(replanTimer);
  replanTimer = window.setTimeout(() => {
    if (!list.size || listSignature() === plannedSignature) return;
    void planTrip({ stay: true });
  }, 280);
}

function reviewState() {
  const spread = spreadTrip();
  if (!spread) return null;
  const plans = buildReviewPlans(spread.stores);
  const mode =
    tripEdits.planMode === "custom"
      ? "custom"
      : tripEdits.planMode === "single" && plans.single
        ? "single"
        : tripEdits.planMode === "fewer" && plans.fewer
          ? "fewer"
          : "spread";
  return { spread, plans, mode };
}

function presentPlan(stores) {
  return applyTripEdits(stores || [], {}, lastOptimize?.capabilities || {}).stores;
}

function currentTrip() {
  if (!list.size) return null;
  const state = reviewState();
  if (!state) return null;
  if (state.mode === "custom") return state.spread;
  if (state.mode === "single" && state.plans.single?.stores?.length) {
    const stores = presentPlan(state.plans.single.stores);
    const total = Math.round(stores.reduce((sum, store) => sum + (Number(store.subtotal) || 0), 0) * 100) / 100;
    return { ...state.spread, stores, total, stale: stores.length === 0 };
  }
  const chosen = state.mode === "fewer" && state.plans.fewer ? state.plans.fewer : state.plans.best;
  if (!chosen?.stores?.length) return state.spread;
  const stores = presentPlan(chosen.stores);
  const total = Math.round(stores.reduce((sum, store) => sum + (Number(store.subtotal) || 0), 0) * 100) / 100;
  return { ...state.spread, stores, total, stale: stores.length === 0 };
}

function rememberTrip() {
  if (!lastOptimize) return;
  saveTripSnapshot(localStorage, lastOptimize, tripEdits);
}

function shareEnv() {
  return {
    capacitorShare: window.Capacitor?.Plugins?.Share,
    navigatorShare: typeof navigator.share === "function" ? (data) => navigator.share(data) : undefined,
    copy: copyText,
  };
}

function labelClass(label) {
  if (typeof label === "string" && label.startsWith("Last seen price")) return "badge-cached";
  if (label === "Live shelf price" || label === "Partner feed") return "badge-live";
  if (label === "Weekly ad" || label === "Weekly ad, not shelf price") return "badge-ad";
  return "badge-demo";
}

function itemPriceLabel(item, store) {
  const source = item?.priceSource;
  if (source === "weekly_ad" || source === "cached_weekly_ad") return "Weekly ad, not shelf price";
  if (source) return priceSourceLabel(source, item?.priceSeenAt);
  return store?.handoff?.priceLabel || store?.pricing?.label || priceSourceLabel(store?.pricing?.source);
}

function planLimited(feature) {
  return Boolean(lastOptimize?.entitlement?.limited?.includes(feature));
}

function exportRow(scope, storeName, actionType) {
  const storeAttr = storeName ? ` data-export-store="${escapeHtml(storeName)}"` : "";
  const instacartScope = scope === "store" ? "store" : "list";
  const showInstacart =
    instacartEnabled && !planLimited("cartHandoffs") && actionType !== "kroger_cart" && actionType !== "walmart_cart";
  const instacart = showInstacart
    ? `<button type="button" class="instacart-cta" data-instacart-scope="${instacartScope}"${storeName ? ` data-instacart-store="${escapeHtml(storeName)}"` : ""}><img src="/instacart-carrot.svg" alt="" />Add to Instacart</button>`
    : "";
  return `<div class="export-row" aria-label="${scope === "store" ? "Share this store" : "Share this trip"}">
    <button type="button" class="ghost" data-export="copy"${storeAttr}>Copy list</button>
    <button type="button" class="ghost" data-export="share"${storeAttr}>Share</button>
    <button type="button" class="ghost" data-export="print"${storeAttr}>Print or PDF</button>
    <button type="button" class="ghost" data-export="link"${storeAttr}>Shareable link</button>
    ${instacart}
  </div>`;
}

function changeControl(item) {
  const move = moveControl(item);
  if (!move) return "";
  const label = item.matchKind === "substitute" || item.matchKind === "swap" ? "Change this swap" : "Change store";
  return `<details class="move-details"><summary>${label}</summary>${move}</details>`;
}

function sameStoreName(left, right) {
  return String(left || "").trim().toLowerCase() === String(right || "").trim().toLowerCase();
}

function moveLine(lineId, storeName) {
  if (!lineId || !storeName) return;
  if (planLimited("multiStoreSplit")) {
    openPaywall();
    return;
  }
  const moves = { ...tripEdits.moves };
  tripEdits = { ...tripEdits, planMode: "custom" };
  const original = (lastOptimize?.stores || [])
    .flatMap((store) => store.items || [])
    .find((item) => item.lineId === lineId);
  const locked = tripEdits.lockedStore;
  const backToOriginal = original && sameStoreName(storeName, original.storeName) && !locked;
  const backToLock = locked && sameStoreName(storeName, locked);
  if (backToOriginal || backToLock) delete moves[lineId];
  else moves[lineId] = storeName;
  tripEdits = { ...tripEdits, moves };
  rememberTrip();
  paintTrip();
  if (flowStep === "shop") renderShop();
}

function moveControl(item) {
  if (planLimited("multiStoreSplit")) return "";
  const offers = item.offers || [];
  if (offers.length < 2 || !item.lineId) return "";
  const options = offers
    .map((offer) => {
      const selected = sameStoreName(offer.storeName, item.storeName) ? " selected" : "";
      return `<option value="${escapeHtml(offer.storeName)}"${selected}>${escapeHtml(moveOptionLabel(offer, item.price))}</option>`;
    })
    .join("");
  return `<label class="move">Move
    <select data-move-line="${escapeHtml(item.lineId)}" aria-label="Move ${escapeHtml(item.name)} to another store">${options}</select>
  </label>`;
}

function shopperButtonLabel(store) {
  const label = reviewCheckoutLabel({
    ...store,
    displayName: displayStoreName(store?.storeName),
  });
  if (label) return label;
  if (store?.handoff?.action?.type === "walmart_cart") return "Open in Walmart cart";
  return label;
}

function swapLine(item) {
  const swapped = item.matchKind === "swap" || item.matchKind === "substitute";
  const note = item.swapNote || (swapped ? swapSentence(item.substitutedFor || item.query || item.name, item.storeName, item.name) : "");
  if (!note) return "";
  const back =
    item.exactStore && item.lineId && !sameStoreName(item.exactStore, item.storeName)
      ? `<button type="button" class="text-btn" data-switch-back="${escapeHtml(item.lineId)}" data-switch-store="${escapeHtml(item.exactStore)}">Switch back</button>`
      : "";
  return `<span class="swap-note">${escapeHtml(note)}${back}</span>`;
}

function primaryAction(store) {
  if (!store?.storeName) return "";
  const action = store.handoff?.action;
  if (!action) return "";
  const label = shopperButtonLabel(store);
  if (planLimited("cartHandoffs")) {
    return `<button class="handoff-btn" type="button" data-open-paywall="1">${escapeHtml(action.label || "Grocery Gitter Pro")}</button>`;
  }
  if (action.type === "coming_soon") {
    return `<button class="handoff-btn" type="button" disabled>${escapeHtml(action.label || "Coming soon")}</button>`;
  }
  if (action.type === "kroger_cart") {
    return `<button class="handoff-btn" type="button" data-kroger="${escapeHtml(store.storeName)}">${escapeHtml(label)}</button>`;
  }
  if (action.type === "walmart_cart" && action.url) {
    const fallback = action.fallbackUrl || storeSearchUrl(store.storeName, store.items?.[0]) || "";
    return `<button class="handoff-btn" type="button" data-walmart-cart="${escapeHtml(action.url)}" data-walmart-fallback="${escapeHtml(fallback)}">${escapeHtml(label)}</button>`;
  }
  if (usesStoreReadyList(store.storeName)) {
    return `<button class="handoff-btn" type="button" data-shopping-mode="${escapeHtml(store.storeName)}">Shopping mode</button>`;
  }
  return `<button class="handoff-btn" type="button" data-shop-list="${escapeHtml(store.storeName)}">${escapeHtml(label)}</button>`;
}

function searchLinkTargetAttrs() {
  const target = storeSearchLinkTarget({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
  });
  return target ? ` target="${target}" rel="noopener noreferrer"` : "";
}

function readySearchAnchor(storeName, item, url) {
  const href = url || storeSearchUrl(storeName, item);
  if (!href) return "";
  const name = displayProductName(item?.name, item?.brand) || item?.name || "item";
  return `<a class="text-btn ready-search" href="${escapeHtml(href)}" data-external-link="${escapeHtml(href)}" data-store-leave="${escapeHtml(storeName)}"${searchLinkTargetAttrs()}>Search<span class="sr-only"> ${escapeHtml(storeName)} for ${escapeHtml(name)}</span></a>`;
}

function checkBag() {
  return { line: readChecks(localStorage, tripId()), item: readItemChecks(localStorage) };
}

function mergedTripChecks(stores) {
  const bag = checkBag();
  const merged = { ...bag.line };
  for (const id of shopChecked) merged[id] = true;
  for (const store of stores || []) {
    for (const item of store.items || []) {
      if (item?.lineId && (shopChecked.has(item.lineId) || itemIsChecked(item, store.storeName, bag.line, bag.item))) merged[item.lineId] = true;
    }
  }
  return merged;
}

function rowOn(item, storeName, bag = checkBag()) {
  return itemIsChecked(item, storeName, bag.line, bag.item);
}

function checkAttrs(item, storeName) {
  const key = itemCheckKey(storeName, item);
  return ` data-check-store="${escapeHtml(storeName || "")}" data-check-key="${escapeHtml(key)}"`;
}

function readyRowsHtml(model, checks, itemChecks = readItemChecks(localStorage)) {
  const bag = { line: checks, item: itemChecks };
  return model.groups
    .map((group) => {
      const aisle = group.aisle ? ` · ${escapeHtml(group.aisle)}` : "";
      const rows = group.items
        .map((item) => {
          const on = rowOn(item, model.storeName, bag);
          const price = item.priceLabel ? `<span class="ready-price">${escapeHtml(item.priceLabel)}</span>` : "";
          const search = readySearchAnchor(model.storeName, item, item.searchUrl);
          const full = item.fullName && item.fullName !== item.name ? item.fullName : "";
          const title = full
            ? `<button type="button" class="item-title" data-full-name="${escapeHtml(full)}" data-short-name="${escapeHtml(item.name)}">${escapeHtml(item.name)}</button>`
            : escapeHtml(item.name);
          return `<li class="ready-line${on ? " is-done" : ""}" data-ready-line="${escapeHtml(item.lineId)}">
            <label class="ready-check">
              <input type="checkbox" data-trip-check="${escapeHtml(item.lineId)}"${checkAttrs(item, model.storeName)}${on ? " checked" : ""} />
              <span class="ready-name">${item.quantity} × ${title}</span>
            </label>
            ${price}
            ${search}
          </li>`;
        })
        .join("");
      return `<section class="ready-group"><h5>${escapeHtml(group.department || "Other")}${aisle}</h5><ul class="ready-lines">${rows}</ul></section>`;
    })
    .join("");
}

function readyActionsHtml(storeName) {
  const store = escapeHtml(storeName);
  return `<div class="export-row" aria-label="Store-ready list actions">
    <button type="button" class="ghost" data-ready-action="copy" data-ready-store="${store}">Copy list</button>
    <button type="button" class="ghost" data-ready-action="share" data-ready-store="${store}">Share</button>
    <button type="button" class="ghost" data-ready-action="print" data-ready-store="${store}">Print</button>
    <button type="button" class="ghost" data-ready-action="csv" data-ready-store="${store}">Download CSV</button>
  </div>`;
}

function withListFamily(item) {
  if (item?.familyName) return item;
  const wanted = String(item?.query || item?.name || "").trim().toLowerCase();
  if (!wanted) return item;
  for (const entry of list.values()) {
    const product = entry.product || {};
    const names = [product.catalogName, product.name, product.familyName]
      .map((value) => String(value || "").trim().toLowerCase())
      .filter(Boolean);
    if (names.includes(wanted) && product.familyName) return { ...item, familyName: product.familyName };
  }
  return item;
}

function familyReadyStore(store) {
  return { ...store, items: (store.items || []).map((item) => withListFamily(item)) };
}

function storeReadyCardHtml(store, checks) {
  const model = buildStoreReadyList(familyReadyStore(store));
  const rows = readyRowsHtml(model, checks);
  const subtotal = model.subtotalLabel
    ? `<p class="ready-subtotal"><span>Subtotal <span class="before-tax">before tax</span></span><strong>${escapeHtml(model.subtotalLabel)}</strong></p>`
    : "";
  return `<section class="store-ready" aria-label="Store-ready list">
    <h4>Store-ready list</h4>
    <p class="ready-hint"><strong>${escapeHtml(model.hintTitle)}.</strong> ${escapeHtml(model.hint)}</p>
    ${rows || "<p class='muted'>Nothing on this list.</p>"}
    ${subtotal}
    ${handoffMinimumHtml(store, readOrderMinimum(localStorage), escapeHtml)}
    ${readyActionsHtml(store.storeName)}
    <button class="handoff-btn" type="button" data-shopping-mode="${escapeHtml(store.storeName)}">Shopping mode</button>
  </section>`;
}

function addOwnCoupon(button) {
  const form = button.closest("form");
  const error = form?.querySelector("[data-coupon-error]");
  const line = form?.querySelector("[data-coupon-line]");
  const selected = line?.selectedOptions?.[0];
  if (form?.dataset.couponHold === "store") {
    if (error) {
      error.hidden = false;
      error.textContent = "This coupon is for a different store, so it is not applied here.";
    }
    return;
  }
  const parsed = parseCouponForm({
    storeName: form?.dataset.couponStore || "",
    lineId: line?.value || "",
    itemName: selected?.textContent || "",
    kind: form?.querySelector("[data-coupon-kind]")?.value,
    amount: form?.querySelector("[data-coupon-amount]")?.value,
    expiresOn: form?.querySelector("[data-coupon-expires]")?.value,
    minQuantity: form?.querySelector("[data-coupon-min-qty]")?.value,
    minSpend: form?.querySelector("[data-coupon-min-spend]")?.value,
    conditions: form?.querySelector("[data-coupon-conditions]")?.value,
    source: form?.querySelector("[data-coupon-source]")?.value,
  });
  if (!parsed.ok) {
    if (error) {
      error.hidden = false;
      error.textContent = parsed.error;
    }
    return;
  }
  upsertCoupon(localStorage, parsed.coupon);
  scheduleAccountSync();
  paintTrip();
}

function planReady(payload) {
  return planIsShowable(payload);
}

function clearPlanTabBusy() {
  setBusy(document.querySelector('[data-flow="plan"]'), false);
}

function pendingReviewNames(payload, stores) {
  if (!planning) return [];
  const have = new Set((stores || []).map((store) => String(store?.storeName || "").trim().toLowerCase()).filter(Boolean));
  const names = [];
  const push = (name) => {
    const label = String(name || "").trim();
    const key = label.toLowerCase();
    if (!label || have.has(key) || names.some((row) => row.toLowerCase() === key)) return;
    names.push(label);
  };
  for (const name of payload?.pendingStores || []) push(name);
  for (const row of payload?.pricingByStore || []) {
    if (row?.check && row.check !== "ok") push(row.storeName);
  }
  return names;
}

function renderTrip(payload, options = {}) {
  const kept = Boolean(payload?.keptPreviousPrices);
  const showable = planIsShowable(payload);
  if (!showable) {
    if (flowStep === "shop") {
      if (!planReady(lastOptimize)) renderShop();
    } else if (flowStep === "plan") paintReviewLoading(planning ? REVIEW_LOADING_STATUS : REVIEW_GAVE_UP_STATUS);
    if (!planning) clearPlanTabBusy();
    return;
  }
  const signature = listSignature();
  const figures = cartCardFigures(dedupeStores(payload?.stores || []));
  if (!(Number(figures.total) > 0)) {
    if (flowStep === "plan") paintReviewLoading(planning ? REVIEW_LOADING_STATUS : REVIEW_GAVE_UP_STATUS);
    if (!planning) clearPlanTabBusy();
    return;
  }
  const published = reviewTotals.publish(signature, figures.total, { complete: true, force: Boolean(options.force) || !(Number(lastOptimize?.total) > 0) });
  const total = published == null ? figures.total : published;
  const sameTotal = planReady(lastOptimize) && reviewSignature === signature && Math.abs(Number(lastOptimize.total) - total) < 0.009;
  if (!options.force && sameTotal && (options.fromCache || kept)) {
    clearPlanTabBusy();
    if (flowStep === "shop") renderShop();
    else if (!tripEl?.querySelector("[data-review-shell]")) paintTrip();
    else {
      paintPlanBar();
      settleEntryScroll();
    }
    return;
  }
  const unavailable = genuineUnfound(payload?.unavailable, payload?.pricingByStore);
  lastOptimize = {
    ...payload,
    partial: false,
    pendingStores: planning ? payload?.pendingStores || [] : [],
    keptPreviousPrices: kept,
    unavailable,
    toFindInStore: toFindRecords(unavailable),
    stores: figures.stores.length ? figures.stores : payload?.stores || [],
    total,
  };
  if (!options.prefetch) reviewSignature = signature;
  if (!options.keepEdits) {
    plannedSignature = signature;
    tripEdits = { lockedStore: null, moves: {} };
  } else if (!plannedSignature) {
    plannedSignature = signature;
  }
  rememberTrip();
  publishTripState();
  clearPlanTabBusy();
  if (flowStep === "shop") renderShop();
  else paintTrip();
}

function tripMarkerAt() {
  try {
    return Math.max(
      Number(JSON.parse(localStorage.getItem("gg-trip-cleared") || "null")?.at) || 0,
      Number(JSON.parse(localStorage.getItem("gg-trip-completed") || "null")?.at) || 0
    );
  } catch {
    return 0;
  }
}

function snapshotTripRecord(savedAt = Date.now()) {
  const cleared = explicitClear && list.size === 0;
  const marker = cleared ? tripMarkerAt() || savedAt : 0;
  return {
    items: [...list.values()].map((entry) => ({
      id: entry.product?.id,
      itemId: entry.itemId || entry.product?.id,
      name: entry.product?.familyName || entry.product?.name,
      brand: entry.product?.brand || "",
      quantity: entry.quantity,
      sizeLabel: entry.product?.sizeLabel || "",
    })),
    plan: cleared ? null : lastOptimize,
    step: cleared ? "add" : flowStep,
    savedAt,
    clearedAt: marker,
    completedAt: cleared ? marker : 0,
  };
}

function enqueueTripWrite(record) {
  const factory = typeof indexedDB !== "undefined" ? indexedDB : null;
  const build = typeof record === "function" ? record : () => record;
  tripWriteChain = tripWriteChain.catch(() => false).then(() => writeTripDb(factory, build()));
  return tripWriteChain;
}

function publishTripState() {
  const record = {
    type: "gg-state",
    savedAt: Date.now(),
    step: flowStep,
    items: storedListCount(),
  };
  try {
    tripChannel?.postMessage(record);
  } catch {
    /* this browser has no BroadcastChannel */
  }
  enqueueTripWrite(() => snapshotTripRecord(record.savedAt));
}

function hydrateListFromStorage() {
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
  } catch {
    saved = [];
  }
  if (!Array.isArray(saved)) return 0;
  for (const row of saved) {
    if (!row?.id && !row?.itemId && !row?.name) continue;
    rememberLocalRow(row);
  }
  loadCachedTrip();
  return list.size;
}

function annotatePreference(item) {
  const noted = item || {};
  const name = String(noted.name || "").toLowerCase();
  for (const entry of list.values()) {
    if (!entry.preferenceFamily) continue;
    const productName = String(entry.product?.familyName || entry.product?.name || "").toLowerCase();
    const swappedTo = String(entry.preferenceSwap?.to || "").toLowerCase();
    const matches = (name && productName && (name.includes(productName) || productName.includes(name))) || (swappedTo && name.includes(swappedTo));
    if (!matches) continue;
    if (entry.preferenceSwap?.from && entry.preferenceSwap?.to) {
      return {
        ...noted,
        matchKind: "swap",
        preferenceSwap: true,
        preferenceFamily: entry.preferenceFamily,
        substitutedFor: entry.preferenceSwap.from,
      };
    }
    return { ...noted, preferenceFamily: entry.preferenceFamily };
  }
  return noted;
}

function productTitleHtml(item) {
  const full = displayProductName(item?.name, item?.brand) || cleanTitle(item?.name) || "Item";
  const short = shortProductTitle({ name: full, brand: item?.brand, size: item?.size }) || full;
  if (short === full) return escapeHtml(short);
  return `<button type="button" class="item-title" data-full-name="${escapeHtml(full)}" data-short-name="${escapeHtml(short)}">${escapeHtml(short)}</button>`;
}

function cleanTitle(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function reviewItemLine(item) {
  const noted = annotatePreference(lists().annotate(item));
  const full = displayProductName(noted.name, noted.brand) || noted.name || "Item";
  const label = shortProductTitle({ name: full, brand: noted.brand, size: noted.size }) || full;
  const amount = Number(noted.itemTotal ?? noted.price);
  const price = Number.isFinite(amount) ? priceFigure(amount) : "";
  return `${noted.quantity} × ${label}${price ? ` · ${price}` : ""}`;
}

function reviewSwapLines(store) {
  return (store.items || [])
    .map((item) => {
      const noted = annotatePreference(lists().annotate(item));
      const swap = plainSwap(noted);
      if (!swap) return "";
      const change = noted.preferenceFamily
        ? ` <button type="button" class="linkish" data-pref-change="${escapeHtml(noted.preferenceFamily)}">${escapeHtml(swap.change)}</button>`
        : noted.lineId
          ? ` <button type="button" class="linkish" data-change-line="${escapeHtml(noted.lineId)}">${escapeHtml(swap.change)}</button>`
          : "";
      return `<p class="swap-quiet">${escapeHtml(swap.text)}${change}</p>`;
    })
    .join("");
}

function calmItemRow(item) {
  item = annotatePreference(lists().annotate(item));
  const swap = plainSwap(item);
  const rawNote = calmPriceNote(item.priceSource);
  const note = rawNote === "sample price" ? "" : rawNote;
  const amount = Number(item.itemTotal ?? item.price);
  const price = Number.isFinite(amount) ? priceFigure(amount) : "Price unavailable";
  const change = swap
    ? item.preferenceFamily
      ? ` <button type="button" class="linkish" data-pref-change="${escapeHtml(item.preferenceFamily)}">${escapeHtml(swap.change)}</button>`
      : item.lineId
        ? ` <button type="button" class="linkish" data-change-line="${escapeHtml(item.lineId)}">${escapeHtml(swap.change)}</button>`
        : ""
    : "";
  const sale = saleBadgeMarkup(item);
  return `<li class="calm-item">
    <p class="item-name">${item.quantity} × ${productTitleHtml(item)}${note ? ` <span class="muted">${escapeHtml(note)}</span>` : ""}</p>
    <p class="item-price">${sale}<strong>${escapeHtml(price)}</strong></p>
    ${swap ? `<p class="swap-quiet">${escapeHtml(swap.text)}${change}</p>` : ""}
  </li>`;
}

function tripStoreFromName(storeName) {
  const name = String(storeName || "").trim().toLowerCase();
  const stores = currentTrip()?.stores || lastOptimize?.stores || [];
  return stores.find((store) => String(store?.storeName || "").trim().toLowerCase() === name) || { storeName, subtotal: 0 };
}

function bindLoyaltyAndMinimumFields(storeNames) {
  const names = (storeNames || []).map((name) => String(name || "").trim()).filter(Boolean);
  const saveLoyalty = () => {
    const byStore = {};
    tripEl?.querySelectorAll("[data-loyalty-store]").forEach((input) => {
      const store = input.getAttribute("data-loyalty-store") || "";
      if (store) byStore[store] = input.value;
    });
    saveLoyaltyEstimate(localStorage, {
      tripDollars: $("loyalty-trip")?.value,
      fuelCentsPerGal: $("loyalty-fuel")?.value,
      byStore,
    });
    paintTrip();
  };
  const saveMinimum = () => {
    const byStore = {};
    tripEl?.querySelectorAll("[data-order-min-store]").forEach((input) => {
      const store = input.getAttribute("data-order-min-store") || "";
      if (store) byStore[store] = input.value;
    });
    saveOrderMinimum(localStorage, {
      tripMinimum: $("order-min-trip")?.value,
      byStore,
      note: $("order-min-note")?.value,
    });
    paintTrip();
  };
  ["loyalty-trip", "loyalty-fuel"].forEach((id) => {
    const field = $(id);
    if (field) field.onchange = saveLoyalty;
  });
  tripEl?.querySelectorAll("[data-loyalty-store]").forEach((input) => {
    input.onchange = saveLoyalty;
  });
  ["order-min-trip", "order-min-note"].forEach((id) => {
    const field = $(id);
    if (field) field.onchange = saveMinimum;
  });
  tripEl?.querySelectorAll("[data-order-min-store]").forEach((input) => {
    input.onchange = saveMinimum;
  });
  void names;
}

function customizeBlock(stores) {
  const moves = customizeRowsHtml(
    (stores || []).flatMap((store) => store.items || []),
    (item) => shortItemTitle(item)
  );
  const locks = planLimited("multiStoreSplit")
    ? ""
    : (stores || [])
        .map((store) =>
          tripEdits.lockedStore === store.storeName
            ? `<button type="button" class="ghost" data-unlock-store>Unlock ${escapeHtml(store.storeName)}</button>`
            : `<button type="button" class="ghost" data-lock-store="${escapeHtml(store.storeName)}">Prefer ${escapeHtml(store.storeName)}</button>`
        )
        .join("");
  return `<details class="customize" id="customize">
    <summary>Customize</summary>
    <p class="muted">We already picked the lowest prices. Change a store only if you want to.</p>
    ${tripEdits.lockedStore ? `<p class="lock-note">${escapeHtml(tripEdits.lockedStore)} is preferred for this trip.</p>` : ""}
    ${locks}
    ${moves}
    ${stopCostFieldHtml(readStopCost(localStorage), escapeHtml)}
    <label class="check-row"><input id="customize-subs" type="checkbox" ${allowSubsEl.checked ? "checked" : ""} /> Allow a different product when a store is missing it</label>
    ${exportRow("trip")}
  </details>`;
}

function reviewItemRows(items) {
  return dedupeReviewLines(items, (item) => shortItemTitle(item))
    .map((item) => {
      const qty = Number(item.quantity) > 1 ? ` x${item.quantity}` : "";
      const amount = Number(item.itemTotal ?? linePrice(item));
      const price = Number.isFinite(amount) && amount > 0 ? priceFigure(amount) : "";
      const lineKey = String(item.lineId || item.title || "").replace(/"/g, "");
      const source = price ? `<span class="price-source" title="Estimated shelf price. Not a checkout total.">est.</span>` : "";
      const save = Number(item.savings ?? item.storeSavings);
      const saveBadge = Number.isFinite(save) && save > 0.049 ? `<span class="save-badge">Save ${escapeHtml(priceFigure(save))}</span>` : "";
      const move = item.lineId && (item.offers || []).length > 1
        ? `<button type="button" class="text-btn" data-move-open="${escapeHtml(item.lineId)}" aria-label="Move ${escapeHtml(item.title || item.name || "item")}">Move</button>`
        : "";
      const swap = item.lineId
        ? `<button type="button" class="text-btn" data-change-line="${escapeHtml(item.lineId)}" aria-label="Swap ${escapeHtml(item.title || item.name || "item")}">Swap</button>`
        : "";
      return `<li class="review-line" data-review-line="${escapeHtml(lineKey)}"><span>${escapeHtml(item.title)}${escapeHtml(qty)}</span>${price ? `<strong>${escapeHtml(price)}</strong>${source}` : ""}${saveBadge}<span class="line-actions">${move}${swap}<button type="button" class="fav-star" data-fav-star="1" data-fav-name="${escapeHtml(item.title || item.name || "")}" data-fav-id="${escapeHtml(item.productId || item.lineId || "")}" aria-pressed="${readStarredUsuals(localStorage).some((row) => usualKey(row) === usualKey({ name: item.title || item.name || "" })) ? "true" : "false"}" aria-label="Favorite ${escapeHtml(item.title || item.name || "item")}">★</button></span></li>`;
    })
    .join("");
}

function linePrice(item) {
  const qty = Math.max(1, Number(item?.quantity) || 1);
  const price = Number(item?.price);
  if (Number.isFinite(price)) return price * qty;
  return Number(item?.itemTotal);
}

function reviewStoreArticle(store, couponSummary, coupons) {
  const total = Number.isFinite(Number(store.subtotal)) ? priceFigure(store.subtotal) : "";
  const storeSummary = (couponSummary.byStore || []).find((row) => row.storeName === store.storeName);
  const page = store.handoff?.coupon?.url ? store.handoff.coupon : couponPageFor(store.storeName);
  const callout = cartCouponCallout(store.storeName, page, displayStoreName(store.storeName));
  const couponsHtml = storeCouponMarkup(store, {
    page,
    rows: storeSummary?.rows || [],
    storeSummary,
    clipped: isClipped(localStorage, tripId(), store.storeName),
    canEnter: !planLimited("ownCoupons"),
    open: true,
    coupons,
    omitLink: Boolean(callout),
  });
  const lines = dedupeReviewLines(store.items || [], (item) => shortItemTitle(item));
  const units = (store.items || []).reduce((sum, item) => sum + (Number(item.quantity) > 0 ? Number(item.quantity) : 0), 0);
  const countLabel = storeLineLabel(lines.length, units);
  const mark = handoffMark(store);
  const displayName = displayStoreName(store.storeName);
  const action = withCheckoutLabel(primaryAction(store), reviewCheckoutLabel({ ...store, displayName }));
  const walmartNote =
    store.handoff?.action?.type === "walmart_cart"
      ? `<p class="handoff-note">Opens a Walmart link. You review the cart there. This does not sign in to your Walmart account.</p>`
      : "";
  const failed = (lastOptimize?.pricingByStore || []).some((row) => {
    const same = String(row?.storeName || "").toLowerCase() === String(store.storeName || "").toLowerCase();
    const check = String(row?.check || "");
    return same && check && check !== "ok";
  });
  const loyalty = readLoyaltyEstimate(localStorage);
  const minimum = readOrderMinimum(localStorage);
  const miles = Number(store.distanceMiles ?? store.distance);
  const distance = Number.isFinite(miles) && miles > 0 ? `${miles.toFixed(1)} mi` : "";
  return reviewStoreCardHtml({
    name: displayName,
    storeKey: store.storeName,
    countLabel,
    total,
    distance,
    retryHtml: failed ? `<button type="button" class="ghost" data-plan-retry="1">Retry</button>` : "",
    minHeight: 0,
    extraHtml: `${orderMinimumWarningHtml(store, minimum, escapeHtml)}${storeLoyaltyLineHtml(loyalty, store.storeName, escapeHtml)}`,
    markHtml: `<span class="handoff-mark" data-handoff="${escapeHtml(mark.kind)}">${escapeHtml(mark.label)}</span>`,
    actionHtml: `${callout}${action}${walmartNote}`,
    itemsHtml: reviewItemRows(store.items || []),
    swapsHtml: reviewSwapLines(store),
    couponsHtml,
  });
}

function planStatusNow() {
  return planStatusHtml(
    planStatusModel(selectedStoreNames(), planProgress, {
      itemCount: list.size,
      startedAt: planStartedAt,
      now: Date.now(),
    })
  );
}

let entryScrollGeneration = 0;

function scrollPageTop() {
  const entryFrom = window.scrollY || 0;
  const generation = ++entryScrollGeneration;
  let cancelled = false;
  const cancelIfMoved = () => {
    const now = window.scrollY || 0;
    if (now <= 8) return;
    if (entryFrom > 8 && now <= entryFrom + 8) return;
    cancelled = true;
  };
  const cancelForInput = () => {
    cancelled = true;
  };
  const stopWatching = () => {
    window.removeEventListener("scroll", cancelIfMoved);
    window.removeEventListener("wheel", cancelForInput);
    window.removeEventListener("touchmove", cancelForInput);
  };
  window.addEventListener("scroll", cancelIfMoved, { passive: true });
  window.addEventListener("wheel", cancelForInput, { passive: true });
  window.addEventListener("touchmove", cancelForInput, { passive: true });
  applyInStoreScroll(
    (x, y) => window.scrollTo(x, y),
    (fn) =>
      requestAnimationFrame(() => {
        stopWatching();
        if (cancelled || generation !== entryScrollGeneration) return;
        fn();
      }),
    () => window.scrollY || 0,
    entryFrom
  );
}

function settleEntryScroll(extra = false) {
  if (extra && flowStep === "shop") {
    scrollPageTop();
    return;
  }
  if (!pinTabTop) return;
  if (flowStep !== "plan" && flowStep !== "shop") return;
  pinTabTop = false;
  scrollPageTop();
}

function reviewListLabels() {
  const names = [];
  for (const entry of list.values()) {
    const product = entry?.product || {};
    const label = String(product.familyName || product.catalogName || product.name || entry?.name || "").replace(/\s+/g, " ").trim();
    if (label) names.push(label);
  }
  return names;
}

function paintReviewLoading(status) {
  if (!tripEl || flowStep !== "plan") return;
  if (status === REVIEW_GAVE_UP_STATUS || status === REVIEW_FAILED_STATUS) {
    clearReviewRefresh();
    tripEl.innerHTML = `${compareToolbarHtml()}${krogerBannerHtml()}${walmartBannerNow()}${reviewGaveUpHtml(reviewListLabels(), status)}`;
    paintPlanBar();
    settleEntryScroll();
    return;
  }
  if (holdVisibleReview(status)) return;
  const existing = tripEl.querySelector("[data-review-stable='loading']");
  if (existing) {
    const line = existing.querySelector(".review-loading-status");
    if (status && line) line.textContent = status;
    paintPlanBar();
    settleEntryScroll();
    return;
  }
  tripEl.innerHTML = `${compareToolbarHtml()}${krogerBannerHtml()}${walmartBannerNow()}${reviewLoadingHtml(selectedStoreNames(), status)}`;
  paintPlanningStatus();
  paintPlanBar();
  settleEntryScroll();
}

function clearReviewRefresh() {
  document.querySelector("[data-review-refresh]")?.remove();
  tripEl?.querySelector("[data-review-shell]")?.removeAttribute("aria-busy");
}

/** Keep the priced Review on screen while a refresh is in flight. The note sits in a reserved row. */
function holdVisibleReview(status) {
  if (flowStep === "shop" && planReady(lastOptimize)) {
    clearReviewRefresh();
    return false;
  }
  const text = status || "Checking store prices";
  if (flowStep === "shop") {
    const shop = document.getElementById("shop");
    if (!(shop instanceof HTMLElement)) return false;
    let note = shop.querySelector("[data-review-refresh]");
    if (!(note instanceof HTMLElement)) {
      note = document.createElement("p");
      note.className = "shop-checking-banner";
      note.setAttribute("data-review-refresh", "1");
      note.setAttribute("role", "status");
      shop.insertBefore(note, shop.firstChild);
    }
    note.textContent = text;
    return true;
  }
  const shell = tripEl?.querySelector("[data-review-shell]");
  if (!(shell instanceof HTMLElement)) return false;
  shell.setAttribute("aria-busy", "true");
  const slot = shell.querySelector("[data-review-refresh-slot]") || shell;
  let note = slot.querySelector("[data-review-refresh]");
  if (!(note instanceof HTMLElement)) {
    note = document.createElement("p");
    note.className = "review-refresh-note";
    note.setAttribute("data-review-refresh", "1");
    note.setAttribute("role", "status");
    slot.appendChild(note);
  }
  note.textContent = text;
  return true;
}

function settledReviewPayload(signature, zip, force = false) {
  const cachedPlan = readPlanCache(localStorage);
  if (shouldReusePlan({ cache: cachedPlan, signature, zip, now: Date.now(), force })) {
    return { payload: cachedPlan.payload, savedAt: cachedPlan.savedAt, source: "cache" };
  }
  if (!force && reviewSignature === signature && planReady(lastOptimize)) {
    return { payload: lastOptimize, savedAt: lastOptimize.pricedAt, source: "memory" };
  }
  return null;
}

function reuseSettledReview() {
  const signature = listSignature();
  const zip = normalizeZip(zipEl.value);
  const hit = settledReviewPayload(signature, zip, false);
  if (!hit) return false;
  const shell = tripEl?.querySelector("[data-review-shell]");
  const shown = shell?.getAttribute("data-total");
  const shellSignature = shell?.getAttribute("data-signature");
  if (hit.source === "memory" && shell && shellSignature === signature && shown != null && Math.abs(Number(shown) - Number(lastOptimize?.total)) < 0.009) {
    paintPlanBar();
    settleEntryScroll();
    return true;
  }
  renderTrip(
    { ...hit.payload, pricedAt: hit.payload.pricedAt || hit.savedAt || Date.now() },
    { keepEdits: true, fromCache: true }
  );
  return true;
}

function paintPlanningStatus() {
  const html = planStatusNow();
  const slot = tripEl?.querySelector("[data-review-progress]");
  if (slot) {
    slot.innerHTML = html;
    return;
  }
  if (tripEl?.querySelector("[data-review-stable]")) return;
  const host = document.getElementById("plan-status-block");
  if (host) {
    host.outerHTML = html;
    return;
  }
  if (tripEl && planning && flowStep !== "plan") tripEl.insertAdjacentHTML("afterbegin", html);
}

function selectReviewMode(mode) {
  const next = mode === "single" ? "single" : mode === "fewer" ? "fewer" : "spread";
  const state = reviewState();
  if (next === "fewer" && !state?.plans?.fewer) return;
  if (next === "single" && !state?.plans?.single?.stores?.length) return;
  tripEdits = { ...tripEdits, planMode: next, planChosen: true, keepSplit: next === "single" ? false : tripEdits.keepSplit };
  rememberTrip();
  paintTrip();
  if (flowStep === "shop") renderShop();
  haptic();
}

let refreshAnchorWatch = 0;
let refreshHeldScroll = null;
let reviewUserScroll = null;
let reviewScrollWriting = false;

function releaseRefreshScrollGuard(watchId) {
  if (watchId && watchId === refreshAnchorWatch) refreshAnchorWatch += 1;
}

function writeReviewScroll(y) {
  reviewScrollWriting = true;
  const top = Math.max(0, y);
  window.scrollTo(0, top);
  // WebKit can ignore scrollTo until the scrolling element is nudged.
  if (Math.abs(window.scrollY - top) > 1) {
    const root = document.scrollingElement || document.documentElement;
    if (root) {
      root.scrollTop = top + 1;
      root.scrollTop = top;
    }
    if (document.body && document.body !== root) document.body.scrollTop = top;
  }
  window.setTimeout(() => {
    reviewScrollWriting = false;
  }, 0);
}

function rememberReviewUserScroll() {
  if (reviewScrollWriting) return;
  if (document.body?.dataset?.step !== "plan") return;
  const focused = document.activeElement;
  if (focused instanceof Element && focused.closest("#plan-refresh") && window.scrollY + 80 < (reviewUserScroll ?? 0)) return;
  reviewUserScroll = window.scrollY;
}

/**
 * A refresh can focus its button and the browser scrolls that control into view.
 * Correct that jump until the shopper actually scrolls. A wheel, touch, key, or
 * pointer gesture ends the correction immediately and keeps the new position.
 * WebKit often does not run requestAnimationFrame while this page is busy, so
 * the correction is on the task queue and lasts until the refresh finishes.
 */
function beginRefreshScrollGuard(startY) {
  const watchId = ++refreshAnchorWatch;
  refreshHeldScroll = startY;
  let handedToUser = false;
  let timer = 0;
  const detach = () => {
    window.clearTimeout(timer);
    window.removeEventListener("wheel", onUser, true);
    document.removeEventListener("touchstart", onTouch, true);
    document.removeEventListener("touchmove", onTouch, true);
    window.removeEventListener("pointerdown", onPointer, true);
    window.removeEventListener("keydown", onKey, true);
  };
  const finishUser = () => {
    if (handedToUser || watchId !== refreshAnchorWatch) return;
    handedToUser = true;
    refreshHeldScroll = null;
    refreshAnchorWatch += 1;
    detach();
  };
  const onUser = () => finishUser();
  const onTouch = () => {
    reviewUserOwned = true;
    reviewUserScroll = window.scrollY;
    finishUser();
  };
  const onPointer = (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest("#plan-refresh")) return;
    finishUser();
  };
  const onKey = (event) => {
    const key = event.key;
    if (key !== " " && key !== "Spacebar" && !/^(Arrow|Page|Home|End)/.test(key)) return;
    finishUser();
  };
  const correct = () => {
    if (handedToUser || watchId !== refreshAnchorWatch) {
      detach();
      return;
    }
    if (Math.abs(window.scrollY - startY) > 1) writeReviewScroll(startY);
    timer = window.setTimeout(correct, 50);
  };
  window.addEventListener("wheel", onUser, { capture: true, passive: true });
  document.addEventListener("touchstart", onTouch, { capture: true, passive: true });
  document.addEventListener("touchmove", onTouch, { capture: true, passive: true });
  window.addEventListener("pointerdown", onPointer, true);
  window.addEventListener("keydown", onKey, true);
  timer = window.setTimeout(correct, 0);
  return watchId;
}

function clearTripFloor() {
  if (tripEl) tripEl.style.minHeight = "";
}

function tripContentHeight() {
  if (!tripEl) return 0;
  return [...tripEl.children].reduce((sum, child) => sum + child.getBoundingClientRect().height, 0);
}

function reviewScrollSnapshot() {
  if (!tripEl) return null;
  const openStores = [...tripEl.querySelectorAll("details.store-fold[open]")]
    .map((node) => node.closest("[data-store]")?.getAttribute("data-store") || "")
    .filter(Boolean);
  let anchor = "";
  let anchorTop = null;
  let anchorText = "";
  for (const line of tripEl.querySelectorAll("[data-review-line]")) {
    const top = line.getBoundingClientRect().top;
    if (top >= 48 && top < window.innerHeight * 0.72) {
      anchor = line.getAttribute("data-review-line") || "";
      anchorTop = top;
      anchorText = line.textContent?.trim() || "";
      break;
    }
  }
  let scrollY = window.scrollY;
  if (reviewUserScroll != null && scrollY < 24 && reviewUserScroll > scrollY + 80) scrollY = reviewUserScroll;
  return { scrollY, height: tripContentHeight(), openStores, anchor, anchorTop, anchorText };
}

function reviewAnchorLine(snapshot) {
  if (!snapshot || !tripEl) return null;
  if (snapshot.anchor) {
    const byId = tripEl.querySelector(`[data-review-line="${CSS.escape(snapshot.anchor)}"]`);
    if (byId instanceof HTMLElement) return byId;
  }
  if (!snapshot.anchorText) return null;
  return [...tripEl.querySelectorAll("[data-review-line]")].find((node) => node.textContent?.trim() === snapshot.anchorText) || null;
}

function anchorDelta(snapshot) {
  if (snapshot?.anchorTop == null || !tripEl) return 0;
  const line = reviewAnchorLine(snapshot);
  if (!(line instanceof HTMLElement)) return 0;
  return line.getBoundingClientRect().top - snapshot.anchorTop;
}

function placeReviewAnchor(snapshot) {
  const delta = anchorDelta(snapshot);
  // A large delta means the line moved because the plan above it changed.
  // Chasing it pulls a shopper who just scrolled back to the top.
  if (Math.abs(delta) > 1 && Math.abs(delta) < 140) writeReviewScroll(Math.max(0, window.scrollY + delta));
}

let reviewUserOwned = false;
let lastSavingsShown = null;

function restoreReviewScroll(snapshot) {
  refreshAnchorWatch += 1;
  if (!snapshot || !tripEl) return;
  for (const name of snapshot.openStores) {
    const fold = tripEl.querySelector(`[data-store="${CSS.escape(name)}"] details.store-fold`);
    if (fold instanceof HTMLDetailsElement) fold.open = true;
  }
  if (reviewUserOwned) {
    const keep = window.scrollY;
    reviewUserOwned = false;
    writeReviewScroll(keep);
    clearTripFloor();
    return;
  }
  const intended = Math.max(0, snapshot.scrollY || 0);
  writeReviewScroll(intended);
  placeReviewAnchor(snapshot);
  clearTripFloor();
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const next = Math.min(Math.max(0, window.scrollY), maxScroll);
  if (Math.abs(window.scrollY - next) > 1) writeReviewScroll(next);
}

function paintTrip() {
  clearReviewRefresh();
  const finish = () => {
    paintPlanBar();
    settleEntryScroll();
  };
  let view = currentTrip();
  if (!view?.stores?.length && planIsShowable(lastOptimize)) {
    view = { stores: lastOptimize.stores || [], total: lastOptimize.total };
  }
  const state = reviewState();
  const ready = reviewHeadlineReady(lastOptimize);
  if (!ready) {
    if (!list.size) {
      tripEl.innerHTML = `${compareToolbarHtml()}${krogerBannerHtml()}${walmartBannerNow()}${emptyStateMarkup(emptyState("list"), escapeHtml)}`;
      finish();
      return;
    }
    if (!planning && !lastOptimize) {
      tripEl.innerHTML = `${compareToolbarHtml()}${krogerBannerHtml()}${walmartBannerNow()}<p class="muted">Review the split to price this list.</p>`;
      clearPlanTabBusy();
      finish();
      return;
    }
    paintReviewLoading(planning ? REVIEW_LOADING_STATUS : REVIEW_GAVE_UP_STATUS);
    if (!planning) clearPlanTabBusy();
    return;
  }
  clearPlanTabBusy();
  if (!view?.stores?.length) {
    paintReviewLoading();
    return;
  }
  const plans = state?.plans;
  const mode = state?.mode || "spread";
  const fewerStores = plans?.fewer ? presentPlan(plans.fewer.stores) : [];
  const customStores = mode === "custom" ? view.stores : [];
  const plannedBest = plans?.best?.stores;
  const bestStores = presentPlan(plannedBest?.length ? plannedBest : view.stores);
  const lines = bestStores.flatMap((store) => store.items || []);
  const comparison = singleStoreSavings(lines);
  const card = savingsCard(comparison);
  const figures = cartCardFigures(bestStores);
  if (card.lines?.length && Number(figures.total) > 0) {
    card.lines = card.lines.map((line) => (line.label === "This plan" ? { ...line, value: priceFigure(figures.total) } : line));
  }
  if (card.lines?.length) {
    card.lines = card.lines.map((line) => ({
      ...line,
      label: String(line.label || "").replace(/\bKroger\b/g, displayStoreName("Kroger")),
    }));
  }
  const checksOpen = !savingsClaimAllowed(lastOptimize);
  if (checksOpen) {
    const pending = Array.isArray(lastOptimize?.pendingStores) ? lastOptimize.pendingStores.filter(Boolean) : [];
    const checks = Array.isArray(lastOptimize?.pricingByStore) ? lastOptimize.pricingByStore : [];
    const stillRunning = pending.some((name) => {
      const row = checks.find((check) => String(check?.storeName || "").toLowerCase() === String(name).toLowerCase());
      if (!row) return true;
      const state = String(row.check || "");
      if (state === "timeout" || state === "error" || state === "rate_limit" || state === "budget") return false;
      return !storeCheckSettled(row);
    });
    const waiting = stillRunning || !checks.length;
    const overlap = overlapSavings(lines);
    if (!waiting && overlap.eligibleCount > 0 && Number(overlap.savings) > 0.009) {
      const partial = savingsCard(overlap);
      card.title = partial.title || "Savings on the items both stores priced";
      card.saved = `You saved ${priceFigure(overlap.savings)} using Grocery Gitter`;
      const leftOut = overlap.excluded?.length || 0;
      card.note = leftOut
        ? `${leftOut} ${leftOut === 1 ? "item is" : "items are"} not in this savings. A store didn't finish a price for ${leftOut === 1 ? "it" : "them"}.`
        : partial.note || "";
    } else {
      card.title = waiting ? "Checking store prices" : "Savings aren't available yet";
      card.lines = [];
      card.saved = waiting ? "" : "A store didn't finish, so this total is not savings.";
      card.note = "";
    }
  } else if (plans && !/^You saved /.test(card.saved || "")) card.saved = savingsVersusBaseline(plans);
  if (!checksOpen) {
    const change = savingsChangeNote(lastSavingsShown, comparison.savings);
    if (change) card.note = [card.note, change].filter((line) => line && line !== ESTIMATE_NOTE).join(" ");
    lastSavingsShown = comparison.savings;
  }
  const coupons = readCoupons(localStorage);
  const couponSummary = couponSavingsSummary(view.stores, coupons, todayKey());
  const hasCoupons = (couponSummary.byStore || []).some((row) => (row.rows || []).length);
  const showCouponEstimate = hasCoupons;
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  syncStepVisibility();
  if (tripStoreEmpty(lastOptimize)) {
    tripEl.innerHTML = `${compareToolbarHtml()}${emptyStateMarkup(emptyState("stores"), escapeHtml)}`;
    finish();
    return;
  }
  const lineItems = (card.lines || [])
    .map((line) => `<li><span>${escapeHtml(line.label)}</span><strong>${escapeHtml(line.value)}</strong></li>`)
    .join("");
  const showFewer = Boolean(plans?.fewer) && !planLimited("multiStoreSplit");
  const bestDetail = plans ? formatPlanDetail(plans.best) : "";
  const bestLine = `${bestDetail}. This already uses the fewest stores.`;
  const fewerGap = showFewer ? Math.max(1, plans.best.stops - plans.fewer.stops) : 0;
  const fewerDelta = showFewer ? Number(plans.fewer.total) - Number(plans.best.total) : 0;
  const fewerExtra = !showFewer
    ? ""
    : fewerDelta > 0.009
      ? `+${priceFigure(fewerDelta)} for ${fewerGap} fewer stop${fewerGap === 1 ? "" : "s"} · more than the best price`
      : fewerDeltaText(plans.fewer, plans.best);
  const splitStops = Math.max(1, (mode === "single" ? plans?.single?.stores : bestStores)?.length || bestStores.length || 1);
  const splitSave = Math.max(0, Number(comparison?.savings) || Number(plans?.saved) || 0);
  const singleWins = !(splitSave > 0.009) || (plans?.single && Math.abs(Number(plans.single.total) - Number(plans.best?.total)) < 0.02);
  const choiceHtml = checksOpen
    ? ""
    : `${compareSegmentHtml({ mode, splitStops: bestStores.length || splitStops, splitSave, singleWins })}
      <section class="plan-choice plan-choice-single" hidden aria-label="Best price"><p><strong>Best price</strong></p><p>${escapeHtml(bestLine)}</p></section>
      ${showFewer ? `<section class="plan-choice" hidden role="group" aria-label="Lowest price or fewer stores">
        <button type="button" data-plan-mode="spread" aria-pressed="${mode === "spread" ? "true" : "false"}">Best price<span>${escapeHtml(bestDetail)}</span></button>
        <button type="button" data-plan-mode="fewer" aria-pressed="${mode === "fewer" ? "true" : "false"}">Fewer stores<span>${escapeHtml(formatPlanDetail(plans.fewer))} · ${escapeHtml(fewerExtra)}</span></button>
      </section>` : ""}`;
  const failedOnly = (lastOptimize?.pricingByStore || [])
    .filter((row) => row?.storeName && row?.check && row.check !== "ok")
    .map((row) => String(row.storeName))
    .filter((name, index, all) => all.findIndex((item) => item.toLowerCase() === name.toLowerCase()) === index);
  const panel = (name, stores, hidden) => {
    const pending = !hidden && planning ? reviewPendingCardsHtml(pendingReviewNames(lastOptimize, stores)) : "";
    const retries = hidden
      ? ""
      : failedOnly
          .filter((storeName) => !(stores || []).some((store) => String(store.storeName || "").toLowerCase() === storeName.toLowerCase()))
          .map(
            (storeName) =>
              `<article class="calm-store review-store" data-store="${escapeHtml(storeName)}"><header class="review-store-head"><h3 class="store-fold-name">${escapeHtml(storeName)}</h3><button type="button" class="ghost" data-plan-retry="1">Retry</button><p class="muted">This store didn't finish.</p></header></article>`
          )
          .join("");
    return `<div data-plan-panel="${name}"${hidden ? " hidden" : ""}><div class="store-grid">${stores.map((store) => reviewStoreArticle(store, couponSummary, coupons)).join("")}${retries}${pending}</div></div>`;
  };
  const noteSets = coverageNotesFor(plans, lastOptimize?.pricingByStore);
  const visibleNotes = coverageVisible([...noteSets.unchecked, ...noteSets.missing], {
    settled: ready,
    kept: Boolean(lastOptimize?.keptPreviousPrices),
  });
  const coverage = visibleNotes
    .map((note) => {
      const raw = String(note.text || "");
      const sentence = raw.replace(/,?\s*retry\.?$/i, ".").replace(/\.\.$/, ".");
      return `<p class="coverage-note"><span>${escapeHtml(sentence)}</span></p>`;
    })
    .join("");
  const baselineLine = plans?.baseline ? savingsVersusBaseline(plans) : "";
  const savedAmount = Number(plans?.saved) || 0;
  const savingsLine =
    !checksOpen && baselineLine && savedAmount > 0.009 && card.saved !== baselineLine
      ? `<p class="plan-savings-line">${escapeHtml(baselineLine)}</p>`
      : "";
  const missingNames = unmatchedItemNames(lastOptimize);
  const missing = unfoundSectionHtml(missingNames, escapeHtml) || missingAccordionHtml(missingNames);
  const progress = "";
  const singleStores = plans?.single ? presentPlan(plans.single.stores) : [];
  const shown = mode === "custom" ? customStores : mode === "single" ? singleStores : mode === "fewer" ? fewerStores : bestStores;
  const drive = estimateDriveCost({
    zip: currentCatalogZip(),
    stops: shown,
    baselineStops: singleStores.length ? singleStores : plans?.baseline?.storeName ? [{ storeName: plans.baseline.storeName }] : [],
    stopCost: readStopCost(localStorage),
  });
  const nudge = checksOpen || mode === "single" || tripEdits.keepSplit ? null : savingsNudge(plans, drive);
  const pricedAt = Number(lastOptimize?.pricedAt) || readPlanCache(localStorage)?.savedAt || 0;
  const age = pricesUpdatedLabel(pricedAt, Date.now());
  const reviewHead = `${age ? `<p class="prices-age">${escapeHtml(age)}</p>` : ""}
    <div class="review-store-edit">
      <p>Stores</p>
      <button type="button" id="review-edit-stores">Edit</button>
    </div>`;
  const reviewActions = `<div class="review-head review-actions-below">
      <div class="review-head-actions">
        <button type="button" class="text-btn" id="plan-refresh" title="Checks these stores again and keeps the prices already on screen">Check these prices again</button>
        <button type="button" class="text-btn" data-complete-trip="1">Save this trip</button>
        <button type="button" class="text-btn" id="clear-trip-open">Clear trip</button>
      </div>
    </div>`;
  const reviewSnapshot = reviewScrollSnapshot();
  const loyaltyOpen = Boolean(tripEl.querySelector("[data-loyalty-estimate]")?.open);
  const minimumOpen = Boolean(tripEl.querySelector("[data-order-minimum]")?.open);
  const singleName = displayStoreName(plans?.single?.stores?.[0]?.storeName || plans?.baseline?.storeName || "");
  const singleFigures = singleStores.length ? cartCardFigures(singleStores) : null;
  const singleTotal = Number(plans?.single?.total) || Number(singleFigures?.total) || 0;
  const splitTotal = Number(figures.total) || Number(plans?.best?.total) || 0;
  tripEl.innerHTML = `
    ${progress}
    ${paintHandoffStatus()}
    ${compareToolbarHtml()}
    ${choiceHtml}
    ${compareHeroHtml({
      mode,
      splitWins: !singleWins,
      savings: splitSave,
      singleName,
      splitTotal,
      singleTotal,
      savedCopy: mode === "single" ? "" : /^You saved /.test(card.saved || "") ? card.saved : "",
    })}
    ${walmartBannerNow()}
    <div data-review-shell data-signature="${escapeHtml(plans?.signature || "")}" data-total="${escapeHtml(String(figures.total))}">
    <div class="review-refresh-slot" data-review-refresh-slot></div>
    ${panel("spread", bestStores, mode !== "spread")}
    ${showFewer ? panel("fewer", fewerStores, mode !== "fewer") : ""}
    ${mode === "single" ? panel("single", singleStores, false) : ""}
    ${mode === "custom" ? panel("custom", customStores, false) : ""}
    ${reviewHead}
    <p class="estimate-note">${escapeHtml(ESTIMATE_NOTE)}</p>
    ${loyaltyEstimateDisplayHtml(readLoyaltyEstimate(localStorage), shown.map((store) => store.storeName), escapeHtml)}
    ${orderMinimumNoteHtml(readOrderMinimum(localStorage), escapeHtml)}
    ${savingsLine}
    ${!checksOpen && drive.stops > 1 ? driveCostHtml(drive, escapeHtml) : ""}
    ${nudge ? savingsNudgeHtml(nudge, escapeHtml) : ""}
    ${coverage}
    ${reviewActions}
    ${loyaltyEstimateFieldsHtml(readLoyaltyEstimate(localStorage), shown.map((store) => store.storeName), escapeHtml)}
    ${orderMinimumFieldsHtml(readOrderMinimum(localStorage), shown.map((store) => store.storeName), escapeHtml)}
    ${emptyCheckedStoreHtml(shown)}
    ${missing}
    ${showCouponEstimate ? `<section class="coupon-estimate">${couponSummaryMarkup(couponSummary)}</section>` : ""}
    ${lastOptimize?.entitlement?.limited?.includes?.("multiStoreSplit") ? `<p class="muted">This plan uses one store. <button type="button" class="linkish" data-open-paywall="1">See Grocery Gitter Pro</button> to split the list.</p>` : ""}
    ${offline ? `<p class="offline-note">You're offline. This is the last plan saved on this phone.</p>` : ""}
    ${lastOptimize?.krogerStoreNote ? `<p class="kroger-store-note">${escapeHtml(lastOptimize.krogerStoreNote)}</p>` : ""}
    ${krogerUnpricedHtml(lastOptimize?.krogerUnpriced)}
    ${shopperCopy(lastOptimize?.pricingWarning) ? `<p class="muted">${escapeHtml(shopperCopy(lastOptimize.pricingWarning))}</p>` : ""}
    <div data-review-customize>${customizeBlock(shown)}</div>
    </div>
  `;
  $("clear-trip-open")?.addEventListener("click", openClearTrip);
  $("plan-refresh")?.addEventListener("click", () => {
    void planTrip({ stay: true, force: true, trigger: $("plan-refresh") });
  });
  $("review-edit-stores")?.addEventListener("click", () => openDrawer({ focus: "stores" }));
  tripEl.querySelector("[data-nudge-single]")?.addEventListener("click", () => selectReviewMode("single"));
  tripEl.querySelector("[data-nudge-keep]")?.addEventListener("click", () => {
    tripEdits = { ...tripEdits, keepSplit: true, planMode: "spread", planChosen: true };
    rememberTrip();
    paintTrip();
    if (flowStep === "shop") renderShop();
  });
  tripEl.querySelectorAll("[data-plan-mode]").forEach((button) => {
    button.onclick = (event) => {
      event.preventDefault();
      const next = button.getAttribute("data-plan-mode");
      selectReviewMode(next === "single" ? "single" : next === "fewer" ? "fewer" : "spread");
    };
  });
  bindHandoffStatusActions();
  const subs = $("customize-subs");
  if (subs) {
    subs.onchange = () => {
      allowSubsEl.checked = subs.checked;
      localStorage.setItem(SUBS_KEY, subs.checked ? "1" : "0");
      renderEstimate();
      void planTrip({ stay: true });
    };
  }
  const stopCost = $("extra-stop-cost");
  if (stopCost) {
    stopCost.onchange = () => {
      saveStopCost(localStorage, stopCost.value);
      paintTrip();
    };
  }
  bindLoyaltyAndMinimumFields(shown.map((store) => store.storeName));
  const loyaltyDetails = tripEl.querySelector("[data-loyalty-estimate]");
  const minimumDetails = tripEl.querySelector("[data-order-minimum]");
  if (loyaltyOpen && loyaltyDetails) loyaltyDetails.open = true;
  if (minimumOpen && minimumDetails) minimumDetails.open = true;
  void fillMissingSuggestions();
  restoreReviewScroll(reviewSnapshot);
  finish();
}

async function fillMissingSuggestions() {
  const names = (lastOptimize?.unavailable || []).map((name) => String(name || "").trim()).filter(Boolean);
  if (!names.length || !tripEl) return;
  const generation = (fillMissingSuggestions.generation = (fillMissingSuggestions.generation || 0) + 1);
  for (const name of names) {
    if (fillMissingSuggestions.generation !== generation) return;
    const host = [...tripEl.querySelectorAll("[data-missing-suggest]")].find((node) => node.getAttribute("data-missing-suggest") === name);
    if (!host) continue;
    try {
      const browse = pricedApi(`/api/catalog/browse?q=${encodeURIComponent(name)}&limit=12`);
      if (!browse) {
        host.innerHTML = `<p class="muted">Add a ZIP to see store prices.</p>`;
        continue;
      }
      const response = await fetchBrowse(browse, {}, 4000);
      const body = await response.json().catch(() => ({}));
      if (fillMissingSuggestions.generation !== generation || !host.isConnected) return;
      const ranked = rankSwapSuggestions(name, body.items || []);
      if (!ranked.length) {
        host.innerHTML = `<p class="muted">Not currently available at your stores.</p>`;
        continue;
      }
      host.innerHTML = ranked
        .map((pick) => {
          const product = pick.product;
          missingSwapProducts.set(product.id, product);
          const label = displayProductName(product.name, product.brand) || product.name;
          const price = Number(product.bestOffer?.price ?? product.price);
          const figure = Number.isFinite(price) ? priceFigure(price) : "";
          return `<button type="button" class="swap-suggestion" data-missing-swap="${escapeHtml(product.id)}" data-missing-for="${escapeHtml(name)}">${escapeHtml(label)}${figure ? ` · ${escapeHtml(figure)}` : ""}</button>`;
        })
        .join("");
    } catch {
      if (host.isConnected) host.innerHTML = `<p class="muted">Not currently available at your stores.</p>`;
    }
  }
}

function removeNamedItem(name) {
  const wanted = String(name || "").trim().toLowerCase();
  if (!wanted) return;
  const removed = [];
  for (const [id, entry] of [...list]) {
    const labels = [entry.product?.catalogName, entry.product?.name, entry.product?.familyName]
      .map((value) => String(value || "").trim().toLowerCase())
      .filter(Boolean);
    if (labels.some((label) => label === wanted || label.includes(wanted) || wanted.includes(label))) removed.push([id, entry]);
  }
  const unavailable = Array.isArray(lastOptimize?.unavailable) ? lastOptimize.unavailable.slice() : null;
  for (const [id] of removed) setQuantity(id, 0, { quiet: true });
  if (unavailable && lastOptimize) {
    lastOptimize.unavailable = unavailable.filter((row) => String(row).trim().toLowerCase() !== wanted);
    lastOptimize.toFindInStore = toFindRecords(lastOptimize.unavailable);
    if (flowStep === "plan") paintTrip();
    else if (flowStep === "shop") renderShop();
  }
  if (!removed.length && !unavailable) return;
  toastAction(`Removed ${name}.`, "Undo", () => {
    for (const [id, entry] of removed) {
      list.set(id, entry);
      if (entry?.product?.id) productsById.set(entry.product.id, entry.product);
    }
    if (unavailable && lastOptimize) {
      lastOptimize.unavailable = unavailable;
      lastOptimize.toFindInStore = toFindRecords(unavailable);
    }
    saveList();
    renderEstimate();
    if (flowStep === "plan") paintTrip();
    else if (flowStep === "shop") renderShop();
  });
}

function renderStore(store, checks, coupons, couponSummary, openCoupons) {
  const rows = (store.items ?? [])
    .map((item) => {
      const checked = rowOn(item, store.storeName, { line: checks, item: readItemChecks(localStorage) }) ? " checked" : "";
      const size = item.size ? ` · ${escapeHtml(item.size)}` : "";
      const priceLabel = itemPriceLabel(item, store);
      return `<li class="trip-item">
        <label class="check-line">
          <input type="checkbox" data-trip-check="${escapeHtml(item.lineId || "")}"${checkAttrs(item, store.storeName)}${checked} />
          <span>
            <span class="item-name">${item.quantity}× ${productTitleHtml(item)}</span>
            <span class="muted">${escapeHtml(item.brand || "")}${size}</span>
          </span>
        </label>
        ${swapLine(item)}
        <span class="item-price">
          <span class="${labelClass(priceLabel)}">${escapeHtml(priceLabel)}</span>
          ${saleBadgeMarkup(item)}
          <span>${money(item.price)} each</span>
          <strong>${money(item.itemTotal ?? item.price)}</strong>
        </span>
        ${changeControl(item)}
      </li>`;
    })
    .join("");
  const action = store.handoff?.action;
  const priceLabel = store.handoff?.priceLabel || store.pricing?.label || "Price";
  const nearby = store.nearbyStore?.name
    ? `<p class="store-nearby">Nearest store: ${escapeHtml(store.nearbyStore.name)}</p>`
    : "";
  const lock = planLimited("multiStoreSplit")
    ? ""
    : tripEdits.lockedStore === store.storeName
      ? `<button type="button" class="ghost" data-unlock-store>Unlock ${escapeHtml(store.storeName)}</button>`
      : `<button type="button" class="ghost" data-lock-store="${escapeHtml(store.storeName)}">Lock ${escapeHtml(store.storeName)} for this trip</button>`;
  return `<article class="store-card">
    <header>
      <div>
        <h3>${escapeHtml(store.storeName)}</h3>
        ${nearby}
        <span class="${labelClass(priceLabel)}">${escapeHtml(priceLabel)}</span>
        ${shopperCopy(store.pricing?.detail) ? `<p class="muted">${escapeHtml(shopperCopy(store.pricing.detail))}</p>` : ""}
      </div>
      <p class="store-total"><span>Store total <span class="before-tax">before tax</span></span><strong>${money(store.subtotal)}</strong></p>
    </header>
    <ul class="item-list">${rows}</ul>
    ${storeCouponMarkup(store, {
      page: store.handoff?.coupon?.url ? store.handoff.coupon : couponPageFor(store.storeName),
      rows: (couponSummary?.byStore || []).find((row) => row.storeName === store.storeName)?.rows || [],
      storeSummary: (couponSummary?.byStore || []).find((row) => row.storeName === store.storeName),
      clipped: isClipped(localStorage, tripId(), store.storeName),
      canEnter: !planLimited("ownCoupons"),
      open: openCoupons,
      coupons,
    })}
    <footer class="store-handoff">
      ${primaryAction(store)}
      ${lock}
      ${exportRow("store", store.storeName, action?.type)}
    </footer>
  </article>`;
}

function itemUrl(item) {
  if (planLimited("cartHandoffs")) return "";
  const itemId = numericWalmartId(item);
  if (itemId && /walmart/i.test(String(item?.storeName || ""))) {
    return walmartCartUrl([{ itemId, quantity: item.quantity }], "");
  }
  const raw = item?.url || (item?.offers || []).find((row) => row.storeName === item.storeName)?.url || "";
  return repairStoreUrl(raw, item);
}

function checklistItems(storeName) {
  const view = currentTrip();
  const stores = storeName ? (view?.stores || []).filter((store) => store.storeName === storeName) : view?.stores || [];
  return stores.flatMap((store) => (store.items || []).map((item) => ({ ...item, storeName: store.storeName })));
}

function storeFromTrip(storeName) {
  return (currentTrip()?.stores || []).find((store) => store.storeName === storeName) || null;
}

function downloadCsvFile(filename, csv) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function runReadyAction(kind, storeName) {
  const store = storeFromTrip(storeName);
  if (!store) return;
  const model = buildStoreReadyList(familyReadyStore(store));
  const title = `${store.storeName} list`;
  if (kind === "copy") {
    await copyText(model.text);
    toast("List copied.");
    return;
  }
  if (kind === "share") {
    const how = await shareStoreList({ title, text: model.text }, shareEnv());
    toast(how === "copy" ? "List copied." : "Choose who to send the list to.");
    return;
  }
  if (kind === "print") {
    printTrip(title, model.text);
    return;
  }
  if (kind === "csv") {
    downloadCsvFile(model.filename, model.csv);
    toast("List downloaded.");
  }
}

function shoppingModeLinks(store) {
  const page = store?.handoff?.coupon?.url ? store.handoff.coupon : couponPageFor(store?.storeName);
  const coupon = page?.url
    ? `<a class="shop-coupon-link" href="${escapeHtml(page.url)}" data-external-link="${escapeHtml(page.url)}">${escapeHtml(`Open ${page.label}`)}</a>`
    : "";
  const home = storeHomeUrl(store?.storeName);
  const open = home
    ? `<a class="shop-coupon-link" href="${escapeHtml(home)}" data-external-link="${escapeHtml(home)}">Open ${escapeHtml(store.storeName)}</a>`
    : "";
  if (!coupon && !open) return "";
  return `<p class="shop-coupon-hint">${coupon}${open}</p>`;
}

function closeShoppingMode() {
  const dialog = $("trip-dialog");
  dialog?.classList.remove("shopping-mode");
  if (dialog?.open) dialog.close();
  if (flowStep === "shop") renderShop();
  else if (flowStep === "plan") paintTrip();
}

function openShoppingMode(storeName) {
  const dialog = $("trip-dialog");
  const store = storeFromTrip(storeName);
  if (!dialog || !store) return;
  const model = buildStoreReadyList(familyReadyStore(store));
  const bag = checkBag();
  dialog.classList.add("shopping-mode");
  dialog.innerHTML = `<div class="sheet-body shopping-sheet">
    <div class="list-head">
      <h2 id="trip-dialog-title">${escapeHtml(store.storeName)} shopping</h2>
      <button type="button" class="text-btn" data-shopping-done>Done</button>
    </div>
    ${shoppingModeLinks(store)}
    <p class="ready-hint"><strong>${escapeHtml(model.hintTitle)}.</strong> ${escapeHtml(model.hint)}</p>
    ${readyRowsHtml(model, bag.line, bag.item) || "<p class='muted'>Nothing on this list.</p>"}
    ${model.subtotalLabel ? `<p class="ready-subtotal"><span>Subtotal <span class="before-tax">before tax</span></span><strong>${escapeHtml(model.subtotalLabel)}</strong></p>` : ""}
    ${handoffMinimumHtml(store, readOrderMinimum(localStorage), escapeHtml)}
    ${readyActionsHtml(store.storeName)}
  </div>`;
  if (!dialog.open) dialog.showModal();
}

function openChecklist(storeName) {
  const dialog = $("trip-dialog");
  if (!dialog) return;
  dialog.classList.remove("shopping-mode");
  const instore = !storeName;
  const items = checklistItems(storeName);
  const groups = groupForAisle(items);
  const checks = readChecks(localStorage, tripId());
  const title = instore ? "In the store" : `${storeName} list`;
  const groupsHtml = groups
    .map((group) => {
      const aisle = group.aisle ? ` · ${escapeHtml(group.aisle)}` : "";
      const rows = group.items
        .map((item) => {
          const checked = rowOn(item, item.storeName || storeName, { line: checks, item: readItemChecks(localStorage) }) ? " checked" : "";
          const swap = item.swapNote ? `<span class="swap-note">${escapeHtml(item.swapNote)}</span>` : "";
          const where = instore ? `<span class="muted">${escapeHtml(item.storeName)}</span>` : "";
          const url = itemUrl(item);
          const link = url
            ? `<a class="text-btn" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open in ${escapeHtml(item.storeName)}</a>`
            : "";
          return `<li class="check-row-line">
            <label class="check-line">
              <input type="checkbox" data-trip-check="${escapeHtml(item.lineId || "")}"${checkAttrs(item, item.storeName || storeName)}${checked} />
              <span>${item.quantity}× ${productTitleHtml(item)}${swap}</span>
            </label>
            ${where}
            <strong>${money(item.itemTotal ?? item.price)}</strong>
            ${link}
          </li>`;
        })
        .join("");
      return `<section><h3>${escapeHtml(group.department || "Other")}${aisle}</h3><ul class="check-list">${rows}</ul></section>`;
    })
    .join("");
  dialog.innerHTML = `<div class="sheet-body">
    <div class="list-head">
      <h2 id="trip-dialog-title">${escapeHtml(title)}</h2>
      <button type="button" class="text-btn" data-close-checklist>Close</button>
    </div>
    <p class="muted">${instore ? "Sorted by department and aisle. Checked items stay on this device, including offline." : "Check items off as you go. Open a link when this store has one."}</p>
    ${groupsHtml || "<p class='muted'>Nothing in this list.</p>"}
  </div>`;
  if (!dialog.open) dialog.showModal();
}

function couponExportText(stores) {
  const summary = couponSavingsSummary(stores, readCoupons(localStorage), todayKey());
  const lines = [];
  for (const store of summary.byStore) {
    for (const row of store.rows) lines.push(`${store.storeName}: ${couponLineLabel(row)}`);
  }
  return lines.length ? `\n\nYour coupons (estimated)\n${lines.join("\n")}` : "";
}

function storesForExport(storeName) {
  const view = currentTrip();
  if (!view) return [];
  if (!storeName) return view.stores;
  return view.stores.filter((store) => store.storeName === storeName);
}

function printTrip(title, text) {
  const root = $("print-root");
  if (!root) return;
  root.hidden = false;
  root.innerHTML = `<h1>${escapeHtml(title)}</h1><pre>${escapeHtml(text)}</pre>`;
  window.print();
}

async function shareTripLink(stores, title) {
  const checks = readChecks(localStorage, tripId());
  const items = [];
  stores.forEach((store) => {
    for (const item of store.items || []) {
      items.push({
        itemId: shareItemId(item, items.length),
        name: item.name,
        ...(item.brand ? { brand: item.brand } : {}),
        ...(item.size ? { sizeLabel: item.size } : {}),
        quantity: item.quantity || 1,
        checked: Boolean(item.lineId && checks[item.lineId]),
        writtenAt: Date.now(),
        deleted: false,
      });
    }
  });
  const response = await apiFetch("/api/lists", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title, items }),
  });
  const body = await response.json().catch(() => ({}));
  if (response.status === 402) {
    openPaywall();
    return;
  }
  if (!response.ok || !body.shareToken) throw new Error(body.error || "Could not make a share link.");
  const url = sharePageUrl(body.shareToken, { apiOrigin: apiOrigin(), locationHref: window.location.href });
  const how = await deliverShare({ title, text: title, url, dialogTitle: "Share list" }, shareEnv());
  toast(how === "copy" ? "Link copied." : "Choose who to send the link to.");
}

async function exportTrip(kind, storeName) {
  const stores = storesForExport(storeName);
  if (!stores.length) return;
  const title = storeName ? `${storeName} list` : "Grocery Gitter trip";
  const text = `${formatTripText(stores, { headed: !storeName })}${couponExportText(stores)}`;
  if (kind === "copy") {
    await copyText(text);
    toast("List copied.");
    return;
  }
  if (kind === "share") {
    const how = await deliverShare({ title, text, dialogTitle: "Share list" }, shareEnv());
    toast(how === "copy" ? "List copied." : "Choose who to send the list to.");
    return;
  }
  if (kind === "print") {
    printTrip(title, text);
    return;
  }
  if (kind === "link") {
    await shareTripLink(stores, title);
  }
}

function loadCachedTrip() {
  if (!list.size) return false;
  const saved = cachedTrip(localStorage);
  if (!saved) return false;
  lastOptimize = saved.payload;
  plannedSignature = "";
  tripEdits = {
    lockedStore: saved.edits?.lockedStore || null,
    moves: { ...(saved.edits?.moves || {}) },
    fewerStops: Boolean(saved.edits?.fewerStops),
  };
  return true;
}

function restoreOfflineTrip() {
  if (!loadCachedTrip()) return false;
  showStep("shop", "boot");
  return true;
}

function shortItemTitle(item) {
  const brand = String(item?.brand || "").trim();
  const name = String(item?.name || item?.query || "Item").replace(/\s+/g, " ").trim();
  const base = brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name;
  const cut = base.split(",")[0].trim();
  return cut.length > 42 ? `${cut.slice(0, 40).trim()}…` : cut;
}

function paintPlanProgress(note) {
  const host = $("plan-checks");
  const line = $("plan-status-line");
  if (line && note) line.textContent = note;
  if (host) host.outerHTML = planChecklistHtml(planChecklist(selectedStoreNames(), planProgress));
}

function paintLocalPreview(note) {
  const catalog = catalogTripEstimate([...list.values()]);
  const rows = [...list.values()]
    .map((entry) => {
      const name = displayProductName(entry.product.familyName || entry.product.name, entry.product.brand) || "Item";
      const qty = entry.quantity > 1 ? `${name} x${entry.quantity}` : name;
      const price = catalogTripEstimate([entry]).total;
      return `<li class="calm-item"><p class="item-name">${escapeHtml(qty)}</p><p class="item-price"><strong>${price > 0 ? escapeHtml(money(price)) : ""}</strong></p></li>`;
    })
    .join("");
  const figure = catalog.total > 0 ? money(catalog.total) : "";
  tripEl.innerHTML = `
    ${compareToolbarHtml()}
    ${krogerBannerHtml()}
    ${walmartBannerNow()}
    <section class="savings-card" id="plan-preview">
      <p class="savings-kicker">Catalog estimate</p>
      <h2>${figure ? escapeHtml(figure) : "Pricing your list"}</h2>
      <p class="muted">Store prices replace this estimate as they come in.</p>
    </section>
    ${planChecklistHtml(planChecklist(selectedStoreNames(), planProgress))}
    <section class="calm-store">
      <header><h3>Your list</h3><p class="muted">${escapeHtml(figure ? "Estimated" : "Checking")}</p></header>
      <ul class="item-list">${rows}</ul>
      <p class="muted" id="plan-status-line">${escapeHtml(note || "Checking store prices…")}</p>
      <button type="button" class="ghost" id="plan-retry" hidden>Retry</button>
    </section>
  `;
}

function ensurePlanRetry(message) {
  planErrorEl.hidden = false;
  planErrorEl.textContent = message;
  const line = $("plan-status-line");
  if (line) line.textContent = message;
  let retry = $("plan-retry");
  if (!retry && tripEl) {
    retry = document.createElement("button");
    retry.id = "plan-retry";
    retry.type = "button";
    retry.className = "ghost";
    retry.textContent = "Retry";
    tripEl.append(retry);
  }
  if (retry) retry.hidden = false;
}

function paintPlanNow() {
  if (!lastOptimize) loadCachedTrip();
  if (lastOptimize) paintTrip();
  else if (list.size) paintLocalPreview("Checking store prices…");
  else if (tripEl) tripEl.innerHTML = `${compareToolbarHtml()}${krogerBannerHtml()}${walmartBannerNow()}${emptyStateMarkup(emptyState("list"), escapeHtml)}`;
}

async function readPlanBody(response, onStatus, onPartial) {
  const type = response.headers.get("content-type") || "";
  if (!type.includes("ndjson") || !response.body?.getReader) {
    return response.json().catch(() => ({}));
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalBody = null;
  const take = (line) => {
    if (!line.trim()) return;
    let event = null;
    try {
      event = JSON.parse(line);
    } catch {
      return;
    }
    if (event.type === "status" || event.type === "progress") onStatus?.(event);
    if (event.type === "partial" && event.result) onPartial?.(event.result);
    if (event.type === "done" && event.result) finalBody = event.result;
    if (event.type === "error") finalBody = { error: event.error };
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) take(line);
  }
  take(buffer);
  return finalBody || {};
}

function preferredEntryFor(item) {
  return [...list.values()].find((row) => {
    if (!row?.preferredStore) return false;
    return row.product?.id === item?.catalogId || guideNamesMatch(item?.name, row.product?.name || row.product?.familyName);
  });
}

function pinPreferredStores(payload) {
  if (!payload) return;
  const stores = Array.isArray(payload.stores) ? payload.stores : [];
  payload.stores = stores;
  const moves = { ...(tripEdits.moves || {}) };
  let changed = false;
  for (const entry of list.values()) {
    const storeName = entry?.preferredStore;
    const title = entry?.product?.name || entry?.product?.familyName || entry?.product?.catalogName || "";
    if (!storeName || !title) continue;
    const matches = (item) => item?.catalogId === entry.product?.id || guideNamesMatch(item?.name, title);
    for (const store of stores) {
      if (sameStoreName(store.storeName, storeName)) continue;
      const before = store.items || [];
      store.items = before.filter((item) => !matches(item));
      if (store.items.length !== before.length) changed = true;
    }
    let home = stores.find((store) => sameStoreName(store.storeName, storeName));
    const already = home?.items?.some(matches);
    if (!already) {
      if (!home) {
        home = { storeName, items: [], subtotal: 0 };
        stores.push(home);
      }
      const offer = (entry.product?.offers || []).find((row) => sameStoreName(row.storeName, storeName));
      const price = Number(offer?.price);
      const qty = Math.max(1, Math.floor(Number(entry.quantity) || 1));
      const priced = Number.isFinite(price) && price > 0;
      home.items = [
        ...(home.items || []),
        {
          lineId: `pref-${entry.product?.id || title}`,
          name: title,
          title,
          catalogId: entry.product?.id,
          quantity: qty,
          brand: entry.product?.brand || "",
          storeName,
          ...(priced ? { price, itemTotal: Math.round(price * qty * 100) / 100 } : {}),
        },
      ];
      changed = true;
    }
    if (Array.isArray(payload.unavailable)) {
      payload.unavailable = payload.unavailable.filter((row) => !guideNamesMatch(title, row));
      payload.toFindInStore = toFindRecords(payload.unavailable);
    }
  }
  for (const store of stores) {
    for (const item of store.items || []) {
      if (!item?.lineId) continue;
      const entry = preferredEntryFor(item);
      if (!entry?.preferredStore || sameStoreName(entry.preferredStore, store.storeName)) continue;
      moves[item.lineId] = entry.preferredStore;
      changed = true;
    }
  }
  if (changed) tripEdits = { ...tripEdits, moves, planMode: tripEdits.planMode || "custom" };
}

function commitDisplayedPlan(payload, { zip, prefetch = false } = {}) {
  if (!payload) return false;
  pinPreferredStores(payload);
  renderTrip(payload, { keepEdits: true, force: true, prefetch });
  if (!planReady(lastOptimize)) return false;
  if (prefetch) return true;
  quietRetryAttempt = 0;
  writePlanCache(localStorage, {
    signature: listSignature(),
    zip,
    payload: lastOptimize,
    savedAt: lastOptimize.pricedAt || Date.now(),
  });
  if (flowStep === "shop") renderShop();
  return true;
}

function listPlanFallback() {
  return listDisplayPlan([...list.values()], selectedStoreNames());
}

async function planTrip({ stay = false, trigger = null, force = false, quiet = false } = {}) {
  if (!quiet) quietRetryAttempt = 0;
  if (stay && document.activeElement instanceof HTMLElement && document.activeElement.id === "plan-refresh") {
    document.activeElement.blur();
  }
  const anchorScroll = stay && force ? window.scrollY : null;
  planErrorEl.hidden = true;
  const zip = normalizeZip(zipEl.value);
  zipEl.value = zip;
  if (!stay) {
    tabGuard = noteTabInteraction(tabGuard);
    flowStep = "plan";
    publishStep(flowStep);
    try {
      localStorage.setItem(STEP_KEY, flowStep);
    } catch {
      /* private browsing */
    }
    syncStepVisibility();
  }
  if (!ZIP_PATTERN.test(zip)) {
    planning = false;
    tripEl.innerHTML = emptyStateMarkup(
      {
        title: "Add a ZIP",
        body: "A ZIP lets us use nearby stores. You can also find them from this phone.",
        action: "Find nearby stores",
        actionId: "find-stores",
      },
      escapeHtml
    );
    planErrorEl.hidden = false;
    planErrorEl.textContent = "Enter a 5-digit ZIP so the trip can use your nearest stores.";
    const sheetCoversZip = window.matchMedia("(max-width: 1099px)").matches && listPanel.classList.contains("open");
    if (sheetCoversZip) openList(false);
    openDrawer({ focus: "zip" });
    toast(planErrorEl.textContent, 4200);
    paintPlanBar();
    betaEvent("zip_rejected");
    return "fail";
  }
  const blocked = outOfAreaMessage(zip);
  if (blocked) {
    planning = false;
    showOutOfArea(blocked);
    showZipStatus(blocked, "error");
    setBusy(trigger, false);
    setBusy(document.querySelector('[data-flow="plan"]'), false);
    toast(blocked, 5200);
    betaEvent("zip_rejected");
    return "fail";
  }
  if (!list.size) {
    paintPlanNow();
    paintPlanBar();
    return "ok";
  }
  localStorage.setItem(ZIP_KEY, zip);
  const items = [...list.values()].map((entry) => {
    const custom = String(entry.product?.id || "").startsWith("custom:");
    return {
      name: entry.product.catalogName || entry.product.name,
      brand: entry.product.brand,
      quantity: entry.quantity,
      ...(custom ? {} : { catalogId: entry.product.id, upc: entry.product.upc }),
      ...(entry.preferenceMode ? { preferenceMode: entry.preferenceMode } : {}),
      ...(entry.preferenceFamily ? { family: entry.preferenceFamily } : {}),
      ...(entry.preferenceBrands?.length ? { brands: entry.preferenceBrands } : {}),
    };
  });
  const signature = listSignature();
  const cachedPlan = readPlanCache(localStorage);
  const settled = settledReviewPayload(signature, zip, force);
  if (settled) {
    setBusy(trigger, false);
    setBusy(document.querySelector('[data-flow="plan"]'), false);
    plannedSignature = signature;
    reviewSignature = signature;
    renderTrip(
      { ...settled.payload, pricedAt: settled.payload.pricedAt || settled.savedAt || Date.now() },
      { keepEdits: true, fromCache: true, force }
    );
    paintPlanBar();
    return "ok";
  }
  if (planAbort) planAbort.abort();
  const controller = new AbortController();
  planAbort = controller;
  planning = true;
  planStartedAt = Date.now();
  planProgress = {};
  for (const name of selectedStoreNames()) planProgress[name] = { done: false, checked: 0, total: list.size };
  window.clearInterval(planTicker);
  planTicker = window.setInterval(() => {
    if (planning) paintPlanningStatus();
  }, 1000);
  let streamedPlan = null;
  const earlyFallback = window.setTimeout(() => {
    if (!planning || planAbort !== controller) return;
    paintPlanningStatus();
    if (streamedPlan && tripEl?.querySelector("[data-review-shell]")) {
      holdVisibleReview("Checking store prices");
    } else if (flowStep === "plan" && !planReady(lastOptimize)) {
      paintReviewLoading("Still checking. Prices that are ready will show here. Retry if a store stalls.");
    }
  }, 8000);
  planBtn.disabled = false;
  setBusy(trigger, true);
  setBusy(document.querySelector('[data-flow="plan"]'), true);
  if (flowStep === "plan" && holdVisibleReview("Checking store prices")) {
    /* the priced list stays. Refresh must not swap in the short loading shell. */
  }
  else if (flowStep === "plan") paintReviewLoading();
  else {
    clearReviewRefresh();
    if (flowStep === "shop" && !planReady(lastOptimize)) renderShop();
  }
  paintPlanBar();
  const refreshScroll = anchorScroll == null
    ? null
    : reviewUserScroll != null && anchorScroll < 24 && reviewUserScroll > anchorScroll + 80
      ? reviewUserScroll
      : anchorScroll;
  if (refreshScroll != null) reviewUserScroll = refreshScroll;
  const scrollGuardId = refreshScroll == null ? 0 : beginRefreshScrollGuard(refreshScroll);
  const instacartTask = fetchWithTimeout(fetch, apiUrl("/api/instacart/status"), { signal: controller.signal }, 4000)
    .then((response) => response.json().catch(() => ({ enabled: false })))
    .then((status) => {
      instacartEnabled = Boolean(status?.enabled);
    })
    .catch(() => {
      instacartEnabled = false;
    });
  let result = "ok";
  let timeoutNote = "";
  try {
    const response = await fetchWithTimeout(
      fetch,
      apiUrl("/api/optimize-list"),
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson, application/json" },
        body: JSON.stringify({ items, zipCode: zip, stores: selectedStoreNames(), allowSubstitutes: allowSubsEl.checked }),
        signal: controller.signal,
      },
      PLAN_TIMEOUT_MS
    );
    const body = await readPlanBody(response, (status) => {
      const name = status.storeName || "";
      if (name) {
        planProgress[name] = {
          done: status.type === "status" || (status.total > 0 && status.checked >= status.total),
          checked: Number(status.checked) || planProgress[name]?.checked || 0,
          total: Number(status.total) || planProgress[name]?.total || list.size,
        };
      }
      paintPlanningStatus();
    }, (result) => {
      if (planIsShowable(result) || planHasDisplay(result)) streamedPlan = result;
      const shown = chooseDisplayedPlan(null, result, Date.now());
      if (shown && planIsShowable(shown)) {
        if (Array.isArray(result?.pendingStores) && result.pendingStores.length) shown.pendingStores = result.pendingStores;
        streamedPlan = shown;
        if (tripEl?.querySelector("[data-review-shell]")) holdVisibleReview("Checking store prices");
        return;
      }
      if (flowStep === "plan" && !planReady(lastOptimize)) paintReviewLoading();
    });
    if (!response.ok && !body.partial) {
      const failure = new Error(body.error || `Trip plan failed (${response.status})`);
      if (body.code) failure.code = body.code;
      failure.status = response.status;
      throw failure;
    }
    const previousPlan =
      cachedPlan && cachedPlan.signature === signature && planReady(cachedPlan.payload)
        ? cachedPlan.payload
        : reviewSignature === signature && planReady(lastOptimize)
          ? lastOptimize
          : null;
    const adopted = adoptReviewResult(previousPlan, body, Date.now());
    const chosen = chooseDisplayedPlan(adopted, streamedPlan, Date.now());
    if (chosen && commitDisplayedPlan(chosen, { zip, prefetch: quiet && stay })) {
      betaEvent("plan_built");
      rememberListAsUsuals();
      if (!(quiet && stay)) openList(false);
      void instacartTask.then(() => {
        if (planAbort && planAbort !== controller) return;
        if (flowStep === "shop") renderShop();
        else if (flowStep === "plan" && !tripEl?.querySelector("[data-review-shell]")) paintTrip();
      });
      return result;
    }
    const held = Boolean(previousPlan && planReady(previousPlan));
    const retry = quietRetryPlan({
      attempt: quietRetryAttempt,
      hasSettled: held,
      incomingComplete: planIsComplete(body) || planIsShowable(body),
    });
    if (retry.retry) {
      quietRetryAttempt += 1;
      window.setTimeout(() => {
        if (planReady(lastOptimize)) return;
        void planTrip({ stay: true, quiet: true });
      }, retry.delayMs || 1600);
      if (flowStep === "plan") paintReviewLoading();
      return result;
    }
    if (commitDisplayedPlan(listPlanFallback(), { zip, prefetch: quiet && stay })) {
      rememberListAsUsuals();
      if (!(quiet && stay)) openList(false);
      return result;
    }
    if (flowStep === "plan") paintReviewLoading(REVIEW_GAVE_UP_STATUS);
    betaEvent("plan_failed");
    return result;
  } catch (error) {
    if (planAbort !== controller) return "replaced";
    result = "fail";
    const failureCode = error && typeof error === "object" && "code" in error ? String(error.code) : "";
    const failureStatus = error && typeof error === "object" && "status" in error ? Number(error.status) : 0;
    const failureText = error instanceof Error ? error.message : "";
    if (failureCode === NOT_IN_SERVICE_AREA_CODE || failureStatus === 422 || /available in your area/i.test(failureText)) {
      showOutOfArea(OUT_OF_AREA_MESSAGE);
      showZipStatus(OUT_OF_AREA_MESSAGE, "error");
      toast(OUT_OF_AREA_MESSAGE, 5200);
      betaEvent("zip_rejected");
      return "fail";
    }
    if (navigator.onLine === false && !lastOptimize && loadCachedTrip()) {
      showStep("shop", "restore");
      toast("You're offline. Showing the last plan on this phone.");
      betaEvent("plan_failed");
      return "fail";
    }
    const timedOut = planTimedOut(error);
    const recovered = chooseDisplayedPlan(planReady(lastOptimize) ? lastOptimize : null, streamedPlan);
    if (recovered && planIsShowable(recovered) && tripEl?.querySelector("[data-review-shell]")) {
      if (timedOut) timeoutNote = REVIEW_REFRESH_TIMEOUT_STATUS;
      rememberListAsUsuals();
      return "ok";
    }
    if (recovered && planIsShowable(recovered) && commitDisplayedPlan(recovered, { zip, prefetch: quiet && stay })) {
      if (timedOut) timeoutNote = REVIEW_REFRESH_TIMEOUT_STATUS;
      rememberListAsUsuals();
      return "ok";
    }
    if (timedOut) {
      planning = false;
      paintReviewLoading(REVIEW_GAVE_UP_STATUS);
      betaEvent("plan_failed");
      return "fail";
    }
    if (commitDisplayedPlan(listPlanFallback(), { zip, prefetch: quiet && stay })) {
      rememberListAsUsuals();
      return "ok";
    }
    const kind = timedOut ? null : networkKind(error, navigator.onLine);
    const message = timedOut
      ? PLAN_PARTIAL_NOTE
      : kind
        ? `${emptyState(kind).title}. ${emptyState(kind).body}`
        : error instanceof Error
          ? calmPlanError(error.message)
          : "Could not plan the trip.";
    const heldError = planIsComplete(lastOptimize);
    const retry = quietRetryPlan({
      attempt: quietRetryAttempt,
      hasSettled: heldError,
      incomingComplete: false,
    });
    if (retry.retry && !heldError) {
      quietRetryAttempt += 1;
      window.setTimeout(() => {
        if (planReady(lastOptimize)) return;
        void planTrip({ stay: true, quiet: true });
      }, retry.delayMs || 1600);
      if (flowStep === "plan" && !planReady(lastOptimize)) paintReviewLoading();
    } else if (!heldError && flowStep === "plan" && !planReady(lastOptimize)) {
      paintReviewLoading(timedOut ? REVIEW_GAVE_UP_STATUS : REVIEW_FAILED_STATUS);
      betaEvent("plan_failed");
    } else if (!heldError && !lastOptimize && !list.size) {
      const state = emptyState(kind || "network");
      tripEl.innerHTML = emptyStateMarkup(state, escapeHtml, "alert");
      ensurePlanRetry(message);
      toast(message);
      betaEvent("plan_failed");
    } else if (!heldError) {
      ensurePlanRetry(message);
      toast(timedOut ? PLAN_PARTIAL_NOTE : message);
      betaEvent("plan_failed");
    }
  } finally {
    window.clearTimeout(earlyFallback);
    releaseRefreshScrollGuard(scrollGuardId);
      if (planAbort === controller) {
      clearReviewRefresh();
      planning = false;
      window.clearInterval(planTicker);
      planTicker = 0;
      if (flowStep === "plan" && tripEl?.querySelector(".matching-progress")) paintTrip();
      const statusBlock = document.getElementById("plan-status-block");
      if (statusBlock) statusBlock.remove();
      if (timeoutNote && flowStep === "plan" && tripEl?.querySelector("[data-review-shell]")) {
        holdVisibleReview(timeoutNote);
        if (refreshHeldScroll != null) writeReviewScroll(refreshHeldScroll);
      } else if (timeoutNote && flowStep === "plan" && !planReady(lastOptimize)) {
        paintReviewLoading(REVIEW_GAVE_UP_STATUS);
      } else if (flowStep === "shop") {
        clearReviewRefresh();
      }
      planAbort = null;
      planBtn.disabled = list.size === 0;
      paintListCta();
      setBusy(trigger, false);
      setBusy(document.querySelector('[data-flow="plan"]'), false);
      paintPlanBar();
      if (stay && flowStep === "shop") renderShop();
    }
  }
  return result;
}

async function openInstacart(button) {
  const scope = button.dataset.instacartScope;
  const storeName = button.dataset.instacartStore || "";
  const stores = currentTrip()?.stores ?? [];
  const selected = scope === "store" ? stores.filter((store) => store.storeName === storeName) : stores;
  const items = [];
  for (const store of selected) {
    for (const item of store.items ?? []) {
      items.push({
        name: item.name,
        quantity: item.quantity ?? 1,
        ...(item.unit ? { unit: item.unit } : {}),
        ...(item.size ? { size: item.size } : {}),
        ...(item.brand ? { brand: item.brand } : {}),
        ...(item.upc ? { upc: item.upc } : {}),
      });
    }
  }
  button.disabled = true;
  setBusy(button, true);
  try {
    const response = await apiFetch("/api/instacart/shopping-list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        ...(scope === "store" && storeName ? { storeName } : {}),
        postalCode: normalizeZip(zipEl.value).slice(0, 5),
      }),
    });
    const body = await response.json().catch(() => ({}));
    if (response.status === 402) openPaywall();
    if (!response.ok || !body.productsLinkUrl) throw new Error(body.error || "Instacart did not return a link.");
    await openExternal(body.productsLinkUrl);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not open Instacart.";
    planErrorEl.hidden = false;
    planErrorEl.textContent = message;
    toast(message);
  } finally {
    button.disabled = false;
    setBusy(button, false);
  }
}

async function startKroger(storeName, button) {
  const store = currentTrip()?.stores?.find((entry) => entry.storeName === storeName);
  if (!store) return;
  if (!krogerConnectedNow() && button?.dataset?.connectReady !== "1") {
    const sheet = $("connect-sheet");
    const title = $("connect-sheet-title");
    const body = $("connect-sheet-body");
    const go = $("kroger-connect-sheet-btn");
    if (title) title.textContent = `Connect ${displayStoreName(storeName)}`;
    if (body) body.textContent = `Sign in once so Grocery Gitter can add these items to your ${displayStoreName(storeName)} cart.`;
    if (go) go.textContent = `Connect ${displayStoreName(storeName)}`;
    if (sheet instanceof HTMLDialogElement && !sheet.open) sheet.showModal();
    if (go) {
      go.onclick = () => {
        sheet?.close();
        if (button instanceof HTMLElement) button.dataset.connectReady = "1";
        void startKroger(storeName, button);
      };
    }
    return;
  }
  if (button instanceof HTMLElement) delete button.dataset.connectReady;
    paintKrogerSend(button, "sending");
    if (krogerConnectedNow()) button.setAttribute("aria-label", "Sending with your saved Kroger sign-in…");
    try {
    const response = await apiFetch("/api/kroger/cart/start", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        items: store.handoff?.items ?? store.items,
        locationId: store.items?.[0]?.locationId,
        zip: currentCatalogZip(),
        banner: localBanner?.oauth || localBanner?.id,
      }),
    });
    const raw = await response.text();
    let body = {};
    try {
      body = raw ? JSON.parse(raw) : {};
    } catch {
      body = {};
    }
    if (response.status === 402) openPaywall();
    if (!response.ok || body.message) {
      throw new Error(friendlyCartError(body.error || body.message || "Kroger cart did not start."));
    }
    const hop = body.navigateUrl || body.authorizeUrl;
    if (hop) {
      const url = hop.startsWith("/") ? new URL(hop, window.location.origin).href : hop;
      rememberKrogerHandoff(Number(body.itemCount) || (store.items || []).length);
      showKrogerLeaveNote(button);
      if (isNative()) {
        await armKrogerBrowserWatch();
        await openExternal(body.authorizeUrl || hop);
        return;
      }
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await openKrogerLogin(url);
      return;
    }
    if (body.status === "added" || body.krogerCartUrl) {
      rememberKrogerConnected();
      betaEvent("kroger_cart_sent");
      openCartReady("Kroger", { summary: body.summary || "", items: krogerSentNames() });
      return;
    }
    toast("Kroger cart updated.");
  } catch (error) {
    openCartReady("Kroger", {
      error: error instanceof Error ? error.message : "Kroger cart did not start.",
      retry: () => void startKroger(storeName, button),
    });
  } finally {
    if (button?.isConnected) paintKrogerSend(button, "idle");
  }
}

function applyTheme(theme) {
  const choice = parseThemeChoice(theme);
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = themeIsDark(choice, systemDark);
  document.documentElement.dataset.theme = choice;
  document.documentElement.dataset.resolved = dark ? "dark" : "light";
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  localStorage.setItem(THEME_KEY, choice);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor(choice, systemDark));
  const themeLabel = $("theme-label");
  if (themeLabel) themeLabel.textContent = "Appearance";
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    const on = button.getAttribute("data-theme-choice") === choice;
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  void syncSystemBars(dark);
}

function queueWrite(entry, deleted = false) {
  if (applyingRemote || !shareState?.shareToken || !shareState.canEdit || shareState.revoked) return;
  const write = toWrite(entry, deleted);
  pendingWrites.set(write.itemId, write);
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushChain = pushChain.then(() => flushWrites()).catch(() => {});
  }, 250);
}

function toWrite(entry, deleted = false) {
  const heading = listItemTitle(entry.product);
  return {
    itemId: entry.itemId || entry.product.id,
    catalogId: entry.product.id,
    name: heading.title,
    brand: entry.product.brand || undefined,
    sizeLabel: heading.detail || entry.product.sizeLabel || undefined,
    quantity: Math.max(1, Number(entry.quantity) || 1),
    checked: Boolean(entry.checked),
    writtenAt: entry.writtenAt || Date.now(),
    deleted: Boolean(deleted),
    preferredStore: entry.preferredStore || "",
  };
}

function stubFromItem(item) {
  const retailer = item.catalogName || item.name || "Item";
  return {
    id: item.catalogId || item.itemId || item.id,
    name: retailer,
    catalogName: retailer,
    familyName: item.familyName || item.name || "Item",
    brand: item.brand || "",
    sizeLabel: item.sizeLabel || item.variantLabel || "",
    variantLabel: item.variantLabel || item.sizeLabel || "",
    familyKey: item.familyKey || "",
    imageUrls: [],
    offers: Array.isArray(item.offers) ? item.offers : [],
    gaps: [],
  };
}

function localSnapshot() {
  const byId = new Map();
  for (const entry of list.values()) {
    const item = toWrite(entry, false);
    byId.set(item.itemId, item);
  }
  for (const write of pendingWrites.values()) {
    const current = byId.get(write.itemId);
    if (!current || Number(write.writtenAt) >= Number(current.writtenAt)) byId.set(write.itemId, write);
  }
  return [...byId.values()];
}

function applyServerList(body) {
  if (!body?.shareToken || !Array.isArray(body.items)) return;
  const previousProducts = new Map(
    [...list.values()].map((entry) => [entry.itemId || entry.product.id, entry.product])
  );
  const previousAlerts = new Map();
  for (const entry of list.values()) {
    const prefs = {
      baselinePrice: entry.baselinePrice,
      baselineStore: entry.baselineStore,
      watch: entry.watch,
      targetPrice: entry.targetPrice,
      preferredStore: entry.preferredStore || "",
    };
    if (entry.itemId) previousAlerts.set(entry.itemId, prefs);
    if (entry.product?.id) previousAlerts.set(entry.product.id, prefs);
  }
  const remoteById = new Map(body.items.map((item) => [item.itemId, item]));
  for (const [id, write] of [...pendingWrites]) {
    const remote = remoteById.get(id);
    if (remote && Number(remote.writtenAt) >= Number(write.writtenAt)) pendingWrites.delete(id);
  }
  const merged = visibleItems(mergeSnapshot(localSnapshot(), body.items, new Set(pendingWrites.keys())));
  shareState = {
    shareToken: body.shareToken,
    mode: body.mode,
    role: body.role,
    canEdit: Boolean(body.canEdit),
    seq: Number(body.seq) || 0,
    revoked: Boolean(body.revoked),
    title: body.title || "Shopping list",
  };
  rememberSession(shareState);
  applyingRemote = true;
  list.clear();
  for (const item of merged) {
    const known = previousProducts.get(item.itemId);
    const product = known?.offers?.length ? known : productsById.get(item.catalogId || item.itemId)?.offers?.length
      ? productsById.get(item.catalogId || item.itemId)
      : stubFromItem(item);
    const prefs = previousAlerts.get(item.itemId) || previousAlerts.get(item.catalogId) || previousAlerts.get(product.id);
    const entry = {
      product,
      quantity: Math.max(1, Number(item.quantity) || 1),
      itemId: item.itemId,
      checked: Boolean(item.checked),
      addedBy: item.addedBy,
      checkedBy: item.checkedBy,
      writtenAt: Number(item.writtenAt) || 0,
      preferredStore: item.preferredStore || prefs?.preferredStore || "",
      ...alertFields(prefs, product),
    };
    list.set(entry.itemId, entry);
    productsById.set(product.id, product);
  }
  applyingRemote = false;
  saveList();
  renderEstimate();
  syncCards();
  void hydrateSharedProducts();
}

async function hydrateSharedProducts() {
  const ids = [...new Set([...list.values()].map((entry) => entry.product?.id).filter(Boolean))];
  await Promise.all(
    ids.map(async (id) => {
      if (String(id).startsWith("custom:")) return;
      const known = productsById.get(id);
      if (known?.offers?.length) return;
      try {
        const productUrl = pricedApi(`/api/catalog/products/${encodeURIComponent(id)}`);
        if (!productUrl) return;
        const response = await apiFetch(productUrl);
        if (!response.ok) return;
        const body = await response.json();
        if (!body.product?.id) return;
        const previous = [...list.values()].find((row) => row.product?.id === body.product.id)?.product;
        const merged = {
          ...body.product,
          familyName: body.product.familyName || previous?.familyName,
          variantLabel: body.product.variantLabel || previous?.variantLabel,
          familyKey: body.product.familyKey || previous?.familyKey,
          catalogName: body.product.catalogName || body.product.name,
        };
        productsById.set(merged.id, merged);
        const entry = list.get(merged.id) || [...list.values()].find((row) => row.product?.id === merged.id);
        if (entry) {
          entry.product = merged;
          if (!(Number(entry.baselinePrice) > 0)) Object.assign(entry, alertFields(entry, merged));
        }
      } catch {
        /* the shared name still shows if the catalog misses */
      }
    })
  );
  saveList();
  renderEstimate();
  syncCards();
}

async function flushWrites() {
  if (!shareState?.shareToken || !shareState.canEdit || pendingWrites.size === 0) return;
  const writes = [...pendingWrites.values()];
  const token = shareState.shareToken;
  pendingWrites.clear();
  let response;
  try {
    response = await apiFetch(`/api/lists/${encodeURIComponent(token)}/items`, {
      method: "PATCH",
      headers: { "content-type": "application/json", ...ownerHeaders(token) },
      body: JSON.stringify({ displayName: readDisplayName() || undefined, items: writes }),
    });
  } catch {
    for (const write of writes) pendingWrites.set(write.itemId, write);
    toast("Could not reach the shared list.");
    return;
  }
  const body = await response.json().catch(() => ({}));
  if (response.status === 410) {
    handleRevoked(token);
    return;
  }
  if (response.status === 403) {
    shareState.canEdit = false;
    shareState.mode = "view";
    toast(body.error || "This list is view-only.");
    renderEstimate();
    void pullList();
    return;
  }
  if (response.status === 429 || response.status === 409) {
    for (const write of writes) {
      const newer = pendingWrites.get(write.itemId);
      if (!newer || write.writtenAt > newer.writtenAt) pendingWrites.set(write.itemId, write);
    }
    toast(body.error || "Could not update the shared list.");
    window.setTimeout(() => {
      pushChain = pushChain.then(() => flushWrites()).catch(() => {});
    }, 2000);
    return;
  }
  if (!response.ok) {
    for (const write of writes) {
      const newer = pendingWrites.get(write.itemId);
      if (!newer || write.writtenAt > newer.writtenAt) pendingWrites.set(write.itemId, write);
    }
    toast(body.error || "Could not update the shared list.");
    return;
  }
  applyServerList(body);
}

function stopSync() {
  syncGeneration += 1;
  window.clearInterval(pollTimer);
  pollTimer = 0;
  const source = listEvents;
  listEvents = null;
  source?.close();
}

function startPolling(generation) {
  window.clearInterval(pollTimer);
  pollTimer = window.setInterval(() => {
    if (generation !== syncGeneration || document.hidden) return;
    void pullList();
  }, 4000);
}

function startSync() {
  stopSync();
  if (!shareState?.shareToken || shareState.revoked) return;
  const generation = syncGeneration;
  const token = shareState.shareToken;
  if (typeof EventSource === "function") {
    try {
      const source = new EventSource(
        apiUrl(`/api/lists/${encodeURIComponent(token)}/events?deviceId=${encodeURIComponent(deviceId())}`)
      );
      if (generation !== syncGeneration) {
        source.close();
        return;
      }
      listEvents = source;
      source.addEventListener("list", () => {
        if (generation === syncGeneration) void pullList();
      });
      source.onerror = () => {
        if (generation !== syncGeneration) return;
        source.close();
        if (listEvents === source) listEvents = null;
        startPolling(generation);
      };
      return;
    } catch {
      startPolling(generation);
      return;
    }
  }
  startPolling(generation);
}

async function pullList() {
  if (!shareState?.shareToken || shareState.revoked) return;
  const token = shareState.shareToken;
  let response;
  try {
    response = await apiFetch(`/api/lists/${encodeURIComponent(token)}?since=${shareState.seq || 0}`, {
      headers: ownerHeaders(token),
    });
  } catch {
    return;
  }
  if (response.status === 410) {
    handleRevoked(token);
    return;
  }
  if (!response.ok) return;
  const body = await response.json().catch(() => ({}));
  if (body.changed === false) {
    shareState.mode = body.mode ?? shareState.mode;
    shareState.canEdit = body.canEdit ?? shareState.canEdit;
    shareState.role = body.role ?? shareState.role;
    shareState.revoked = Boolean(body.revoked);
    renderShareChrome();
    return;
  }
  applyServerList(body);
}

function handleRevoked(token) {
  stopSync();
  const owner = readOwned()?.shareToken === token;
  shareState = {
    shareToken: token,
    revoked: true,
    canEdit: false,
    role: owner ? "owner" : "guest",
    mode: "view",
    seq: shareState?.seq || 0,
    title: shareState?.title || "Shopping list",
  };
  rememberSession(shareState);
  toast("This link was turned off.");
  renderShareChrome();
  scheduleWatchSync();
}

async function openSharedList(token, { mergeLocal = false, present = !mergeLocal } = {}) {
  const savedShare = readStoredJson(SHARE_KEY)?.shareToken;
  if (!mergeLocal && savedShare !== token) {
    const current = localStorage.getItem(LIST_KEY);
    if (current && current !== "[]" && !localStorage.getItem(PERSONAL_KEY)) {
      localStorage.setItem(PERSONAL_KEY, current);
    }
  } else {
    for (const entry of list.values()) {
      entry.itemId = entry.itemId || entry.product.id;
      if (!entry.writtenAt) entry.writtenAt = 1;
      pendingWrites.set(entry.itemId, toWrite(entry, false));
    }
  }
  let response;
  try {
    response = await apiFetch(`/api/lists/${encodeURIComponent(token)}`, { headers: ownerHeaders(token) });
  } catch (error) {
    const kind = networkKind(error, navigator.onLine) || "network";
    shareProblem = kind;
    shareProblemToken = token;
    const state = emptyState(kind);
    toast(`${state.title}. ${state.body}`);
    renderShareChrome();
    openList(true);
    return;
  }
  shareProblem = "";
  shareProblemToken = "";
  const body = await response.json().catch(() => ({}));
  if (response.status === 410) {
    handleRevoked(token);
    if (present) openList(true);
    return;
  }
  if (!response.ok) {
    toast(body.error || "That shared list could not be opened.");
    return;
  }
  applyServerList(body);
  if (shareState?.canEdit) await flushWrites();
  startSync();
  if (present) openList(true);
}

async function postList(extra = {}) {
  const owned = readOwned();
  const resuming = Boolean(extra.ownerToken || extra.shareToken || owned?.ownerToken);
  for (const entry of list.values()) {
    entry.itemId = entry.itemId || entry.product.id;
    entry.writtenAt = entry.writtenAt || (resuming ? 1 : Date.now());
    pendingWrites.set(entry.itemId, toWrite(entry, false));
  }
  const response = await apiFetch("/api/lists", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ownerToken: extra.ownerToken || owned?.ownerToken,
      shareToken: extra.shareToken || owned?.shareToken,
      displayName: readDisplayName() || undefined,
      title: "Shopping list",
      deviceId: deviceId(),
      items: [...list.values()].map((entry) => toWrite(entry, false)),
      rotate: Boolean(extra.rotate),
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (response.status === 402) openPaywall();
  if (!response.ok) {
    toast(body.error || "Could not share this list.");
    return null;
  }
  if (body.ownerToken && body.shareToken) rememberOwner(body.shareToken, body.ownerToken);
  applyServerList(body.list);
  if (shareState?.canEdit) await flushWrites();
  startSync();
  return body.shareToken || null;
}

async function postSettings(body) {
  if (!shareState?.shareToken) return null;
  const owned = readOwned();
  const response = await apiFetch(`/api/lists/${encodeURIComponent(shareState.shareToken)}/settings`, {
    method: "POST",
    headers: { "content-type": "application/json", ...ownerHeaders(shareState.shareToken) },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    toast(payload.error || "Could not update the link.");
    return null;
  }
  if (payload.shareToken && owned?.ownerToken) rememberOwner(payload.shareToken, owned.ownerToken);
  applyServerList(payload.list);
  startSync();
  return payload;
}

function renderShareChrome() {
  const status = $("share-status");
  const viewBtn = $("share-viewonly");
  const revokeBtn = $("share-revoke");
  const ownBtn = $("share-own");
  const shareBtn = $("share-btn");
  if (!status || !shareBtn) return;
  const shared = Boolean(shareState?.shareToken);
  const owner = Boolean(shared && (shareState.role === "owner" || readOwned()?.shareToken === shareState.shareToken));
  if (!shared) {
    status.textContent = "Share sends the item names and quantities on this list. Prices stay on your phone.";
  } else if (shareState.revoked) {
    status.textContent = owner ? "This link is off. Share again to make a new one." : "This link was turned off.";
  } else if (shareState.mode === "view") {
    status.textContent = owner ? "Anyone with the link can look. Only you can change it." : "This shared list is view-only.";
  } else {
    status.textContent = owner ? "Anyone with the link can change this list." : "You're editing a shared list.";
  }
  if (viewBtn) {
    viewBtn.hidden = !owner || shareState.revoked;
    viewBtn.textContent = shareState?.mode === "view" ? "Allow editing" : "Make view-only";
  }
  if (revokeBtn) revokeBtn.hidden = !owner || shareState.revoked;
  if (ownBtn) ownBtn.hidden = !(localStorage.getItem(PERSONAL_KEY) && shared && !owner);
  shareBtn.disabled = shareBusy;
  shareBtn.textContent = shareState?.revoked && owner ? "Share again" : SHARE_BUTTON_LABEL;
  const confirm = $("share-confirm");
  if (confirm) confirm.hidden = !shared || Boolean(shareState?.revoked);
  const note = $("share-confirm-note");
  if (note && shared && !shareState?.revoked) {
    note.textContent =
      shareState?.mode === "view"
        ? "They can look at this list. Only you can change it. Prices stay on your phone."
        : "This link shares the item names and quantities. Anyone with it can open the list. Prices stay on your phone.";
  }
  const shareEmpty = $("share-empty");
  if (shareEmpty) {
    if (shareProblem && !shared) {
      const state = emptyState(shareProblem);
      state.actionId = "retry-share";
      fillEmpty(shareEmpty, state, "alert");
      shareEmpty.hidden = false;
    } else {
      shareEmpty.hidden = true;
    }
  }
  paintListEmpty();
}

function showShareConfirmation(url) {
  const box = $("share-confirm");
  const link = $("share-link");
  const note = $("share-confirm-note");
  if (link) link.textContent = url;
  if (box) box.hidden = false;
  if (note) {
    const viewOnly = shareState?.mode === "view";
    note.textContent = viewOnly
      ? "Link copied when you tap Copy link. They can look at this list. Only you can change it."
      : "This link shares the item names and quantities. Anyone with it can open the list. Prices stay on your phone.";
  }
}

async function onShareClick() {
  if (shareBusy) return;
  shareBusy = true;
  renderShareChrome();
  try {
    await flushWrites();
    let token = shareState?.shareToken;
    const owned = readOwned();
    const ownerHere = shareState?.role === "owner" || owned?.shareToken === token;
    if (shareState?.revoked && ownerHere) {
      token = await postList({ rotate: true, ownerToken: owned?.ownerToken, shareToken: token });
    } else if (!token) {
      token = await postList(owned?.ownerToken && !owned.shareToken ? { rotate: true } : {});
    }
    if (!token) return;
    const url = sharePageUrl(token, { apiOrigin: apiOrigin(), locationHref: window.location.href });
    showShareConfirmation(url);
    try {
      const how = await deliverShare(
        {
          title: "Grocery Gitter list",
          text: "Shop this list with me",
          url,
          dialogTitle: "Share list",
        },
        {
          capacitorShare: window.Capacitor?.Plugins?.Share,
          navigatorShare: typeof navigator.share === "function" ? (data) => navigator.share(data) : undefined,
          copy: copyText,
        }
      );
      toast(how === "copy" ? "Link copied." : "Choose who to send the list to.");
    } catch (error) {
      if (isShareCancel(error)) return;
      await copyText(url);
      toast("Link copied.");
    }
  } catch (error) {
    toast(error instanceof Error ? error.message : "Could not share the list.");
  } finally {
    shareBusy = false;
    renderShareChrome();
  }
}

async function useOwnList() {
  stopSync();
  pendingWrites.clear();
  shareState = null;
  localStorage.removeItem(SHARE_KEY);
  const personal = localStorage.getItem(PERSONAL_KEY);
  if (personal) {
    localStorage.setItem(LIST_KEY, personal);
    localStorage.removeItem(PERSONAL_KEY);
  }
  list.clear();
  if (window.location.pathname.startsWith("/list/")) {
    history.pushState({}, "", "/");
  }
  await restoreList();
  const owned = readOwned();
  if (owned?.shareToken) await openSharedList(owned.shareToken, { mergeLocal: true });
  else renderEstimate();
  scheduleWatchSync();
  void syncAccountList();
}

function toggleChecked(itemId, checked) {
  const entry = list.get(itemId);
  if (!entry) return;
  if (listIsLocked()) {
    toast("This list is view-only.");
    renderEstimate();
    return;
  }
  entry.checked = checked;
  entry.checkedBy = checked ? readDisplayName() || undefined : undefined;
  entry.writtenAt = Date.now();
  entry.itemId = entry.itemId || itemId;
  saveList();
  renderEstimate();
  queueWrite(entry, false);
}

function rememberLocalRow(row) {
  const product = stubFromItem(row);
  const itemId = row.itemId || row.id || product.id;
  list.set(itemId, {
    product,
    quantity: Math.max(1, Number(row.quantity) || 1),
    itemId,
    checked: Boolean(row.checked),
    addedBy: row.addedBy,
    checkedBy: row.checkedBy,
    writtenAt: Number(row.writtenAt) || 0,
    ...alertFields(row, product),
    preferredStore: row.preferredStore || "",
    needsInput: row.needsInput === true,
  });
  const restored = list.get(itemId);
  if (restored && !restored.product.offers?.length && Array.isArray(row.offers)) restored.product.offers = row.offers;
}

async function restoreList() {
  const epoch = tripEpoch;
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
  } catch {
    saved = [];
  }
  await Promise.all(
    saved.map(async (row) => {
      if (!row?.id && !row?.itemId) return;
      const id = row.id || row.itemId;
      if (String(id).startsWith("custom:")) {
        if (epoch !== tripEpoch) return;
        if (row.name) rememberLocalRow(row);
        return;
      }
      try {
        const productUrl = pricedApi(`/api/catalog/products/${encodeURIComponent(id)}`);
        if (!productUrl) return;
        const response = await fetch(productUrl);
        const body = await response.json().catch(() => ({}));
        if (!response.ok || !body.product?.id) {
          if (epoch !== tripEpoch) return;
          if (row.name) rememberLocalRow(row);
          return;
        }
        if (epoch !== tripEpoch) return;
        const restored = {
          ...body.product,
          familyName: body.product.familyName || row.name,
          variantLabel: body.product.variantLabel || row.sizeLabel,
          catalogName: body.product.catalogName || body.product.name,
        };
        productsById.set(restored.id, restored);
        const itemId = row.itemId || restored.id;
        list.set(itemId, {
          product: restored,
          quantity: Math.max(1, Number(row.quantity) || 1),
          itemId,
          checked: Boolean(row.checked),
          addedBy: row.addedBy,
          checkedBy: row.checkedBy,
          writtenAt: Number(row.writtenAt) || 0,
          ...alertFields(row, body.product),
          preferredStore: row.preferredStore || "",
        });
        const pinned = list.get(itemId);
        if (pinned && !pinned.product.offers?.some((offer) => sameStoreName(offer.storeName, row.preferredStore)) && Array.isArray(row.offers)) {
          pinned.product = { ...pinned.product, offers: [...(pinned.product.offers || []), ...row.offers] };
        }
      } catch {
        if (epoch !== tripEpoch) return;
        if (row.name) rememberLocalRow(row);
      }
    })
  );
  renderEstimate();
}

async function addSample() {
  if (listIsLocked()) {
    toast("This list is view-only.");
    return;
  }
  const sampleUrl = pricedApi("/api/catalog/browse?limit=48");
  if (!sampleUrl) {
    toast("Add a ZIP to see store prices.");
    return;
  }
  const response = await fetchBrowse(sampleUrl);
  const body = await response.json();
  const wanted = [
    { name: "Bananas", brand: "Fresh" },
    { name: "Whole Milk", brand: "Dairy Pure" },
    { name: "Spaghetti Pasta", brand: "Barilla" },
    { name: "Large Eggs", brand: "Goldhen" },
  ];
  for (const item of body.items ?? []) rememberTile(item);
  for (const want of wanted) {
    const tile = (body.items ?? []).find(
      (item) => item.brand === want.brand && (item.name === want.name || item.familyName === want.name || item.catalogName === want.name)
    );
    const variant = tile ? productsById.get(tile.defaultVariantId || tile.id) || tile : null;
    if (variant) addProduct(variant, 1);
  }
  openList(true);
}

function walkingListText() {
  const view = currentTrip();
  const checks = view?.stores?.length ? mergedTripChecks(view.stores) : {};
  const route = view?.stores?.length ? inStoreRoute(dedupeTripStores(view.stores, checks), checks) : [];
  const unfound = notInCartSection(unmatchedItemNames(lastOptimize));
  if (unfound) route.push(unfound);
  if (!route.length) return "";
  return inStoreShareText(route);
}

async function shareWalkingList() {
  const text = walkingListText();
  if (!text) {
    toast("Nothing to share yet.");
    return;
  }
  const share = typeof navigator.share === "function" ? (data) => navigator.share(data) : null;
  const writeText = navigator.clipboard?.writeText ? (value) => navigator.clipboard.writeText(value) : null;
  const result = await shareInStoreList(text, { share, writeText });
  if (result.method === "share" || result.method === "dismissed") return;
  if (result.copied) toast("Copied the list.");
  else toast("Couldn't copy the list.");
  if (result.sms) window.location.href = result.sms;
}

function saveWalkingListPdf() {
  const text = walkingListText();
  if (!text) {
    toast("Nothing to print yet.");
    return;
  }
  const root = $("print-root");
  fillPrintRoot(root, text);
  const done = () => {
    if (root) {
      root.hidden = true;
      root.innerHTML = "";
    }
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

function eventElement(event) {
  const raw = event.target;
  return raw instanceof Element ? raw : raw instanceof Node ? raw.parentElement : null;
}

function chooseFlavor(event) {
  const target = eventElement(event);
  const flavorPick = target?.closest?.("[data-flavor]");
  const card = flavorPick?.closest?.(".card");
  if (!flavorPick || !card || !card.closest("#grid")) return;
  const flavorKey = flavorPick.getAttribute("data-flavor") || "";
  paintChoice(card, "[data-flavor]", flavorKey);
  applyFlavor(card, flavorKey);
}
document.addEventListener("error", (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || img.dataset.photo !== "product") return;
  const rest = String(img.dataset.rest || "").split("\n").map((row) => row.trim()).filter(Boolean);
  if (rest.length) {
    img.dataset.rest = rest.slice(1).join("\n");
    img.src = mediaUrl(rest[0]);
    return;
  }
  const placeholder = document.createElement("span");
  placeholder.className = img.closest(".list-row") ? "product-placeholder list-thumb-badge" : "product-placeholder";
  placeholder.setAttribute("aria-hidden", "true");
  if (img.closest(".list-row")) {
    const title = img.closest(".list-row")?.querySelector("strong")?.textContent || "?";
    placeholder.textContent = String(title).trim().charAt(0).toUpperCase() || "?";
  }
  img.replaceWith(placeholder);
}, true);

document.addEventListener("pointerup", chooseFlavor, true);
let cardSwipe = null;
document.addEventListener("pointerdown", (event) => {
  const node = event.target instanceof Element ? event.target : null;
  const card = node?.closest("#grid .card");
  if (!card || node.closest("button, input, a, label, select")) {
    cardSwipe = null;
    return;
  }
  cardSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY, card };
}, true);
document.addEventListener("pointerup", (event) => {
  if (!cardSwipe || event.pointerId !== cardSwipe.id) return;
  const dx = event.clientX - cardSwipe.x;
  const dy = event.clientY - cardSwipe.y;
  const card = cardSwipe.card;
  cardSwipe = null;
  if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const id = card.dataset.productId || "";
  if (dx > 0) {
    const box = card.querySelector("[data-check]");
    const was = box instanceof HTMLInputElement && box.checked;
    if (box instanceof HTMLInputElement && !was) box.click();
    toastAction(was ? "Already on your trip" : "Added to your trip", "Undo", () => {
      if (!was && box instanceof HTMLInputElement && box.checked) box.click();
    });
    return;
  }
  const star = card.querySelector("[data-fav-star]");
  const wasOn = star?.getAttribute("aria-pressed") === "true";
  star?.click();
  toastAction(wasOn ? "Removed from favorites" : "Marked as favorite", "Undo", () => star?.click());
}, true);
document.addEventListener("click", chooseFlavor, true);
document.addEventListener("click", (event) => {
  const target = eventElement(event);
  if (!target) return;
  const favStar = target.closest("[data-fav-star]");
  if (favStar) {
    event.preventDefault();
    event.stopPropagation();
    const name = favStar.getAttribute("data-fav-name") || "";
    const on = toggleStarredUsual(localStorage, {
      name,
      brand: favStar.getAttribute("data-fav-brand") || "",
      catalogId: favStar.getAttribute("data-fav-id") || "",
      flavor: favStar.getAttribute("data-fav-flavor") || "",
      size: favStar.getAttribute("data-fav-size") || "",
    });
    favStar.setAttribute("aria-pressed", on ? "true" : "false");
    favStar.setAttribute("aria-label", `${on ? "Unfavorite" : "Favorite"} ${name}`);
    if (on) {
      const book = readBook(localStorage);
      const nextBook = rememberStarredSlot(book, {
        id: favStar.getAttribute("data-fav-id") || "",
        name,
        brand: favStar.getAttribute("data-fav-brand") || "",
        sizeLabel: favStar.getAttribute("data-fav-size") || "",
        flavorLabel: favStar.getAttribute("data-fav-flavor") || "",
      });
      if (nextBook !== book) writeBook(localStorage, nextBook);
    }
    toast(on ? "Marked as favorite" : "Removed from favorites");
    if (!document.querySelector("dialog[open]")) paintUsuals();
    return;
  }
  if (target.closest("[data-share-list]")) {
    event.preventDefault();
    void shareWalkingList();
    return;
  }
  if (target.closest("[data-save-pdf]")) {
    event.preventDefault();
    saveWalkingListPdf();
    return;
  }
  if (target.closest("[data-restock-dismiss]")) {
    dismissRestock(
      localStorage,
      currentRestockSuggestions().map((row) => row.key)
    );
    paintRestock();
    return;
  }
  const restockAdd = target.closest("[data-restock-add]");
  if (restockAdd) {
    const name = restockAdd.getAttribute("data-restock-name") || "Item";
    addProduct(customCatalogProduct(name), 1, { quiet: true, skipAsk: true });
    toast(`Added ${name}.`);
    paintRestock();
    return;
  }
  if (lists().onClick(target)) return;
  const anchor = target.closest("a[href]");
  if (anchor && isNative()) {
    const legal = window.GroceryGitterNative.bundledLegalPath(new URL(anchor.href).pathname);
    if (legal) {
      event.preventDefault();
      window.location.href = legal;
      return;
    }
    if (window.GroceryGitterNative.isExternalNavigation(anchor.href, window.location.href)) {
      event.preventDefault();
      void openExternal(anchor.href);
      return;
    }
  }
  if (!target.closest(".search") && !suggestPanel.hidden) closeSuggestions();
  const dept = target.closest("[data-dept]");
  if (dept) {
    selectDepartment(dept.getAttribute("data-dept"));
    return;
  }
  const sortPick = target.closest("button[data-value-sort]");
  if (sortPick && sortPick.closest("#grid")) {
    const card = sortPick.closest(".card");
    if (card) {
      card.dataset.sizeSort = sortPick.getAttribute("data-value-sort") || "unit";
      applyVariant(card, card.dataset.productId);
    }
    return;
  }
  const flavorPick = target.closest("[data-flavor]");
  if (flavorPick && flavorPick.closest("#grid")) {
    applyFlavor(flavorPick.closest(".card"), flavorPick.getAttribute("data-flavor") || "");
    return;
  }
  const sizePick = target.closest("[data-size-id]");
  if (sizePick) {
    applyVariant(sizePick.closest(".card"), sizePick.getAttribute("data-size-id"));
    return;
  }
  const inc = target.closest("[data-inc], [data-quick-add]");
  if (inc) {
    const id = inc.getAttribute("data-inc") || inc.getAttribute("data-quick-add");
    const card = inc.closest(".card");
    const entry = findListEntry(id);
    if (entry) setQuantity(entry.itemId || id, entry.quantity + 1);
    else {
      const product = productsById.get(id);
      if (product) addProduct(product, stagedQuantity(card?.dataset.qty || 1, 0));
    }
    return;
  }
  const open = target.closest("[data-open]");
  if (open) {
    const product = productsById.get(open.getAttribute("data-open"));
    if (product) {
      const card = open.closest(".card");
      const family = familyForProduct(product, card);
      const choices = (family?.variants || product.variants || []).map((item) => ({
        id: item.id || "",
        label: item.label || item.variantLabel || item.sizeLabel || item.name || "",
      }));
      openProduct(product, choices);
    }
    return;
  }
  const dec = target.closest("[data-dec]");
  if (dec) {
    const id = dec.getAttribute("data-dec");
    const card = dec.closest(".card");
    const entry = findListEntry(id);
    if (entry) setQuantity(entry.itemId || id, entry.quantity - 1);
    else if (card) {
      card.dataset.qty = String(stagedQuantity(card.dataset.qty, -1));
      const output = card.querySelector("output");
      if (output) output.textContent = card.dataset.qty;
    }
    return;
  }
  const star = target.closest("[data-star-item]");
  if (star) {
    const id = star.getAttribute("data-star-item");
    const entry = list.get(id);
    if (entry) {
      entry.starred = !entry.starred;
      if (entry.starred) {
        starUsual(localStorage, {
          name: entry.product?.familyName || entry.product?.name,
          brand: entry.product?.brand,
          catalogId: entry.product?.id,
          quantity: entry.quantity,
        });
      }
      paintUsuals();
      renderListRows();
    }
    return;
  }
  const listInc = target.closest("[data-list-inc]");
  if (listInc) {
    const id = listInc.getAttribute("data-list-inc");
    setQuantity(id, (list.get(id)?.quantity ?? 1) + 1);
    return;
  }
  const listDec = target.closest("[data-list-dec]");
  if (listDec) {
    const id = listDec.getAttribute("data-list-dec");
    setQuantity(id, (list.get(id)?.quantity ?? 1) - 1);
    return;
  }
  const listRemove = target.closest("[data-list-remove]");
  if (listRemove) {
    setQuantity(listRemove.getAttribute("data-list-remove"), 0);
    return;
  }
  const listRow = target.closest("[data-list-row]");
  if (listRow && !target.closest("button, input, a, select")) {
    const id = listRow.getAttribute("data-list-row") || "";
    const entry = list.get(id) || findListEntry(id);
    if (entry?.product) openProduct(entry.product);
    return;
  }
  const listStarter = target.closest("[data-list-starter]");
  if (listStarter) {
    void addFromPreferences(listStarter.getAttribute("data-list-starter") || "", { prompt: false });
    return;
  }
  const compareInstore = target.closest("[data-compare-instore]");
  if (compareInstore) {
    showStep("shop");
    return;
  }
  const instoreBack = target.closest("[data-instore-back]");
  if (instoreBack) {
    showStep(instoreReturnTab === "list" ? "add" : "plan");
    if (instoreReturnTab === "list") openList(true);
    return;
  }
  const moveOpen = target.closest("[data-move-open]");
  if (moveOpen) {
    const lineId = moveOpen.getAttribute("data-move-open") || "";
    const select = tripEl?.querySelector(`[data-move-line="${CSS.escape(lineId)}"]`);
    if (select instanceof HTMLSelectElement) select.focus();
    else toast("Open Customize to move this item.");
    return;
  }
  const mealIdea = target.closest("[data-meal]");
  if (mealIdea) {
    event.preventDefault();
    $("search-form")?.requestSubmit();
    return;
  }
  const suggestAdd = target.closest("[data-suggest-add]");
  if (suggestAdd) {
    const item = suggestions[Number(suggestAdd.getAttribute("data-suggest-add"))];
    if (item) addProduct(item, 1);
    return;
  }
  const suggest = target.closest("[data-suggest]");
  if (suggest) {
    chooseSuggestion(Number(suggest.getAttribute("data-suggest")));
    return;
  }
  const externalLink = target.closest("[data-external-link], [data-coupon-link]");
  if (externalLink) {
    event.preventDefault();
    const url = externalLink.getAttribute("data-external-link") || externalLink.getAttribute("data-coupon-link");
    const store = externalLink.getAttribute("data-store-leave");
    const kind = externalLink.getAttribute("data-leave-kind") || (externalLink.hasAttribute("data-coupon-link") ? "coupons" : "store");
    if (store && url) {
      markStoreHandoff(store, kind);
      openStoreHandoff(url, store, kind);
      return;
    }
    if (url) void openExternal(url);
    return;
  }
  const summaryId = target.closest("[data-summary-inc], [data-summary-dec], [data-summary-remove]");
  if (summaryId) {
    const inc = summaryId.getAttribute("data-summary-inc");
    const dec = summaryId.getAttribute("data-summary-dec");
    const remove = summaryId.getAttribute("data-summary-remove");
    const id = inc || dec || remove;
    const entry = list.get(id);
    if (remove) setQuantity(id, 0);
    else if (entry) setQuantity(id, entry.quantity + (inc ? 1 : -1));
    openTripSummary();
    return;
  }
  if (target.closest("[data-coupon-remove]")) {
    removeCoupon(localStorage, target.closest("[data-coupon-remove]").getAttribute("data-coupon-remove"));
    scheduleAccountSync();
    paintTrip();
    return;
  }
  const showCouponForm = target.closest("[data-show-coupon-form]");
  if (showCouponForm) {
    const panel = showCouponForm.closest("[data-store], .review-store, .store-card") || showCouponForm.parentElement;
    const details = panel?.querySelector("details.coupon-panel");
    if (details instanceof HTMLDetailsElement) details.open = true;
    const wrap = panel?.querySelector(".coupon-form-wrap");
    if (wrap) wrap.hidden = false;
    showCouponForm.hidden = true;
    const shot = wrap?.querySelector("[data-coupon-shot]");
    if (shot instanceof HTMLInputElement) shot.click();
    return;
  }
  if (target.closest("[data-coupon-retake]")) {
    const form = target.closest("form");
    const shot = form?.querySelector("[data-coupon-shot]");
    if (shot instanceof HTMLInputElement) {
      shot.value = "";
      shot.click();
    }
    return;
  }
  if (target.closest("[data-add-coupon]")) {
    if (planLimited("ownCoupons")) {
      openPaywall();
      return;
    }
    addOwnCoupon(target.closest("[data-add-coupon]"));
    return;
  }
  const flowButton = target.closest("[data-flow]");
  if (flowButton) {
    haptic();
    const next = flowButton.getAttribute("data-flow");
    if (next === "plan" && openNeedsInput()) return;
    showStep(next);
    return;
  }
  const watchOpen = target.closest("[data-watch-open]");
  if (watchOpen) {
    const panel = watchOpen.closest(".list-row")?.querySelector(".alert-controls");
    if (panel) {
      panel.hidden = !panel.hidden;
      watchOpen.textContent = panel.hidden ? "Price watch" : "Hide price watch";
      watchOpen.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
    }
    return;
  }
  const starter = target.closest("[data-starter]");
  if (starter) {
    void addStarter(starter.getAttribute("data-starter"));
    return;
  }
  const reviewSwitch = target.closest("[data-review-switch]");
  if (reviewSwitch) {
    moveLine(reviewSwitch.getAttribute("data-review-switch"), reviewSwitch.getAttribute("data-review-store"));
    haptic();
    return;
  }
  const missingRemove = target.closest("[data-missing-remove]");
  if (missingRemove) {
    removeNamedItem(missingRemove.getAttribute("data-missing-remove"));
    haptic();
    return;
  }
  const missingSwap = target.closest("[data-missing-swap]");
  if (missingSwap) {
    const product = missingSwapProducts.get(missingSwap.getAttribute("data-missing-swap") || "");
    const name = missingSwap.getAttribute("data-missing-for") || "";
    if (product) addProduct(product, 1, { quiet: true, skipAsk: true });
    removeNamedItem(name);
    haptic();
    return;
  }
  const krogerSub = target.closest("[data-kroger-sub]");
  if (krogerSub) {
    const name = shortenForSearch(krogerSub.getAttribute("data-kroger-sub") || "");
    showStep("add");
    if (name) {
      searchEl.value = name;
      searchEl.focus();
      void loadSuggestions(name);
    }
    return;
  }
  const prefChange = target.closest("[data-pref-change]");
  if (prefChange) {
    void openPreferenceChange(prefChange.getAttribute("data-pref-change") || "");
    return;
  }
  const prefFav = target.closest("[data-pref-favorite]");
  if (prefFav) {
    const family = prefFav.getAttribute("data-pref-family") || "";
    const product = productsById.get(prefFav.getAttribute("data-pref-favorite") || "");
    if (product) choosePreference(family, product, { favorite: true });
    return;
  }
  const prefPick = target.closest("[data-pref-pick]");
  if (prefPick) {
    const family = prefPick.getAttribute("data-pref-family") || "";
    const product = productsById.get(prefPick.getAttribute("data-pref-pick") || "");
    if (product) choosePreference(family, product);
    return;
  }
  const changeLine = target.closest("[data-change-line]");
  if (changeLine) {
    const details = $("customize");
    if (details) details.open = true;
    const lineId = changeLine.getAttribute("data-change-line") || "";
    const select = tripEl.querySelector(`[data-move-line="${CSS.escape(lineId)}"]`);
    if (select instanceof HTMLElement) select.focus();
    return;
  }
  const planRetry = target.closest("[data-plan-retry]");
  if (planRetry) {
    void planTrip({ stay: true, force: true, trigger: planRetry });
    return;
  }
  const matchSearch = target.closest("[data-match-search]");
  if (matchSearch) {
    matchSheet?.open?.(matchSearch.getAttribute("data-match-search") || "", matchSearch.getAttribute("data-match-store") || "");
    return;
  }
  const shopSwap = target.closest("[data-shop-swap]");
  if (shopSwap) {
    moveLine(shopSwap.getAttribute("data-shop-swap"), shopSwap.getAttribute("data-shop-store"));
    haptic();
    return;
  }
  const krogerCartLink = target.closest("[data-kroger-cart], #kroger-cart-link, #settings-kroger-cart");
  if (krogerCartLink instanceof HTMLAnchorElement) {
    event.preventDefault();
    markStoreHandoff("Kroger", "cart");
    openStoreHandoff(krogerCartLink.href || KROGER_CART_URL, "Kroger", "cart");
    return;
  }
  const krogerSend = target.closest("[data-kroger-send], #kroger-send, #settings-kroger-send");
  if (krogerSend instanceof HTMLButtonElement) {
    haptic();
    void sendToKrogerCart(krogerSend);
    return;
  }
  const fullName = target.closest("[data-full-name]");
  if (fullName instanceof HTMLButtonElement) {
    event.preventDefault();
    const open = fullName.classList.toggle("is-open");
    fullName.textContent = open ? fullName.getAttribute("data-full-name") || "" : fullName.getAttribute("data-short-name") || "";
    return;
  }
  if (target.closest("[data-walmart-reopen]")) {
    maybeShowWalmartReturn("reopen");
    return;
  }
  const walmartCart = target.closest("[data-walmart-cart]");
  if (walmartCart instanceof HTMLButtonElement) {
    event.preventDefault();
    const scrollY = window.scrollY || 0;
    const url = walmartCart.getAttribute("data-walmart-cart") || walmartCart.getAttribute("data-walmart-fallback") || "";
    if (!url) {
      toast("Couldn't open Walmart.");
      return;
    }
    haptic();
    maybeAskAccount("cart", () => {
      betaEvent("walmart_opened");
      markWalmartHandoff(url);
      openStoreHandoff(url, "Walmart", "cart");
      window.scrollTo(0, scrollY);
    });
    window.scrollTo(0, scrollY);
    return;
  }
  if (target.closest("[data-add-diets]")) {
    profileUi?.openDietPrompt?.();
    return;
  }
  if (target.closest("#plan-retry")) {
    const retry = target.closest("#plan-retry");
    setBusy(retry, true);
    void planTrip({ stay: true, trigger: retry });
    return;
  }
  if (target.closest("[data-kroger]")) {
    event.preventDefault();
    const button = target.closest("[data-kroger]");
    haptic();
    maybeAskAccount("cart", () => {
      void startKroger(button.getAttribute("data-kroger"), button);
    });
    return;
  }
  if (target.closest("[data-open-paywall]")) {
    openPaywall();
    return;
  }
  if (target.closest("[data-shop-list]")) {
    if (planLimited("cartHandoffs")) {
      openPaywall();
      return;
    }
    const storeButton = target.closest("[data-shop-list]");
    setBusy(storeButton, true);
    openChecklist(storeButton.getAttribute("data-shop-list"));
    setBusy(storeButton, false);
    const dialog = $("trip-dialog");
    if (!dialog?.open) toast("Couldn't open that store list.");
    return;
  }
  if (target.closest("[data-instore]")) {
    showStep("shop");
    return;
  }
  if (target.closest("[data-close-checklist], [data-shopping-done]")) {
    closeShoppingMode();
    return;
  }
  if (target.closest("[data-shopping-mode]")) {
    openShoppingMode(target.closest("[data-shopping-mode]").getAttribute("data-shopping-mode") || "");
    return;
  }
  const readyAction = target.closest("[data-ready-action]");
  if (readyAction) {
    const kind = readyAction.getAttribute("data-ready-action") || "";
    const storeName = readyAction.getAttribute("data-ready-store") || "";
    void runReadyAction(kind, storeName).catch((error) => {
      if (isShareCancel(error)) return;
      toast(error instanceof Error ? error.message : "Could not share that list.");
    });
    return;
  }
  if (target.closest("[data-lock-store]")) {
    if (planLimited("multiStoreSplit")) {
      openPaywall();
      return;
    }
    tripEdits = { ...tripEdits, lockedStore: target.closest("[data-lock-store]").getAttribute("data-lock-store") };
    rememberTrip();
    paintTrip();
    return;
  }
  if (target.closest("[data-unlock-store]")) {
    tripEdits = { ...tripEdits, lockedStore: null };
    rememberTrip();
    paintTrip();
    return;
  }
  const switchBack = target.closest("[data-switch-back]");
  if (switchBack) {
    moveLine(switchBack.getAttribute("data-switch-back"), switchBack.getAttribute("data-switch-store"));
    return;
  }
  const exportButton = target.closest("[data-export]");
  if (exportButton) {
    const kind = exportButton.getAttribute("data-export");
    const storeName = exportButton.getAttribute("data-export-store") || "";
    const run = () => {
      void exportTrip(kind, storeName).catch((error) => {
        if (isShareCancel(error)) return;
        toast(error instanceof Error ? error.message : "Could not share that list.");
      });
    };
    if (kind === "link" || kind === "share") maybeAskAccount("save", run);
    else run();
    return;
  }
  if (target.closest(".instacart-cta")) {
    if (planLimited("cartHandoffs")) {
      openPaywall();
      return;
    }
    const button = target.closest(".instacart-cta");
    maybeAskAccount("cart", () => {
      void openInstacart(button);
    });
  }
});

document.addEventListener(
  "toggle",
  (event) => {
    const node = event.target;
    if (!(node instanceof HTMLDetailsElement) || !node.classList.contains("store-fold") || node.open) return;
    clearTripFloor();
  },
  true
);

document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target instanceof HTMLSelectElement && target.dataset.moveLine) {
    if (planLimited("multiStoreSplit")) {
      openPaywall();
      return;
    }
    moveLine(target.dataset.moveLine, target.value);
    return;
  }
  if (target instanceof HTMLInputElement && target.dataset.couponClipped) {
    writeClipped(localStorage, tripId(), target.dataset.couponClipped, target.checked);
    return;
  }
  if (target instanceof HTMLInputElement && (target.dataset.tripCheck || target.dataset.checkKey)) {
    const on = target.checked;
    if (target.dataset.tripCheck) {
      if (on) shopChecked.add(target.dataset.tripCheck);
      else shopChecked.delete(target.dataset.tripCheck);
      writeCheck(localStorage, tripId() || "gg-trip", target.dataset.tripCheck, on);
    }
    if (target.dataset.checkKey) writeItemCheck(localStorage, target.dataset.checkKey, on);
    const key = target.dataset.checkKey || "";
    const line = target.dataset.tripCheck || "";
    document.querySelectorAll("[data-trip-check], [data-check-key]").forEach((box) => {
      if (!(box instanceof HTMLInputElement)) return;
      const sameLine = line && box.dataset.tripCheck === line;
      const sameKey = key && box.dataset.checkKey === key;
      if (!sameLine && !sameKey) return;
      box.checked = on;
    });
    document.querySelectorAll(`[data-shop-line="${CSS.escape(line)}"] .shop-row`).forEach((row) => {
      row.classList.toggle("is-done", on);
    });
    document.querySelectorAll(`[data-ready-line="${CSS.escape(line)}"]`).forEach((row) => {
      row.classList.toggle("is-done", on);
    });
    paintShopChrome();
    haptic();
  }
});

listItemsEl.addEventListener("change", (event) => {
  const box = event.target;
  if (!(box instanceof HTMLInputElement) || !box.dataset.listCheck) return;
  toggleChecked(box.dataset.listCheck, box.checked);
});

gridEl.addEventListener("change", (event) => {
  const target = event.target;
  if (target instanceof HTMLSelectElement && target.classList.contains("variant-select")) {
    applyVariant(target.closest(".card"), target.value);
    return;
  }
  const box = target;
  if (!(box instanceof HTMLInputElement) || !box.dataset.check) return;
  const product = productsById.get(box.dataset.check);
  if (!product) return;
  if (box.checked) {
    const card = box.closest(".card");
    addProduct(product, stagedQuantity(card?.dataset.qty || 1, 0));
  } else {
    const entry = findListEntry(product.id);
    setQuantity(entry?.itemId || product.id, 0);
  }
});

$("show-more")?.addEventListener("click", () => {
  void loadPage(false);
});

gridEl.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const rest = (img.dataset.rest || "").split("\n").filter(Boolean);
    const next = rest.shift();
    if (!next) return;
    img.dataset.rest = rest.join("\n");
    img.src = mediaUrl(next);
  },
  true
);

$("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = searchEl.value.trim();
  closeSuggestions();
  if (!text) {
    searchEl.focus();
    return;
  }
  if (isPreferenceList(text)) {
    window.clearTimeout(shelfTimer);
    query = "";
    syncBrowse();
    void addFromPreferences(text);
    return;
  }
  if (quietMeal(text)) {
    window.clearTimeout(shelfTimer);
    query = "";
    syncBrowse();
    void addMealFromPreferences(text);
    return;
  }
  if (askIntent(text) === "list") {
    window.clearTimeout(shelfTimer);
    query = "";
    syncBrowse();
    if (importer?.find) importer.find(text);
    else toast("Paste the list from Import.");
    return;
  }
  window.clearTimeout(shelfTimer);
  window.clearTimeout(searchTimer);
  query = text;
  activeDepartment = "all";
  renderDepartments();
  syncBrowse();
  void (async () => {
    await addResolvedQuery(text);
    void loadPage(true);
  })();
});

searchEl.addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  window.clearTimeout(suggestLoadingTimer);
  const value = searchEl.value;
  if (!value.trim()) {
    suggestAbort?.abort();
    suggestions = [];
    suggestionQuery = "";
    activeSuggest = -1;
    window.clearTimeout(shelfTimer);
    query = "";
    syncBrowse();
    if (browseOpen) void loadPage(true);
    else if (gridEl) gridEl.innerHTML = "";
    if (document.activeElement === searchEl) showSuggestStatus("Type a product, or a list like bread, milk, eggs.");
    else closeSuggestions();
    return;
  }
  if (askIntent(value) === "list" || quietMeal(value)) {
    window.clearTimeout(shelfTimer);
    suggestAbort?.abort();
    suggestions = [];
    if (query) {
      query = "";
      activeDepartment = "all";
      renderDepartments();
      syncBrowse();
      if (browseOpen) void loadPage(true);
      else if (gridEl) gridEl.innerHTML = "";
    }
    showListAsk(value);
    return;
  }
  searchTimer = window.setTimeout(() => void loadSuggestions(value), SUGGEST_DEBOUNCE_MS);
  window.clearTimeout(shelfTimer);
  const shelfQuery = value.trim();
  if (shelfQuery.length >= 2) {
    shelfTimer = window.setTimeout(() => {
      if (searchEl.value.trim() !== shelfQuery || askIntent(shelfQuery) !== "search") return;
      query = shelfQuery;
      activeDepartment = "all";
      renderDepartments();
      syncBrowse();
      void loadPage(true);
    }, 280);
  }
});

searchEl.addEventListener("focus", () => {
  if (document.documentElement.dataset.keyboard === "1") {
    requestAnimationFrame(() => searchEl.scrollIntoView({ block: "nearest", inline: "nearest" }));
  }
  if (!searchEl.value.trim()) showSuggestStatus("Type a product, or a list like bread, milk, eggs.");
  else if (askIntent(searchEl.value) === "list" || quietMeal(searchEl.value)) showListAsk(searchEl.value);
  else if (suggestions.length > 0 && suggestionQuery === searchEl.value.trim()) renderSuggestionRows(suggestionQuery);
});

searchEl.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!suggestPanel.hidden) {
      event.preventDefault();
      closeSuggestions();
    }
    return;
  }
  const open = !suggestPanel.hidden && !suggestionsEl.hidden && suggestions.length > 0;
  if (!open) return;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    activeSuggest = nextSuggestIndex(activeSuggest, suggestions.length, event.key);
    paintActiveSuggest();
  } else if (event.key === "Enter" && activeSuggest >= 0) {
    event.preventDefault();
    chooseSuggestion(activeSuggest);
  }
});

suggestPanel.addEventListener("mousedown", (event) => {
  event.preventDefault();
});

sortEl.addEventListener("change", () => {
  paintRefine();
  if (shelfRequested()) void loadPage(true);
});
$("filters")?.addEventListener("change", paintRefine);
$("filters").addEventListener("submit", (event) => {
  event.preventDefault();
  const changed = refineKey() !== refineSnapshot;
  openFilters(false);
  if (changed) void loadPage(true);
});
$("filters-clear").addEventListener("click", () => {
  $("filter-brand").value = "";
  $("filter-sale").checked = false;
  $("filter-budget").checked = false;
  if ($("filter-priced")) $("filter-priced").checked = false;
  if ($("filter-mine")) $("filter-mine").checked = false;
  if (sortEl) sortEl.value = "relevance";
  openFilters(false);
  void loadPage(true);
});
$("filters-open").addEventListener("click", () => openFilters(!$("filters").classList.contains("open")));
$("filters-close").addEventListener("click", () => openFilters(false));
$("filter-department")?.addEventListener("change", (event) => {
  const value = event.target instanceof HTMLSelectElement ? event.target.value : "all";
  selectDepartment(value || "all");
});
$("list-toggle").addEventListener("click", () => {
  if (window.matchMedia("(min-width: 1100px)").matches) {
    $("list-panel")?.querySelector("h2")?.focus();
    return;
  }
  openList(!listPanel.classList.contains("open"));
});
$("browse-toggle")?.addEventListener("click", () => {
  browseOpen = !browseOpen;
  if (!browseOpen && $("filters")?.classList.contains("open")) openFilters(false);
  syncBrowse();
  if (browseOpen) openBrowse();
});
$("tab-favorites")?.addEventListener("click", () => {
  closeProductDetail(false);
  openFavorites();
});
$("usuals-toggle")?.addEventListener("click", () => {
  openFavorites();
});
$("shop-zip-pill")?.addEventListener("click", () => {
  document.body.dataset.tab = "account";
  document.querySelector('#step-bar [data-tab="account"]')?.click();
});
$("shop-scan")?.addEventListener("click", () => {
  importer?.open?.("home");
  document.getElementById("import-barcode-upc")?.focus();
});
$("buy-again-rail")?.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-usual-key]") : null;
  if (!button) return;
  const key = button.getAttribute("data-usual-key");
  const row = readUsuals(localStorage).find((item) => usualKey(item) === key);
  if (!row) return;
  setBusy(button, true);
  void addOneUsual(row).finally(() => setBusy(button, false));
});
$("usuals-list")?.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-usual-key]") : null;
  if (!button) return;
  const key = button.getAttribute("data-usual-key");
  const row = readUsuals(localStorage).find((item) => usualKey(item) === key);
  if (!row) return;
  setBusy(button, true);
  void addOneUsual(row).finally(() => setBusy(button, false));
});
$("list-bar-btn").addEventListener("click", () => openTripSummary());
$("list-summary-open")?.addEventListener("click", () => openTripSummary());
$("list-close").addEventListener("click", () => openList(false));
$("list-add-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const field = $("list-add");
  const text = field instanceof HTMLInputElement ? field.value : "";
  const parts = splitListInput(text);
  if (!parts.length) return;
  if (field instanceof HTMLInputElement) field.value = "";
  void addFromPreferences(parts.join(", "), { prompt: false });
});
$("list-add")?.addEventListener("paste", (event) => {
  const clip = event.clipboardData?.getData("text") || "";
  const parts = splitListInput(clip);
  if (parts.length < 2) return;
  event.preventDefault();
  const field = $("list-add");
  if (field instanceof HTMLInputElement) field.value = "";
  void addFromPreferences(parts.join(", "), { prompt: false });
});
$("list-instore")?.addEventListener("click", () => {
  openList(false);
  showStep("shop");
});
$("connect-sheet-close")?.addEventListener("click", () => $("connect-sheet")?.close());
$("kroger-connect-sheet-btn")?.addEventListener("click", () => {
  $("connect-sheet")?.close();
  $("settings-kroger-connect")?.click();
});
$("coverage-open").addEventListener("click", openCoverage);
planBtn.addEventListener("click", () => {
  haptic();
  openList(false);
  document.body.dataset.tab = "compare";
  setBusy(planBtn, true);
  void planTrip({ trigger: planBtn });
});
$("bar-primary")?.addEventListener("click", onPrimary);
$("shop-done")?.addEventListener("click", () => {
  const view = currentTrip();
  const checks = readChecks(localStorage, tripId());
  let cleared = 0;
  for (const store of view?.stores || []) {
    for (const item of store.items || []) {
      if (item?.lineId && checks[item.lineId]) {
        writeCheck(localStorage, tripId(), item.lineId, false);
        cleared += 1;
      }
    }
  }
  if (!cleared) {
    toast("Nothing is checked.");
    return;
  }
  renderShop();
  toast(cleared === 1 ? "Cleared 1 item." : `Cleared ${cleared} items.`);
});
$("shop-status")?.addEventListener("click", onPrimary);
$("trip-summary-close")?.addEventListener("click", () => $("trip-summary")?.close());
$("store-return-no")?.addEventListener("click", (event) => {
  event.preventDefault();
  event.stopPropagation();
  dismissReturnChoice();
  tabGuard = noteTabInteraction(tabGuard);
  $("store-return")?.close();
});
$("store-return-trip")?.addEventListener("click", () => {
  $("store-return")?.close();
  showStep("plan");
});
$("cart-ready-trip")?.addEventListener("click", () => {
  $("cart-ready")?.close();
  showStep("plan");
});
$("handoff-return-back")?.addEventListener("click", () => {
  $("handoff-return")?.close();
  showStep("plan");
});
$("walmart-return-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  saveWalmartChecklist();
});
$("walmart-return-skip")?.addEventListener("click", () => {
  closeWalmartChecklist("skip");
});
$("walmart-return-dismiss")?.addEventListener("click", () => {
  closeWalmartChecklist("dismiss");
});
$("walmart-return-check")?.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeWalmartChecklist("dismiss");
});
$("walmart-return-done")?.addEventListener("click", () => {
  $("walmart-return-check")?.close();
});
$("menu-past")?.addEventListener("click", () => {
  closeDrawer();
  openPastTrips();
});
$("past-trips-close")?.addEventListener("click", () => $("past-trips")?.close());
document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.closest("#past-trips-open")) {
    openPastTrips();
    return;
  }
  if (target.closest("#past-add-selected")) {
    const ids = [...document.querySelectorAll("[data-trip-select]:checked")].map((box) => box.getAttribute("data-trip-select")).filter(Boolean);
    const trips = readPastTrips(localStorage).filter((row) => ids.includes(row.id));
    if (!trips.length) {
      toast("Select at least one trip.");
      return;
    }
    let count = 0;
    for (const trip of trips) {
      for (const line of reuseLines(trip)) {
        addProduct(customCatalogProduct(line.name), line.quantity, { quiet: true, skipAsk: true });
        count += 1;
      }
    }
    $("past-trips")?.close();
    showStep("add");
    toast(count === 1 ? "Added 1 item to your list." : `Added ${count} items to your list.`);
    return;
  }
  const compare = target.closest("[data-proof-compare]");
  if (compare) {
    void comparePastTrip(compare.getAttribute("data-proof-compare") || "");
    return;
  }
  const reuse = target.closest("[data-reuse-trip]");
  if (!reuse || reuse.closest("#trip-value")) return;
  const id = reuse.getAttribute("data-reuse-trip");
  const receipt = readPastTrips(localStorage).find((row) => row.id === id);
  if (!receipt) return;
  $("past-trips")?.close();
  reuseTrip(receipt);
});
$("store-return-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const dialog = $("store-return");
  const store = dialog?.dataset.store || "Walmart";
  try {
    dialog?.close();
  } catch {
    /* already closed */
  }
  try {
    markPurchase(store, "bought");
  } catch {
    /* the sheet is already gone */
  }
  try {
    finishCurrentTrip();
  } catch {
    toast("The trip sheet is closed. Your list is still here.");
  }
});
$("clear-trip-cancel")?.addEventListener("click", () => $("clear-trip")?.close());
$("clear-trip-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  $("clear-trip")?.close();
  clearTripItems();
});
document.addEventListener(CLEAR_TRIP_EVENT, () => openClearTrip());
document.addEventListener(COMPLETE_TRIP_EVENT, () => finishCurrentTrip());
document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.closest("[data-complete-trip]")) {
    finishCurrentTrip();
    return;
  }
  if (target.closest("[data-copy-unfound]")) {
    const text = unfoundCopyText(lastOptimize?.unavailable || []);
    if (!text) return;
    void copyText(text).then(() => toast("Unfound items copied."));
  }
});
$("brand-home")?.addEventListener("click", () => {
  closeProductDetail(false);
  goHome();
});
bindBrandPress($("brand-home"));
$("cart-ready-checked")?.addEventListener("click", () => {
  void markCheckedOut("Kroger");
});
for (const id of ["store-return", "handoff-return", "cart-ready", "walmart-return-check"]) {
  $(id)?.addEventListener("close", () => {
    armTabShield();
    syncHandoffSheetFlag();
  });
}
new MutationObserver(() => syncHomeProxy()).observe(document.body, {
  subtree: true,
  attributes: true,
  attributeFilter: ["open"],
});
window.addEventListener("scroll", () => {
  rememberReviewUserScroll();
  syncHomeProxy();
}, { passive: true });
window.addEventListener("resize", () => syncHomeProxy());
$("add-items")?.addEventListener("click", () => {
  const origin = flowStep;
  importer?.open?.("home");
  const dialog = document.getElementById("import-dialog");
  dialog?.addEventListener(
    "close",
    () => {
      if (flowStep !== origin) showStep(origin, "user");
    },
    { once: true }
  );
});
$("menu-home")?.addEventListener("click", () => {
  closeDrawer();
  closeProductDetail(false);
  showStep("add");
  window.scrollTo(0, 0);
});
$("menu-brands")?.addEventListener("click", () => {
  closeDrawer();
  profileUi?.openFavorites?.();
});
$("menu-favorites")?.addEventListener("click", () => {
  closeDrawer();
  openFavorites();
});
$("aisle-setup")?.addEventListener("click", () => openAisleSetup());
$("favorites-close")?.addEventListener("click", () => closeFavorites());
document.addEventListener("submit", (event) => {
  const form = event.target instanceof HTMLFormElement ? event.target : null;
  if (!form?.hasAttribute("data-fav-find")) return;
  event.preventDefault();
  form.querySelector("button")?.click();
});
document.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.id === "filter-priced" || target.id === "filter-mine") {
    applyClientFilters();
    const count = refineCount();
    const pill = $("refine-count");
    if (pill) {
      pill.hidden = count === 0;
      pill.textContent = String(count);
    }
  }
  const family = target.getAttribute("data-fav-family");
  if (family) saveFavoriteVariant(family, target.value);
  if (target.matches("[data-coupon-shot]")) {
    const form = target.closest("form");
    const note = form?.querySelector("[data-coupon-shot-note]");
    const file = target.files?.[0];
    if (!file || !form) {
      if (note) {
        note.hidden = false;
        note.textContent = "No screenshot was chosen.";
      }
      form?.querySelector("[data-coupon-retake]")?.removeAttribute("hidden");
      return;
    }
    if (note) {
      note.hidden = false;
      note.textContent = "Reading the coupon…";
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const data = String(reader.result || "");
      const imageBase64 = data.includes(",") ? data.split(",")[1] : "";
      if (!imageBase64) {
        if (note) note.textContent = "Couldn't read that coupon. Retake the screenshot.";
        return;
      }
      try {
        const response = await fetch(apiUrl("/api/import/coupon"), {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            imageBase64,
            mimeType: file.type || "image/jpeg",
            ...(currentCatalogZip() ? { zipCode: currentCatalogZip() } : {}),
          }),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          if (note) note.textContent = body.error || "Couldn't read that coupon. Retake the screenshot.";
          form.querySelector("[data-coupon-retake]")?.removeAttribute("hidden");
          return;
        }
        const fields = couponDraftFields(body.coupon || body);
        const live = form.isConnected ? form : document.querySelector(`form.coupon-form[data-coupon-store="${CSS.escape(form.dataset.couponStore || "")}"]`);
        const host = live instanceof HTMLFormElement ? live : form;
        const liveNote = host.querySelector("[data-coupon-shot-note]") || note;
        const formStore = String(host.dataset.couponStore || "");
        const mismatch = Boolean(fields.storeName && formStore && fields.storeName.toLowerCase() !== formStore.toLowerCase());
        host.dataset.couponHold = mismatch ? "store" : "";
        const wrap = host.closest(".coupon-form-wrap");
        if (wrap instanceof HTMLElement) wrap.hidden = false;
        host.closest(".coupon-body")?.querySelector("[data-show-coupon-form]")?.setAttribute("hidden", "");
        if (liveNote) {
          liveNote.hidden = false;
          liveNote.textContent = mismatch
            ? `Read ${fields.storeName}. This cart is ${formStore}, so this coupon is not applied here.`
            : fields.review;
        }
        if (mismatch) return;
        const line = host.querySelector("[data-coupon-line]");
        if (line instanceof HTMLSelectElement && fields.itemName) {
          const match = bestCouponLine(
            [...line.options].map((option) => ({ value: option.value, name: option.textContent || "" })),
            fields.itemName
          );
          if (match?.value) line.value = match.value;
        }
        const amount = host.querySelector("[data-coupon-amount]");
        const kind = host.querySelector("[data-coupon-kind]");
        const expires = host.querySelector("[data-coupon-expires]");
        if (amount instanceof HTMLInputElement && fields.amount) amount.value = fields.amount;
        if ((kind instanceof HTMLSelectElement || kind instanceof HTMLInputElement) && fields.kind) kind.value = fields.kind;
        if (expires instanceof HTMLInputElement && fields.expiresOn) expires.value = fields.expiresOn;
        const minQty = host.querySelector("[data-coupon-min-qty]");
        const minSpend = host.querySelector("[data-coupon-min-spend]");
        const conditions = host.querySelector("[data-coupon-conditions]");
        const source = host.querySelector("[data-coupon-source]");
        if (minQty instanceof HTMLInputElement) minQty.value = fields.minQuantity ? String(fields.minQuantity) : "";
        if (minSpend instanceof HTMLInputElement) minSpend.value = fields.minSpend ? String(fields.minSpend) : "";
        if (conditions instanceof HTMLInputElement) conditions.value = fields.conditions || "";
        if (source instanceof HTMLInputElement) source.value = "screenshot";
        const matched = line instanceof HTMLSelectElement && Boolean(line.value) && fields.amount;
        if (!matched) {
          if (liveNote) {
            liveNote.hidden = false;
            liveNote.textContent = fields.amount
              ? "Couldn't match that coupon to an item in this cart. Retake the screenshot."
              : "Couldn't read that coupon. Retake the screenshot.";
          }
          host.querySelector("[data-coupon-retake]")?.removeAttribute("hidden");
          return;
        }
        host.querySelector("[data-coupon-retake]")?.setAttribute("hidden", "");
        addOwnCoupon(host);
      } catch {
        if (note) note.textContent = "Couldn't read that coupon. Retake the screenshot.";
        form.querySelector("[data-coupon-retake]")?.removeAttribute("hidden");
      }
    };
    reader.readAsDataURL(file);
  }
});
document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.closest?.("[data-fav-find]") && target.closest("button")) {
    event.preventDefault();
    const form = target.closest("[data-fav-find]");
    const input = form?.querySelector("input");
    const family = form?.getAttribute("data-fav-find") || "";
    if (family && input) {
      const text = input.value.trim();
      saveFavoriteVariant(family, text);
      if (!text) {
        toast("Cleared that product search.");
        return;
      }
      query = text;
      if (searchEl) searchEl.value = text;
      closeFavorites();
      showStep("add", "user");
      openBrowse();
      void loadPage(true);
      toast(`Searching for “${text}”.`);
    }
    return;
  }
  if (target.id === "fav-prev" || target.id === "fav-next") {
    const steps = favoriteWizardSteps();
    if (target.id === "fav-next" && favoriteStep >= steps.length - 1) {
      closeFavorites();
      return;
    }
    favoriteStep += target.id === "fav-next" ? 1 : -1;
    paintFavorites();
    return;
  }
  const brand = target.closest("[data-fav-brand]:not([data-fav-star])");
  const flavor = target.closest("[data-fav-flavor]");
  if (brand || flavor) {
    const family = (brand || flavor).getAttribute("data-fav-family") || "";
    const profile = getUserProfile(localStorage);
    const current = profile.categoryPreferences?.[family] || {};
    if (brand) {
      const name = brand.getAttribute("data-fav-brand") || "";
      if (brand.getAttribute("data-fav-mode") === "storeBrand") {
        const on = current.mode === "storeBrand";
        saveFavoriteChoice(family, { brand: "", mode: on ? "skip" : "storeBrand", variant: current.variant || "" });
        toast(on ? "Store brand cleared." : "Store brand. Kroger or Great Value, depending on the store.");
      } else {
        const on = brand.getAttribute("aria-pressed") === "true";
        saveFavoriteChoice(family, { brand: on ? "" : name, mode: on ? "skip" : "brand", variant: current.variant || "" });
        toast(on ? "Removed from favorites" : "Marked as favorite");
      }
    } else {
      const id = flavor.getAttribute("data-fav-flavor") || "";
      const attributes = new Set(current.attributes || []);
      if (attributes.has(id)) attributes.delete(id);
      else attributes.add(id);
      const label = flavor.textContent?.trim() || id;
      const typed = String(current.variant || "").trim();
      const flavorLabels = new Set((favoriteWizardSteps().find((step) => step.id === family)?.flavors || []).map((row) => String(row.label || "").toLowerCase()));
      const typedIsChip = flavorLabels.has(typed.toLowerCase());
      const variant = attributes.has(id) ? (typed && !typedIsChip ? typed : label) : typedIsChip ? "" : typed;
      saveFavoriteChoice(family, { attributes: [...attributes], variant, brand: current.brand || "" });
      toast(attributes.has(id) ? `Saved ${label}.` : "Cleared that flavor.");
    }
    paintFavorites();
    return;
  }
  const add = target.closest("[data-fav-add]");
  if (!add) return;
  const name = add.getAttribute("data-fav-add");
  if (!name) return;
  addProduct(customCatalogProduct(name), 1, { quiet: true, skipAsk: true });
  toast(`Added ${name}.`);
});
$("menu-zip")?.addEventListener("click", () => openDrawer({ focus: "zip" }));
$("menu-new-trip")?.addEventListener("click", () => {
  closeDrawer({ keepTab: true });
  openClearTrip();
});
$("menu-settings")?.addEventListener("click", () => {
  closeDrawer();
  $("settings-open")?.click();
});
$("menu-redo")?.addEventListener("click", () => {
  closeDrawer();
  profileUi?.redo?.();
});
document.addEventListener("gg-redo-setup", () => {
  closeDrawer({ restoreFocus: false });
  profileUi?.redo?.();
});
$("refresh-prices")?.addEventListener("click", () => void refreshPrices());
$("find-stores")?.addEventListener("click", () => void findNearbyStores());
$("settings-find-stores")?.addEventListener("click", () => {
  $("settings-dialog")?.close();
  void findNearbyStores();
});
$("add-usuals")?.addEventListener("click", () => void addUsualList());
$("account-ask-skip")?.addEventListener("click", () => {
  accountAskDeclined = true;
  const next = accountAskNext;
  accountAskNext = null;
  $("account-ask")?.close();
  next?.();
});
$("account-ask-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  accountAskNext = null;
  $("account-ask")?.close();
  openSettings();
});
$("sample-btn").addEventListener("click", () => void addSample());
$("share-btn")?.addEventListener("click", () => {
  maybeAskAccount("save", () => {
    void onShareClick();
  });
});
$("share-copy")?.addEventListener("click", async () => {
  const url = $("share-link")?.textContent || "";
  if (!url) return;
  try {
    await copyText(url);
    toast("Link copied.");
  } catch {
    toast("Could not copy the link.");
  }
});
$("share-viewonly")?.addEventListener("click", () => {
  if (!shareState) return;
  void postSettings({ mode: shareState.mode === "view" ? "edit" : "view" });
});
$("share-revoke")?.addEventListener("click", () => {
  if (!window.confirm("Turn off this link? People who have it will lose access.")) return;
  void postSettings({ revoke: true });
});
$("share-own")?.addEventListener("click", () => void useOwnList());
$("display-name")?.addEventListener("change", () => {
  localStorage.setItem(NAME_KEY, readDisplayName());
});
allowSubsEl.addEventListener("change", () => {
  const top = listPanel?.scrollTop || 0;
  const y = window.scrollY || 0;
  localStorage.setItem(SUBS_KEY, allowSubsEl.checked ? "1" : "0");
  const accountSubs = $("account-allow-subs");
  if (accountSubs instanceof HTMLInputElement) accountSubs.checked = allowSubsEl.checked;
  renderEstimate();
  if (listPanel) listPanel.scrollTop = top;
  window.scrollTo(0, y);
});
listAlertsEl?.addEventListener("change", () => {
  void onListAlertsChanged();
});
listItemsEl.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.dataset.watch) {
    const entry = findListEntry(target.dataset.watch);
    if (!entry) return;
    entry.watch = nextItemWatch(Boolean(listAlertsEl?.checked), target.checked);
    saveList();
    return;
  }
  if (target.dataset.target) {
    const entry = findListEntry(target.dataset.target);
    if (!entry) return;
    entry.targetPrice = parseTargetPrice(target.value);
    saveList();
  }
});
alertsToggle?.addEventListener("click", () => {
  closeDrawer({ restoreFocus: false });
  void openAlerts(!alertsDialog?.open);
});
$("alerts-close")?.addEventListener("click", () => openAlerts(false));
alertsDialog?.addEventListener("close", () => alertsToggle?.setAttribute("aria-expanded", "false"));
$("push-btn")?.addEventListener("click", () => void enablePush());
for (const button of document.querySelectorAll(".settings-open")) {
  button.addEventListener("click", () => {
    closeDrawer({ restoreFocus: false });
    openSettings();
  });
}
$("settings-close")?.addEventListener("click", () => $("settings-dialog")?.close());
$("open-paywall")?.addEventListener("click", () => openPaywall());
$("paywall-close")?.addEventListener("click", () => $("paywall-dialog")?.close());
$("paywall-restore")?.addEventListener("click", () => void restorePurchases());
$("delete-confirm")?.addEventListener("input", () => {
  const button = $("delete-data-btn");
  const confirmEl = $("delete-confirm");
  if (button && confirmEl) button.disabled = confirmEl.value !== "DELETE";
});
$("delete-data-btn")?.addEventListener("click", () => void deleteMyData());
$("sign-in-apple")?.addEventListener("click", () => void signInWithApple());
$("sign-in-google")?.addEventListener("click", () => void signInWithGoogle());
$("sign-out")?.addEventListener("click", () => void signOut());
$("magic-link-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  void sendMagicLink();
});
zipEl.addEventListener("change", () => {
  const zip = normalizeZip(zipEl.value);
  const applied = applyZip(zip, { reload: false });
  if (!applied.ok) {
    if (applied.reason === "out") toast(applied.message, 5200);
    return;
  }
  paintStorePicker();
  showZipStatus(`Using ${zipPlaceLabel(zip) || zip.slice(0, 5)}.`);
  if (shelfRequested()) void loadPage(true);
});
zipEl.addEventListener("input", paintZipPlace);
$("app-drawer")?.addEventListener("change", (event) => {
  const box = event.target;
  if (!(box instanceof HTMLInputElement) || !box.dataset.shopStore) return;
  saveStorePicker();
});
$("theme-seg")?.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-theme-choice]") : null;
  if (!(button instanceof HTMLElement)) return;
  applyTheme(button.getAttribute("data-theme-choice") || "system");
});
$("account-zip-jump")?.addEventListener("click", () => {
  $("zip")?.focus();
});
$("account-kroger-connect")?.addEventListener("click", () => {
  $("settings-kroger-connect")?.click();
});
$("account-open-list")?.addEventListener("click", () => {
  document.querySelector('#step-bar [data-tab="list"]')?.click();
});
$("account-share-list")?.addEventListener("click", () => {
  document.querySelector('#step-bar [data-tab="list"]')?.click();
  const extras = $("list-trip-extras");
  if (extras instanceof HTMLDetailsElement) extras.open = true;
  const share = $("share-btn");
  share?.scrollIntoView({ block: "center" });
  share?.focus();
});
$("account-allow-subs")?.addEventListener("change", () => {
  const box = $("account-allow-subs");
  if (!(box instanceof HTMLInputElement) || !allowSubsEl) return;
  allowSubsEl.checked = box.checked;
  allowSubsEl.dispatchEvent(new Event("change"));
});

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (parseThemeChoice(document.documentElement.dataset.theme) === "system") applyTheme("system");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
    event.preventDefault();
    searchEl.focus();
    return;
  }
  if (event.key === "Escape" && $("filters")?.classList.contains("open") && !document.querySelector("dialog[open]")) {
    event.preventDefault();
    openFilters(false);
    $("filters-open")?.focus();
    return;
  }
  const drawer = $("app-drawer");
  const open = drawer?.classList.contains("is-open");
  if (!open) return;
  if (event.key === "Escape") {
    if (document.querySelector("dialog[open]")) return;
    event.preventDefault();
    closeDrawer();
    return;
  }
  if (event.key !== "Tab") return;
  const next = nextTrapTarget(drawerFocusIds(), document.activeElement?.id, event.shiftKey);
  if (!next) return;
  event.preventDefault();
  document.getElementById(next)?.focus();
});

$("menu-open")?.addEventListener("click", () => {
  if ($("app-drawer")?.classList.contains("is-open")) closeDrawer();
  else openDrawer();
});
$("drawer-close")?.addEventListener("click", () => closeDrawer());
$("drawer-scrim")?.addEventListener("click", () => closeDrawer());
let drawerScrollLock = 0;
document.addEventListener(
  "pointerdown",
  () => {
    if (document.body.dataset.drawer === "open") drawerScrollLock = window.scrollY;
  },
  true
);
document.addEventListener(
  "pointermove",
  (event) => {
    if (document.body.dataset.drawer !== "open" || !event.buttons) return;
    if (event.cancelable) event.preventDefault();
    if (window.scrollY !== drawerScrollLock) window.scrollTo(0, drawerScrollLock);
  },
  { passive: false }
);

let drawerSwipeStart = null;
$("app-drawer")?.addEventListener(
  "touchstart",
  (event) => {
    drawerSwipeStart = event.touches[0]?.clientX ?? null;
  },
  { passive: true }
);
$("app-drawer")?.addEventListener("touchend", (event) => {
  const end = event.changedTouches[0]?.clientX;
  if (drawerSwipeStart != null && swipeClosesDrawer(drawerSwipeStart, end)) closeDrawer();
  drawerSwipeStart = null;
});
window.addEventListener("resize", syncDrawerMode);

const observer = new IntersectionObserver((entries) => {
  if (entries.some((entry) => entry.isIntersecting)) void loadPage(false);
});
observer.observe(sentinelEl);

function paintAlertBadge() {
  const badge = $("alerts-badge");
  const dot = $("menu-badge");
  const menu = $("menu-open");
  if (badge && alertsToggle) {
    if (unreadAlerts > 0) {
      badge.hidden = false;
      badge.textContent = unreadAlerts > 9 ? "9+" : String(unreadAlerts);
      alertsToggle.setAttribute("aria-label", `Price alerts, ${unreadAlerts} new`);
    } else {
      badge.hidden = true;
      badge.textContent = "0";
      alertsToggle.setAttribute("aria-label", "Price alerts");
    }
  }
  if (dot) dot.hidden = unreadAlerts <= 0;
  if (menu) menu.setAttribute("aria-label", unreadAlerts > 0 ? "Menu, new price alerts" : "Menu");
}

function drawerFocusIds() {
  const drawer = $("app-drawer");
  if (!drawer) return [];
  return [...drawer.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])")]
    .filter((el) => el.getClientRects().length > 0)
    .map((el) => {
      if (!el.id) el.id = `drawer-focus-${Math.random().toString(36).slice(2, 8)}`;
      return el.id;
    });
}

function syncDrawerMode() {
  const drawer = $("app-drawer");
  const scrim = $("drawer-scrim");
  const menu = $("menu-open");
  if (!drawer) return;
  const wide = window.matchMedia("(min-width: 1100px)").matches;
  const toggle = $("list-toggle");
  if (listPanel) {
    if (wide) {
      listPanel.classList.add("open");
      listPanel.dataset.wide = "1";
      toggle?.setAttribute("aria-expanded", "true");
    } else if (listPanel.dataset.wide === "1") {
      listPanel.classList.remove("open");
      delete listPanel.dataset.wide;
      toggle?.setAttribute("aria-expanded", "false");
    }
  }
  const open = drawer.classList.contains("is-open");
  const lockPage = open && !wide;
  document.body.dataset.drawer = lockPage ? "open" : "";
  document.documentElement.dataset.drawer = lockPage ? "open" : "";
  drawer.setAttribute("aria-hidden", open ? "false" : "true");
  if (open) drawer.removeAttribute("inert");
  else drawer.setAttribute("inert", "");
  if (scrim) scrim.hidden = !open;
  menu?.setAttribute("aria-expanded", open ? "true" : "false");
}

function openDrawer(options = {}) {
  const drawer = $("app-drawer");
  if (!drawer) return;
  drawer.classList.add("is-open");
  syncDrawerMode();
  const target = options.focus === "stores" ? $("store-picker") : options.focus === "zip" ? zipEl : $("drawer-title");
  if (options.focus === "stores") $("store-picker")?.scrollIntoView({ block: "nearest" });
  if (target) {
    target.focus();
  }
}

document.addEventListener("pointerdown", (event) => {
  const row = event.target instanceof Element ? event.target.closest("[data-swipe='1']") : null;
  if (!(row instanceof HTMLElement) || (event.target instanceof Element && event.target.closest("button, a, input"))) return;
  const startX = event.clientX;
  const startY = event.clientY;
  let dragging = false;
  const onMove = (move) => {
    const dx = move.clientX - startX;
    const dy = move.clientY - startY;
    if (!dragging && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return;
    if (dx > -8) return;
    dragging = true;
    if (move.cancelable) move.preventDefault();
    row.style.transform = `translateX(${Math.max(dx, -140)}px)`;
  };
  const onUp = (up) => {
    const dx = up.clientX - startX;
    row.style.transform = "";
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (dragging && dx < -72) row.querySelector("[data-missing-remove]")?.click();
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
});
document.addEventListener(
  "touchmove",
  (event) => {
    if (document.body.dataset.drawer !== "open") return;
    const drawer = document.getElementById("app-drawer");
    if (drawer && event.target instanceof Node && drawer.contains(event.target)) return;
    event.preventDefault();
  },
  { passive: false }
);
document.addEventListener(
  "touchcancel",
  () => {
    if (document.body.dataset.drawer !== "open") return;
    const drawer = document.getElementById("app-drawer");
    if (drawer) drawer.style.touchAction = "pan-y";
  },
  { passive: true }
);

function closeDrawer(options = {}) {
  const drawer = $("app-drawer");
  if (!drawer) return;
  const wasOpen = drawer.classList.contains("is-open");
  drawer.classList.remove("is-open");
  if (!options.keepTab && document.body.dataset.tab === "account") document.body.dataset.tab = flowStep === "plan" ? "compare" : "shop";
  syncDrawerMode();
  if (wasOpen && options.restoreFocus !== false) {
    const accountTab = document.querySelector('#step-bar [data-tab="account"]');
    (accountTab || $("menu-open"))?.focus({ preventScroll: true });
  }
}

function focusZipField() {
  openDrawer({ focus: "zip" });
}

function paintAlertList() {
  if (!alertsListEl || !alertsEmptyEl) return;
  if (alertsLoadError && priceAlerts.length === 0) {
    alertsEmptyEl.hidden = false;
    const state = emptyState(alertsLoadError);
    state.actionId = "retry-alerts";
    fillEmpty(alertsEmptyEl, state, "alert");
    alertsListEl.innerHTML = "";
    return;
  }
  alertsEmptyEl.hidden = priceAlerts.length > 0;
  if (priceAlerts.length === 0) {
    fillEmpty(
      alertsEmptyEl,
      alertsEmptyChoice({
        billing: billingStatus,
        alertsOn: Boolean(listAlertsEl?.checked),
        push: alertsPushOn,
      })
    );
  }
  alertsListEl.innerHTML = priceAlerts
    .map((alert) => {
      const target = alert.hitTarget ? `<p class="muted">Under your target</p>` : "";
      return `<li class="alert-row">
        <div>
          <strong>${escapeHtml(alert.itemName)}</strong>
          <p class="muted">${escapeHtml(alert.storeName)}</p>
          ${target}
        </div>
        <div class="alert-prices">
          <p><span class="muted">Old</span> ${money(alert.oldPrice)}</p>
          <p><span class="muted">New</span> <strong>${money(alert.newPrice)}</strong></p>
          <p class="savings-badge">Save ${money(alert.savings)}</p>
        </div>
      </li>`;
    })
    .join("");
}

async function refreshAlerts() {
  try {
    const response = await apiFetch(`/api/price-alerts?deviceId=${encodeURIComponent(deviceId())}`);
    if (!response.ok) throw new Error(`Alerts failed (${response.status})`);
    const body = await response.json();
    priceAlerts = Array.isArray(body.alerts) ? body.alerts : [];
    unreadAlerts = Number(body.unread) || 0;
    alertsLoadError = "";
    paintAlertBadge();
    if (alertsDialog?.open) paintAlertList();
  } catch (error) {
    const kind = networkKind(error, navigator.onLine);
    if (kind) alertsLoadError = kind;
    else if (priceAlerts.length === 0) alertsLoadError = "network";
    paintAlertBadge();
    if (alertsDialog?.open) paintAlertList();
  }
}

async function openAlerts(show) {
  if (!alertsDialog || !alertsToggle) return;
  alertsToggle.setAttribute("aria-expanded", show ? "true" : "false");
  if (!show) {
    if (alertsDialog.open) alertsDialog.close();
    return;
  }
  await refreshAlerts();
  paintAlertList();
  if (!alertsDialog.open) alertsDialog.showModal();
  const unseen = priceAlerts.filter((alert) => !alert.seen).map((alert) => alert.id);
  if (unseen.length === 0) return;
  try {
    await apiFetch("/api/price-alerts/seen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: deviceId(), ids: unseen }),
    });
    priceAlerts = priceAlerts.map((alert) => ({ ...alert, seen: true }));
    unreadAlerts = 0;
    paintAlertBadge();
  } catch {
    /* the badge clears the next time the panel opens */
  }
}

function urlBase64ToUint8Array(value) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) output[index] = raw.charCodeAt(index);
  return output;
}

function applyAlertDelivery(status) {
  const state = alertDeliveryState(status);
  alertsPushOn = Boolean(state.visible);
  const block = $("list-alert-block");
  const panel = document.querySelector(".list-panel");
  if (block) block.hidden = !state.visible;
  if (panel) panel.dataset.alerts = state.visible ? "on" : "off";
  const benefit = $("list-alerts-benefit");
  if (benefit) benefit.textContent = state.visible ? state.copy : "";
  if (!listAlertsEl) return;
  listAlertsEl.disabled = !state.visible;
  if (!state.visible && listAlertsEl.checked) {
    listAlertsEl.checked = false;
    localStorage.setItem(ALERTS_KEY, "0");
    if (listReady) saveList();
  }
}

async function onListAlertsChanged() {
  if (!listAlertsEl || listAlertsEl.disabled) return;
  if (listAlertsEl.checked) {
    await enablePush();
    const granted = typeof Notification !== "undefined" && Notification.permission === "granted";
    if (!granted && localStorage.getItem(PUSH_KEY) !== "1") listAlertsEl.checked = false;
  }
  localStorage.setItem(ALERTS_KEY, listAlertsEl.checked ? "1" : "0");
  renderListRows();
  saveList();
}

async function loadPushStatus() {
  const row = $("push-row");
  try {
    const response = await fetch(apiUrl("/api/price-alerts/status"), { cache: "no-store" });
    if (!response.ok) {
      applyAlertDelivery(null);
      if (row) row.hidden = true;
      return;
    }
    const body = await response.json();
    pushPublicKey = body.webPush?.publicKey || "";
    applyAlertDelivery(body);
    if (row) row.hidden = !body.webPush?.enabled;
    const button = $("push-btn");
    if (button && localStorage.getItem(PUSH_KEY) === "1") button.textContent = "Notifications on";
  } catch {
    applyAlertDelivery(null);
    if (row) row.hidden = true;
  }
}

document.addEventListener("gg-beta-unlocked", () => {
  void loadPushStatus();
});

async function enablePush() {
  const note = $("push-note");
  const button = $("push-btn");
  if (!pushPublicKey || !("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") {
    if (note) note.textContent = "This browser cannot receive notifications. Alerts still show in this panel.";
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    if (note) note.textContent = "Notifications stay off until you allow them. Alerts still show in this panel.";
    return;
  }
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(pushPublicKey),
    });
    const json = subscription.toJSON();
    const response = await apiFetch("/api/price-alerts/push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: deviceId(), subscription: json }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Could not save this device.");
    localStorage.setItem(PUSH_KEY, "1");
    if (button) button.textContent = "Notifications on";
    if (note) note.textContent = "This browser will get a notification when a price drops.";
  } catch (error) {
    if (note) note.textContent = error instanceof Error ? error.message : "Could not turn on notifications.";
  }
}

function clearLocalShopperData() {
  const keys = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key && key.startsWith("gg-")) keys.push(key);
  }
  for (const key of keys) localStorage.removeItem(key);
}

async function unsubscribeLocalPush() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const subscription = await registration?.pushManager?.getSubscription();
    if (subscription) await subscription.unsubscribe();
  } catch {
    /* the server still drops the stored subscription */
  }
}

function openSettings() {
  const dialog = $("settings-dialog");
  const confirmEl = $("delete-confirm");
  const errorEl = $("delete-error");
  const button = $("delete-data-btn");
  if (confirmEl) confirmEl.value = "";
  if (errorEl) {
    errorEl.hidden = true;
    errorEl.textContent = "";
  }
  if (button) button.disabled = true;
  if (dialog && !dialog.open) dialog.showModal();
  confirmEl?.focus();
  void loadBilling();
}

async function dropKrogerInSystemBrowser() {
  if (!isNative()) return;
  const url = apiUrl("/api/kroger/logout");
  const browser = window.Capacitor?.Plugins?.Browser;
  try {
    if (browser?.open) await browser.open({ url });
    else window.open(url, "_blank", "noopener");
  } catch {
    /* this device's server data is already gone */
  }
}

async function deleteMyData() {
  const button = $("delete-data-btn");
  const errorEl = $("delete-error");
  const confirmEl = $("delete-confirm");
  if (!confirmEl || confirmEl.value !== "DELETE") return;
  deletingData = true;
  window.clearTimeout(watchTimer);
  stopSync();
  if (button) button.disabled = true;
  if (errorEl) errorEl.hidden = true;
  const device = deviceId();
  const owned = readOwned();
  const lists = owned?.shareToken && owned?.ownerToken ? [{ shareToken: owned.shareToken, ownerToken: owned.ownerToken }] : [];
  try {
    await unsubscribeLocalPush();
    const response = await fetch(apiUrl("/api/me/data"), {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(readSessionToken() ? { Authorization: `Bearer ${readSessionToken()}` } : {}),
      },
      credentials: apiOrigin() ? "omit" : "include",
      body: JSON.stringify({ deviceId: device, lists }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Could not delete your data.");
    clearLocalShopperData();
    await dropKrogerInSystemBrowser();
    if (window.location.pathname === "/" && !window.location.search && !window.location.hash) {
      window.location.reload();
    } else {
      window.location.replace("/");
    }
  } catch (error) {
    deletingData = false;
    if (shareState?.shareToken) startSync();
    if (errorEl) {
      errorEl.hidden = false;
      errorEl.textContent = error instanceof Error ? error.message : "Could not delete your data.";
    }
    if (button) button.disabled = confirmEl.value !== "DELETE";
  }
}

function readRemoved() {
  const rows = readStoredJson(REMOVED_KEY);
  return Array.isArray(rows) ? rows.filter((row) => row && typeof row.id === "string") : [];
}

function noteRemoved(id, writtenAt) {
  const rows = readRemoved().filter((row) => row.id !== id);
  rows.push({ id, writtenAt: Number(writtenAt) || Date.now() });
  localStorage.setItem(REMOVED_KEY, JSON.stringify(rows.slice(-100)));
}

function personalListPayload() {
  const source = shareState?.shareToken ? readStoredJson(PERSONAL_KEY) : null;
  const items = Array.isArray(source)
    ? source
    : [...list.values()].map((entry) => ({
        id: entry.product.id,
        itemId: entry.itemId || entry.product.id,
        name: listItemTitle(entry.product).title,
        brand: entry.product.brand || "",
        sizeLabel: listItemTitle(entry.product).detail || entry.product.sizeLabel || "",
        quantity: entry.quantity,
        checked: Boolean(entry.checked),
        addedBy: entry.addedBy,
        checkedBy: entry.checkedBy,
        writtenAt: entry.writtenAt || 0,
        baselinePrice: entry.baselinePrice,
        baselineStore: entry.baselineStore || "",
        watch: entry.watch || "inherit",
        targetPrice: entry.targetPrice ?? null,
      }));
  return {
    listId: savedListId(),
    listName: "My list",
    zip: ZIP_PATTERN.test(normalizeZip(zipEl.value)) ? normalizeZip(zipEl.value).slice(0, 5) : "",
    alertsEnabled: Boolean(listAlertsEl?.checked),
    items: items.filter((item) => item?.id && item?.name).slice(0, 100),
    removed: shareState?.shareToken ? [] : readRemoved(),
    baseRevision: listRevision || null,
    coupons: readCoupons(localStorage),
    starterBook: lists().payload(),
    ...(profileIsStored(localStorage) ? { tasteProfile: getUserProfile(localStorage) } : {}),
    pastTrips: readPastTrips(localStorage),
  };
}

function authReturnTo() {
  if (!isNative()) return "/";
  return `${window.location.origin}/`;
}

function setAuthMessage(text) {
  const el = $("auth-message");
  if (!el) return;
  el.hidden = !text;
  el.textContent = text || "";
}

function paintAccount() {
  const signedIn = $("account-signed-in");
  const signedOut = $("account-signed-out");
  const who = $("account-who");
  const apple = $("sign-in-apple");
  const google = $("sign-in-google");
  const email = $("magic-link-form");
  if (apple) apple.hidden = !authStatus?.providers?.apple?.enabled;
  if (google) google.hidden = !authStatus?.providers?.google?.enabled;
  if (email) email.hidden = !authStatus?.providers?.email?.enabled;
  if (accountState) {
    if (signedOut) signedOut.hidden = true;
    if (signedIn) signedIn.hidden = false;
    const label = accountState.displayName || accountState.email || "Signed in";
    if (who) who.textContent = `Signed in as ${label}. This list and your alerts sync to your other devices.`;
  } else {
    if (signedIn) signedIn.hidden = true;
    if (signedOut) signedOut.hidden = false;
  }
}

function applyAccountRows(items) {
  if (readCompletedAt(localStorage)) return;
  const incoming = (items ?? []).filter((row) => row?.name);
  if (!incoming.length && list.size > 0) return;
  applyingAccount = true;
  list.clear();
  for (const row of incoming) rememberLocalRow(row);
  localStorage.removeItem(REMOVED_KEY);
  renderEstimate();
  renderListRows();
  saveList();
  applyingAccount = false;
}

function scheduleAccountSync() {
  if (applyingAccount || !accountState || shareState?.shareToken || !listReady) return;
  window.clearTimeout(listSyncTimer);
  listSyncTimer = window.setTimeout(() => void pushAccountList(), 500);
}

async function pushAccountList() {
  if (!accountState || shareState?.shareToken || applyingAccount) return;
  try {
    const response = await apiFetch("/api/me/list", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(personalListPayload()),
    });
    if (!response.ok) return;
    const body = await response.json();
    if (body.list?.revision) {
      listRevision = body.list.revision;
      localStorage.setItem(REVISION_KEY, String(listRevision));
    }
    if (body.list?.listId) localStorage.setItem(LIST_ID_KEY, body.list.listId);
    if (Array.isArray(body.list?.coupons)) writeCoupons(localStorage, body.list.coupons);
    if (body.list?.starterBook) lists().applyServer(body.list.starterBook);
    if (body.list?.tasteProfile) saveUserProfile(localStorage, mergeProfiles(getUserProfile(localStorage), body.list.tasteProfile));
    if (Array.isArray(body.list?.pastTrips)) {
      const merged = mergePastTrips(readPastTrips(localStorage), body.list.pastTrips);
      localStorage.setItem("gg-past-trips", JSON.stringify(merged));
      paintPastTrips();
    }
    localStorage.removeItem(REMOVED_KEY);
  } catch {
    /* the list stays on this device and tries again on the next edit */
  }
}

function rememberServerList(server) {
  if (!server) return;
  if (Array.isArray(server.coupons)) writeCoupons(localStorage, server.coupons);
  listRevision = server.revision || listRevision;
  if (server.revision) localStorage.setItem(REVISION_KEY, String(server.revision));
  if (server.listId) localStorage.setItem(LIST_ID_KEY, server.listId);
  if (server.starterBook) lists().applyServer(server.starterBook);
  if (server.tasteProfile) {
    saveUserProfile(localStorage, mergeProfiles(getUserProfile(localStorage), server.tasteProfile));
    paintUsuals();
  }
  if (Array.isArray(server.pastTrips)) {
    const merged = mergePastTrips(readPastTrips(localStorage), server.pastTrips);
    localStorage.setItem("gg-past-trips", JSON.stringify(merged));
    paintPastTrips();
  }
  if (server.alertsEnabled && listAlertsEl) {
    listAlertsEl.checked = true;
    localStorage.setItem(ALERTS_KEY, "1");
  }
}

async function syncAccountList() {
  if (!accountState || shareState?.shareToken) return;
  try {
    if (!listRevision) {
      const response = await apiFetch("/api/me/list", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...personalListPayload(), baseRevision: null }),
      });
      if (!response.ok) return;
      const body = await response.json();
      rememberServerList(body.list);
      applyAccountRows(body.list?.items ?? []);
      return;
    }
    const response = await apiFetch("/api/me/list");
    if (!response.ok) return;
    const body = await response.json();
    const server = body.list;
    if (!server) {
      if (list.size) await pushAccountList();
      return;
    }
    if (server.revision > listRevision) {
      rememberServerList(server);
      applyAccountRows(server.items);
      return;
    }
    if (list.size) await pushAccountList();
  } catch {
    /* guest data on this device is unchanged */
  }
}

async function mergeThisDevice() {
  if (!readSessionToken()) return;
  const owned = readOwned();
  await apiFetch("/api/auth/merge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      deviceId: deviceId(),
      lists: owned?.shareToken && owned?.ownerToken ? [{ shareToken: owned.shareToken, ownerToken: owned.ownerToken }] : [],
      list: personalListPayload(),
    }),
  });
}

let billingStatus = null;
let purchasesConfigured = false;

function paywallError(text) {
  const el = $("paywall-error");
  if (!el) return;
  el.hidden = !text;
  el.textContent = text || "";
}

function paintPlan() {
  const status = $("plan-status");
  if (!status || !billingStatus) return;
  const accountPlan = $("account-plan-status");
  if (!billingStatus.enforced) {
    status.textContent = "Subscriptions are not turned on yet, so every feature stays available.";
    if (accountPlan) accountPlan.textContent = status.textContent;
    return;
  }
  if (billingStatus.pro) {
    status.textContent = "Grocery Gitter Pro is active on this account.";
    if (accountPlan) accountPlan.textContent = status.textContent;
    return;
  }
  const split = billingStatus.limits?.multiStore !== false;
  const carts = billingStatus.limits?.cartHandoffs !== false;
  status.textContent =
    split && carts
      ? "The multi-store split, cart handoffs, and one shared list are free. Coupon links stay free. Pro adds price alerts, unlimited shared lists, and typing in a coupon you already have."
      : "One store and one shared list are free. Coupon links stay free. Pro adds the multi-store split, price alerts, unlimited shared lists, cart handoffs, and typing in a coupon you already have.";
  if (accountPlan) accountPlan.textContent = status.textContent;
}

function paintPaywall() {
  const note = $("paywall-note");
  const restore = $("paywall-restore");
  const manage = $("paywall-manage");
  const terms = $("paywall-terms");
  const privacy = $("paywall-privacy");
  const view = paywallView({
    status: billingStatus,
    platform: platformOf(window.Capacitor),
    signedIn: Boolean(accountState?.id || readSessionToken()),
  });
  if (terms) terms.href = view.terms;
  if (privacy) privacy.href = view.privacy;
  if (manage) {
    manage.hidden = !view.manageUrl;
    if (view.manageUrl) manage.href = view.manageUrl;
  }
  if (restore) restore.hidden = !view.native;
  const lines = [];
  if (!view.enforced) lines.push("Subscriptions are not turned on yet, so every feature stays available.");
  if (view.showWebNote) lines.push(view.webNote);
  if (view.needsSignIn) lines.push("Sign in from Settings, then subscribe.");
  if (view.unconfigured) lines.push("Subscriptions are not configured in this build yet.");
  if (view.pro) lines.push("Grocery Gitter Pro is active on this account.");
  if (note) note.textContent = lines.join(" ");
  return view;
}

async function loadBilling() {
  try {
    const response = await apiFetch("/api/billing/status");
    if (!response.ok) return;
    billingStatus = await response.json();
    paintPlan();
  } catch {
    /* the trip still works; Settings can try again */
  }
}

function purchasesPlugin() {
  return window.Capacitor?.Plugins?.Purchases || null;
}

async function configurePurchases(view) {
  const plugin = purchasesPlugin();
  if (!plugin?.configure || !view.canPurchase) return null;
  const appUserID = accountState?.id;
  if (!appUserID) return null;
  const apiKey = sdkKeyFor(billingStatus, view.native ? platformOf(window.Capacitor) : "web");
  if (!purchasesConfigured) {
    await plugin.configure({ apiKey, appUserID });
    purchasesConfigured = true;
  } else if (plugin.logIn) {
    await plugin.logIn({ appUserID });
  }
  return plugin;
}

async function refreshEntitlement() {
  const response = await apiFetch("/api/billing/refresh", { method: "POST" });
  if (!response.ok) return;
  await loadBilling();
  paintPaywall();
}

async function loadOfferings() {
  const view = paintPaywall();
  const box = $("paywall-packages");
  if (!box) return;
  box.innerHTML = "";
  if (!view.canPurchase) return;
  paywallError("");
  try {
    const plugin = await configurePurchases(view);
    if (!plugin?.getOfferings) {
      paywallError("Subscriptions are available in the iOS and Android apps.");
      return;
    }
    const offerings = await plugin.getOfferings();
    const choices = packageChoices(offerings);
    if (!choices.length) {
      paywallError("No subscription is available yet.");
      return;
    }
    for (const choice of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ghost";
      button.textContent = choice.price ? `${choice.title} · ${choice.price}` : choice.title;
      button.addEventListener("click", () => void purchasePackage(plugin, choice.raw));
      box.appendChild(button);
    }
  } catch (error) {
    paywallError(error instanceof Error ? error.message : "Could not load subscriptions.");
  }
}

async function purchasePackage(plugin, aPackage) {
  paywallError("");
  try {
    await plugin.purchasePackage({ aPackage });
    await refreshEntitlement();
    toast("Grocery Gitter Pro is active.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "The purchase did not finish.";
    if (!/cancel/i.test(message)) paywallError(message);
  }
}

async function restorePurchases() {
  const view = paintPaywall();
  if (!view.canPurchase) {
    paywallError(view.showWebNote ? view.webNote : "Sign in from Settings, then restore purchases.");
    return;
  }
  paywallError("");
  try {
    const plugin = await configurePurchases(view);
    if (!plugin?.restorePurchases) {
      paywallError("Subscriptions are available in the iOS and Android apps.");
      return;
    }
    await plugin.restorePurchases();
    await refreshEntitlement();
    toast(billingStatus?.pro ? "Purchases restored." : "No active subscription was found.");
  } catch (error) {
    paywallError(error instanceof Error ? error.message : "Could not restore purchases.");
  }
}

function openPaywall() {
  const dialog = $("paywall-dialog");
  paintPaywall();
  if (dialog && !dialog.open) dialog.showModal();
  void loadOfferings();
}

async function loadAccount() {
  const box = $("account-box");
  try {
    const statusResponse = await apiFetch("/api/auth/status");
    if (!statusResponse.ok) return;
    authStatus = await statusResponse.json();
    if (!authStatus?.enabled) {
      if (box) box.hidden = true;
      return;
    }
    if (box) box.hidden = false;
    const meResponse = await apiFetch("/api/auth/me");
    const me = await meResponse.json().catch(() => ({}));
    accountState = me.account || null;
    paintAccount();
    if (accountState && (arrivedWithSession || localStorage.getItem("gg-merged") !== accountState.id)) {
      await mergeThisDevice();
      localStorage.setItem("gg-merged", accountState.id);
    }
    arrivedWithSession = false;
    if (accountState) await syncAccountList();
  } catch {
    if (box) box.hidden = true;
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load sign-in."));
    document.head.appendChild(script);
  });
}

async function finishIdentity(path, extra) {
  setAuthMessage("");
  const owned = readOwned();
  const response = await apiFetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...extra,
      deviceId: deviceId(),
      lists: owned?.shareToken && owned?.ownerToken ? [{ shareToken: owned.shareToken, ownerToken: owned.ownerToken }] : [],
      list: personalListPayload(),
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Could not sign in.");
  if (body.token) localStorage.setItem(SESSION_KEY, body.token);
  accountState = body.account || null;
  paintAccount();
  await syncAccountList();
  setAuthMessage("Signed in.");
}

async function signInWithApple() {
  setAuthMessage("");
  try {
    const plugin = window.Capacitor?.Plugins?.SignInWithApple;
    if (isNative() && plugin?.authorize) {
      const result = await plugin.authorize({
        clientId: authStatus?.providers?.apple?.clientId,
        redirectURI: `${apiOrigin() || window.location.origin}/api/auth/apple/callback`,
        scopes: "email name",
      });
      const identityToken = result?.response?.identityToken || result?.identityToken;
      const given = result?.response?.givenName || result?.givenName || "";
      const family = result?.response?.familyName || result?.familyName || "";
      if (identityToken) {
        await finishIdentity("/api/auth/apple", {
          identityToken,
          displayName: [given, family].filter(Boolean).join(" "),
        });
        return;
      }
    }
    if (!isNative() && authStatus?.providers?.apple?.clientId) {
      await loadScript("https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js");
      window.AppleID.auth.init({
        clientId: authStatus.providers.apple.clientId,
        scope: "name email",
        redirectURI: `${window.location.origin}/api/auth/apple/callback`,
        usePopup: true,
      });
      const result = await window.AppleID.auth.signIn();
      const name = [result?.user?.name?.firstName, result?.user?.name?.lastName].filter(Boolean).join(" ");
      await finishIdentity("/api/auth/apple", { identityToken: result.authorization.id_token, displayName: name });
      return;
    }
    const params = new URLSearchParams({ return: authReturnTo(), deviceId: deviceId() });
    window.location.assign(apiUrl(`/api/auth/apple/start?${params.toString()}`));
  } catch (error) {
    if (error?.error === "popup_closed_by_user") return;
    setAuthMessage(error instanceof Error ? error.message : "Could not sign in with Apple.");
  }
}

async function signInWithGoogle() {
  setAuthMessage("");
  try {
    const plugin = window.Capacitor?.Plugins?.GoogleAuth;
    if (isNative() && plugin?.signIn) {
      const result = await plugin.signIn();
      const idToken = result?.authentication?.idToken || result?.idToken;
      if (idToken) {
        await finishIdentity("/api/auth/google", { idToken, displayName: result?.displayName || result?.name });
        return;
      }
    }
    if (authStatus?.providers?.google?.redirect) {
      const params = new URLSearchParams({ return: authReturnTo(), deviceId: deviceId() });
      window.location.assign(apiUrl(`/api/auth/google/start?${params.toString()}`));
      return;
    }
    const clientId = authStatus?.providers?.google?.clientId;
    if (!clientId) throw new Error("Google sign-in is not configured.");
    await loadScript("https://accounts.google.com/gsi/client");
    await new Promise((resolve, reject) => {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          finishIdentity("/api/auth/google", { idToken: response.credential })
            .then(resolve)
            .catch(reject);
        },
      });
      window.google.accounts.id.prompt((notification) => {
        if (notification?.isNotDisplayed?.() || notification?.isSkippedMoment?.()) {
          reject(new Error("Google sign-in did not open. Try again."));
        }
      });
    });
  } catch (error) {
    setAuthMessage(error instanceof Error ? error.message : "Could not sign in with Google.");
  }
}

async function sendMagicLink() {
  setAuthMessage("");
  const email = $("magic-email")?.value?.trim() || "";
  try {
    const response = await apiFetch("/api/auth/email/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, return: "/" }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Could not send the email.");
    setAuthMessage(
      isNative()
        ? "Check your email. The link opens Grocery Gitter in the browser and expires in 20 minutes."
        : "Check your email for a sign-in link. It expires in 20 minutes."
    );
  } catch (error) {
    setAuthMessage(error instanceof Error ? error.message : "Could not send the email.");
  }
}

async function signOut() {
  try {
    await apiFetch("/api/auth/logout", { method: "POST" });
  } catch {
    /* the token on this device is still dropped */
  }
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem("gg-merged");
  accountState = null;
  paintAccount();
  setAuthMessage("Signed out. This device can keep shopping without an account.");
}

function adoptSessionFromUrl() {
  const token = sessionFromSearch(window.location.search);
  if (!token) return;
  localStorage.setItem(SESSION_KEY, token);
  arrivedWithSession = true;
  const next = pathWithoutSession(window.location.pathname, window.location.search);
  history.replaceState({}, "", next);
}

function haptic() {
  const plugins = window.Capacitor?.Plugins;
  void lightTap({
    haptics: plugins?.Haptics,
    vibrate: typeof navigator !== "undefined" && typeof navigator.vibrate === "function" ? (ms) => navigator.vibrate(ms) : undefined,
  });
}

async function engageWake() {
  if (wakeLock?.active) return;
  const request = typeof navigator !== "undefined" && navigator.wakeLock?.request ? (type) => navigator.wakeLock.request(type) : undefined;
  wakeLock = await keepAwake({ requestWakeLock: request });
}

async function releaseWake() {
  if (wakeLock) await wakeLock.release();
  wakeLock = null;
}

function syncStepVisibility() {
  const start = $("start-here");
  const shop = $("shop");
  const add = flowStep === "add";
  if (gridEl) gridEl.hidden = !add;
  if (sentinelEl) sentinelEl.hidden = !add;
  if (start) start.hidden = !add;
  const showMore = $("show-more");
  if (showMore && !add) showMore.hidden = true;
  if (tripEl) tripEl.hidden = flowStep !== "plan";
  if (shop) shop.hidden = flowStep !== "shop";
  syncBrowse();
}

/** The visible step. A catalog or boot refresh must not assign this. */
function publishStep(step) {
  document.body.dataset.step = step;
}

function closeFavorites() {
  document.body.dataset.favorites = "";
  const screen = $("favorites-screen");
  if (screen) screen.hidden = true;
}

function openAisleSetup() {
  favoritesMode = "brands";
  showStep("add");
  closeDrawer();
  closeProductDetail(false);
  const screen = $("favorites-screen");
  if (!screen) return;
  paintFavorites();
  screen.hidden = false;
  document.body.dataset.favorites = "open";
  $("favorites-usuals")?.setAttribute("hidden", "");
  screen.querySelector("h2")?.focus();
  window.scrollTo(0, 0);
}

function openFavorites() {
  favoritesMode = "stars";
  showStep("add");
  closeDrawer();
  const screen = $("favorites-screen");
  if (!screen) return;
  paintFavorites();
  screen.hidden = false;
  document.body.dataset.favorites = "open";
  screen.querySelector("h2")?.focus();
}

let favoriteStep = 0;
let favoritesMode = "stars";

function brandAisleHtml() {
  const profile = getUserProfile(localStorage);
  const steps = favoriteWizardSteps();
  if (!steps.length) return "";
  favoriteStep = Math.max(0, Math.min(favoriteStep, steps.length - 1));
  const step = steps[favoriteStep];
  const pref = profile.categoryPreferences?.[step.id] || {};
  const brand = pref.brand || "";
  const flavors = new Set(pref.attributes || []);
  const brandChips = step.brands
    .map(
      (name) =>
        `<button type="button" class="choice-chip" data-fav-brand="${escapeHtml(name)}" data-fav-family="${escapeHtml(step.id)}" aria-pressed="${name.toLowerCase() === String(brand).toLowerCase() ? "true" : "false"}">${escapeHtml(name)}</button>`
    )
    .join("");
  const flavorChips = step.flavors
    .map(
      (row) =>
        `<button type="button" class="choice-chip" data-fav-flavor="${escapeHtml(row.id)}" data-fav-family="${escapeHtml(step.id)}" aria-pressed="${flavors.has(row.id) ? "true" : "false"}">${escapeHtml(row.label)}</button>`
    )
    .join("");
  const choiceLabel = step.id === "eggs" ? "Type and size" : step.id === "milk" || step.id === "butter" || step.id === "bread" ? "Type" : "Flavor";
  const placeholders = {
    eggs: "Eggland's Best, large",
    milk: "Fairlife whole",
    soda: "Cherry Coke",
  };
  const placeholder = placeholders[step.id] || `A ${step.label.toLowerCase()} you buy`;
  return `<p class="muted">Aisle ${favoriteStep + 1} of ${steps.length}. This setup is separate from Favorites.</p>
      <h3>${escapeHtml(step.label)}</h3>
      ${brandChips ? `<p class="choice-label">Brand</p><div class="choice-row" role="group" aria-label="Brand for ${escapeHtml(step.label)}">${brandChips}</div>` : ""}
      <p class="choice-label">Store brand</p>
      <div class="choice-row" role="group" aria-label="Store brand for ${escapeHtml(step.label)}">
        <button type="button" class="choice-chip" data-fav-brand="Store brand" data-fav-mode="storeBrand" data-fav-family="${escapeHtml(step.id)}" aria-pressed="${pref.mode === "storeBrand" ? "true" : "false"}">Store brand</button>
      </div>
      <p class="muted">Store brand uses Kroger at Kroger and Great Value at Walmart.</p>
      ${flavorChips ? `<p class="choice-label">${choiceLabel}</p><div class="choice-row" role="group" aria-label="${choiceLabel} for ${escapeHtml(step.label)}">${flavorChips}</div><p class="muted">Pick any that apply. This aisle only.</p>` : ""}
      <form class="favorites-row" data-fav-find="${escapeHtml(step.id)}">
        <label>Specific product
          <input data-fav-family="${escapeHtml(step.id)}" value="${escapeHtml(pref.variant || "")}" maxlength="80" placeholder="${escapeHtml(placeholder)}" autocomplete="off" enterkeyhint="search" />
        </label>
        <p class="muted">Optional. This search is only for ${escapeHtml(step.label)}. It does not change other aisles.</p>
        <button type="submit" class="ghost">Find this product</button>
      </form>
      <div class="starter-actions">
        <button type="button" class="ghost" id="fav-prev" ${favoriteStep === 0 ? "disabled" : ""}>Previous aisle</button>
        <button type="button" class="primary" id="fav-next">${favoriteStep === steps.length - 1 ? "Done" : "Next aisle"}</button>
      </div>`;
}

function paintFavorites() {
  const brands = favoritesMode === "brands";
  const title = $("favorites-title");
  if (title) title.textContent = brands ? "Brands by aisle" : "Your favorites";
  const screen = $("favorites-screen");
  screen?.querySelector(":scope > .muted")?.toggleAttribute("hidden", brands);
  const host = $("favorites-prefs");
  if (host) host.innerHTML = brands ? brandAisleHtml() : "";
  const listHost = $("favorites-usuals");
  const usuals = readStarredUsuals(localStorage);
  if (listHost) {
    listHost.hidden = brands;
    if (brands) return;
    const grouped = new Map();
    for (const row of usuals) {
      const section = sectionForEntry({ product: { name: row.name, familyName: row.name, departmentName: row.department } });
      const rows = grouped.get(section) || [];
      rows.push(row);
      grouped.set(section, rows);
    }
    listHost.innerHTML = usuals.length
      ? [...grouped.entries()]
          .map(([section, rows]) => {
            const items = rows
              .map(
                (row) =>
                  `<li><span>${escapeHtml([row.brand, row.name].filter(Boolean).join(" "))}</span> <button type="button" data-fav-add="${escapeHtml(row.name)}">Add</button></li>`
              )
              .join("");
            return `<li class="list-section" role="presentation"><h3 class="list-section-title">${escapeHtml(section)}</h3></li>${items}`;
          })
          .join("")
      : `<li class="muted">Star items to see them here.</li>`;
  }
}

function saveFavoriteChoice(family, patch) {
  const profile = getUserProfile(localStorage);
  const current = profile.categoryPreferences?.[family] || {};
  const next = {
    ...current,
    ...patch,
    family,
    source: "manual",
    mode: patch.mode || (patch.variant || patch.brand || current.variant || current.brand ? "brand" : current.mode || "skip"),
  };
  saveUserProfile(localStorage, setCategoryPreference(profile, next, Date.now()));
}

function saveFavoriteVariant(family, value) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  const profile = getUserProfile(localStorage);
  const current = profile.categoryPreferences?.[family] || {};
  saveFavoriteChoice(family, {
    variant: text,
    brand: current.brand || "",
    mode: text || current.brand ? "brand" : "skip",
  });
}

function showStep(step, reason = "user") {
  const fromList = Boolean(document.getElementById("list-panel")?.classList.contains("open") || document.body.dataset.tab === "list");
  if (reason === "user") closeProductDetail(false);
  if (readFlowStep(step) === "shop" && reason === "user" && planning && !planReady(lastOptimize)) {
    toast("Still checking store prices. In-store opens when this check finishes.");
    return;
  }
  closeFavorites();
  if (reason === "user") clearStuckLayers();
  const decision = allowTabChange(tabGuard, reason);
  tabGuard = decision.state;
  if (!decision.allow) return;
  hidePullStatus();
  const priorStep = flowStep;
  flowStep = readFlowStep(step);
  publishStep(flowStep);
  try {
    localStorage.setItem(STEP_KEY, flowStep);
  } catch {
    /* private browsing */
  }
  syncStepVisibility();
  if (flowStep !== "add") {
    document.getElementById("import-dialog")?.close();
    document.querySelector(".filters")?.classList.remove("open");
    $("filters-open")?.setAttribute("aria-expanded", "false");
    document.querySelector(".list-panel")?.classList.remove("open");
    document.getElementById("list-backdrop")?.setAttribute("hidden", "");
    if (document.body.dataset.tab === "list") document.body.dataset.tab = flowStep === "plan" ? "compare" : flowStep === "shop" ? "compare" : "shop";
    const lists = document.getElementById("list-sheet");
    if (lists?.open) lists.close();
    if (lists) lists.innerHTML = "";
  }
  if (priorStep === "add" && flowStep === "plan") document.__gitterGuide?.sync?.();
  if (priorStep !== flowStep) {
    if (priorStep === "plan" && flowStep !== "plan") {
      releaseRefreshScrollGuard(refreshAnchorWatch);
      clearReviewRefresh();
    }
    if (priorStep === "plan" || flowStep === "plan") clearTripFloor();
    if (priorStep === "add" || flowStep === "add") clearShelfFloor();
  }
  if ((flowStep === "plan" || flowStep === "shop") && priorStep !== flowStep) pinTabTop = true;
  if (flowStep === "plan") {
    const planBlocked = outOfAreaMessage(normalizeZip(zipEl?.value || ""));
    if (planBlocked) {
      showOutOfArea(planBlocked);
      showZipStatus(planBlocked, "error");
    } else if (!list.size) paintPlanNow();
    else if (!reuseSettledReview()) {
      const tab = document.querySelector('[data-flow="plan"]');
      setBusy(tab, true);
      paintReviewLoading();
      void planTrip({ stay: true, trigger: tab });
    }
  }
  if (flowStep === "shop") {
    instoreReturnTab = fromList ? "list" : "compare";
    const shopBlocked = outOfAreaMessage(normalizeZip(zipEl?.value || ""));
    if (shopBlocked) {
      showOutOfArea(shopBlocked);
      showZipStatus(shopBlocked, "error");
      return;
    }
    if (!planReady(lastOptimize)) {
      const hit = settledReviewPayload(listSignature(), normalizeZip(zipEl?.value || ""), false);
      if (hit) {
        const figures = cartCardFigures(hit.payload.stores || []);
        lastOptimize = {
          ...hit.payload,
          stores: figures.stores,
          total: figures.total,
          partial: false,
          pendingStores: [],
          pricedAt: hit.payload.pricedAt || hit.savedAt || Date.now(),
        };
        reviewSignature = listSignature();
        plannedSignature = reviewSignature;
        reviewTotals.publish(reviewSignature, figures.total, { complete: true });
      } else if (!lastOptimize) loadCachedTrip();
    }
    renderShop();
    void engageWake();
  } else {
    void releaseWake();
  }
  paintUsuals();
  paintPlanBar();
  if (reason === "user" && flowStep === "add") window.scrollTo(0, 0);
  if (reason === "user" && flowStep === "plan") {
    window.scrollTo(0, 0);
  }
}

function paintPlanBar() {
  const count = [...list.values()].reduce((sum, entry) => sum + entry.quantity, 0);
  const view = currentTrip();
  const progressStores = flowStep === "shop" && view?.stores ? dedupeTripStores(view.stores, mergedTripChecks(view.stores)) : view?.stores || [];
  const progress = view ? shopProgress(progressStores, mergedTripChecks(view.stores)) : { left: count, complete: false, total: 0 };
  const settledFigures = planReady(lastOptimize) && view?.stores?.length ? cartCardFigures(view.stores) : null;
  const total = settledFigures ? settledFigures.total : view?.stores?.length ? view.total : lastBarTotal;
  const copy = planBarCopy({
    step: flowStep,
    itemCount: flowStep === "shop" && progress.total ? progress.total : count,
    lineCount: flowStep === "shop" ? undefined : list.size,
    total,
    hasPlan: Boolean(view?.stores?.length),
    planning,
    left: progress.left,
    complete: progress.complete,
  });
  const priced = pricesAreIn(view?.stores, lastOptimize?.unavailable);
  const phrase = totalPhrase(total, priced);
  const about = phrase.text;
  const savingsLabel = document.querySelector("#savings .savings-label");
  if (savingsLabel) savingsLabel.innerHTML = `${escapeHtml(phrase.label || "Estimated total")} <span class="before-tax">before tax</span>`;
  const countEl = $("bar-count");
  const totalEl = $("bar-total");
  const primary = $("bar-primary");
  if (countEl) countEl.textContent = copy.countLabel;
  if (totalEl) totalEl.textContent = about ? `${about} · before tax` : "";
  if (primary) {
    primary.textContent = copy.button;
    primary.disabled = !copy.enabled;
    primary.hidden = copy.showButton === false;
  }
  const shopCount = $("shop-count");
  const shopTotal = $("shop-total");
  const shopDone = $("shop-done");
  if (shopCount) shopCount.textContent = copy.countLabel;
  if (shopTotal) {
    const figure = copy.totalLabel || "";
    shopTotal.textContent = figure ? (priced ? figure : `est. ${figure}`) : "";
  }
  if (shopDone) shopDone.disabled = !copy.enabled;
  const visible = document.body.dataset.step || flowStep;
  document.body.dataset.chrome = bottomChrome(visible);
  document.querySelectorAll("[data-flow]").forEach((button) => {
    if (button.getAttribute("data-flow") === visible) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  document.querySelectorAll("#step-bar [data-tab]").forEach((button) => {
    const tab = button.getAttribute("data-tab");
    const accountOpen = document.body.dataset.tab === "account";
    const listOpen = document.getElementById("list-panel")?.classList.contains("open");
    const current =
      (tab === "account" && accountOpen) ||
      (tab === "list" && listOpen && !accountOpen) ||
      (tab === "compare" && visible === "plan" && !accountOpen && !listOpen) ||
      (tab === "shop" && visible === "add" && !accountOpen && !listOpen);
    if (current) button.setAttribute("aria-current", button.hasAttribute("data-flow") ? "step" : "page");
    else button.removeAttribute("aria-current");
  });
  const title = $("brand-title");
  if (title) title.textContent = stepTitle(visible);
  guide?.sync?.();
}

function listShopHtml() {
  const groups = new Map();
  for (const entry of list.values()) {
    const name = entry.product?.familyName || entry.product?.catalogName || entry.product?.name || "Item";
    const qty = entry.quantity > 1 ? `${name} x${entry.quantity}` : name;
    const section = entry.product?.departmentName || entry.product?.departmentId || "Other";
    const rows = groups.get(section) || [];
    rows.push(`<div class="shop-line"><div class="shop-row"><span class="shop-copy"><span class="shop-name">${escapeHtml(qty)}</span><span class="shop-where">${escapeHtml(section)}</span></span></div></div>`);
    groups.set(section, rows);
  }
  const body = [...groups.entries()]
    .map(([section, rows]) => `<h3 class="list-section-title">${escapeHtml(section)}</h3>${rows.join("")}`)
    .join("");
  const count = list.size === 1 ? "1 item" : `${list.size} items`;
  return `<section class="shop-store" data-walking-list="1"><h2>Your list</h2><p class="muted">${escapeHtml(count)}. Grouped by department until a store split is ready.</p>${body}</section>`;
}

function renderShop() {
  const shop = $("shop");
  if (!shop) return;
  const view = currentTrip();
  if (!view?.stores?.length) {
    const backPrompt = walmartBannerNow();
    const body = list.size ? listShopHtml() : emptyStateMarkup(emptyState("shop"), escapeHtml);
    shop.innerHTML = `${backPrompt}${body}`;
    paintPlanBar();
    if (pinTabTop) {
      pinTabTop = false;
      scrollPageTop();
    }
    return;
  }
  const checks = mergedTripChecks(view.stores);
  const stores = dedupeTripStores(view.stores, checks);
  const progress = shopProgress(stores, checks);
  const done = doneMessage(progress);
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const route = inStoreRoute(stores, checks);
  const unfoundRoute = notInCartSection(unmatchedItemNames(lastOptimize));
  if (unfoundRoute) route.push(unfoundRoute);
  const html = route
    .map((section) => {
      if (section.unfound) return unfoundShopSectionHtml(section, escapeHtml);
      const rowHtml = (item, checked) => {
        const noted = lists().annotate(item);
        const favoriteSwap = noted !== item ? plainSwap(noted) : null;
        const amount = Number(item.itemTotal ?? item.price);
        const price = Number.isFinite(amount) ? priceFigure(amount) : "Price unavailable";
        const choices = checked ? [] : swapChoices(item);
        const swap = choices.length
          ? `<div class="swap-choices" hidden>${choices
              .map((choice) => {
                const label = Number.isFinite(choice.price)
                  ? `${choice.name} at ${choice.storeName}, ${priceFigure(choice.price)}`
                  : `${choice.name} at ${choice.storeName}`;
                return `<button type="button" class="ghost" data-shop-swap="${escapeHtml(item.lineId || "")}" data-shop-store="${escapeHtml(choice.storeName)}">${escapeHtml(label)}</button>`;
              })
              .join("")}</div>`
          : "";
        const search = usesStoreReadyList(section.storeName) ? readySearchAnchor(section.storeName, withListFamily(item)) : "";
        const number = item.routeNumber ? `<span class="route-num">${item.routeNumber}</span>` : "";
        const where = aisleIsKnown(item) ? String(item.aisle || "") : String(item.department || "Store");
        const qtyLabel = Number(item.quantity) > 1 ? `${shortItemTitle(item)} x${item.quantity}` : shortItemTitle(item);
        return `<div class="shop-line${checked ? " is-cart" : ""}" data-shop-line="${escapeHtml(item.lineId || "")}">
          <label class="shop-row${checked ? " is-done" : ""}">
            ${number}
            <input type="checkbox" data-trip-check="${escapeHtml(item.lineId || "")}"${checkAttrs(item, section.storeName)}${checked ? " checked" : ""} />
            <span class="shop-copy"><span class="shop-name">${escapeHtml(qtyLabel)}</span><span class="shop-where">${escapeHtml(where)}</span><span class="muted">${escapeHtml(price)}</span></span>
          </label>
          ${search}
          ${favoriteSwap ? `<p class="swap-quiet">${escapeHtml(favoriteSwap.text)}</p>` : ""}
          ${swap}
        </div>`;
      };
      const groups = section.groups
        .map((group) => `<h3 class="shop-aisle">${escapeHtml(group.label)}</h3>${group.items.map((item) => rowHtml(item, false)).join("")}`)
        .join("");
      const cart = section.cart.length
        ? `<h3 class="shop-aisle">In cart</h3>${section.cart.map((item) => rowHtml(item, true)).join("")}`
        : "";
      const store = (view.stores || []).find((row) => row.storeName === section.storeName);
      const hintItems = [...section.groups.flatMap((group) => group.items), ...section.cart].map((item) => ({
        ...item,
        name: displayProductName(item.name, item.brand) || item.name,
      }));
      const hintText = shopCouponHint(hintItems);
      const showHint = Boolean(hintText) && !hintText.startsWith("Nothing on");
      const page = store?.handoff?.coupon?.url ? store.handoff.coupon : couponPageFor(section.storeName);
      const couponLink = page?.url
        ? `<a class="shop-coupon-link" href="${escapeHtml(page.url)}" data-coupon-link="${escapeHtml(page.url)}" data-store-leave="${escapeHtml(section.storeName)}" data-leave-kind="coupons">${escapeHtml(`Open ${page.label}`)}</a>`
        : "";
      const hint =
        showHint || couponLink
          ? `<p class="shop-coupon-hint">${showHint ? `<span>${escapeHtml(hintText)}</span>` : ""}${couponLink}</p>`
          : "";
      const note = section.note ? `<p class="layout-note">${escapeHtml(section.note)}</p>` : "";
      const left = section.left === 1 ? "1 left" : `${section.left} left`;
      return `<section class="shop-store" data-walking-list="1"><h2>${escapeHtml(section.storeName)}</h2><p class="muted">${escapeHtml(left)}</p>${note}${hint}${groups}${cart}${inStoreSendHtml()}</section>`;
    })
    .join("");
  const backPrompt = walmartBannerNow();
  const keepScroll = !pinTabTop;
  const scrollY = keepScroll ? window.scrollY : 0;
  const checkedCount = Math.max(0, Number(progress.done) || 0);
  shop.innerHTML = `
    ${instoreHeaderHtml({ checked: checkedCount, total: progress.total || 0, subtotal: view.total })}
    ${backPrompt}
    <p class="estimate-note">${escapeHtml(ESTIMATE_NOTE)}</p>
    ${emptyCheckedStoreHtml(view.stores)}
    ${inStoreShareActionsHtml()}
    ${done ? `<section class="done-banner"><h2>${escapeHtml(done.title)}</h2><p>${escapeHtml(done.body)}</p></section>` : ""}
    ${offline ? `<p class="offline-note">You're offline. This is the last plan saved on this phone.</p>` : ""}
    ${html}
    <p class="instore-save"><button type="button" class="text-btn" data-complete-trip="1">Save this trip</button></p>
  `;
  paintPlanBar();
  if (pinTabTop) {
    pinTabTop = false;
    scrollPageTop();
  } else if (keepScroll) {
    window.scrollTo(0, scrollY);
  }
}

function paintShopChrome() {
  if (flowStep !== "shop") {
    paintPlanBar();
    return;
  }
  const view = currentTrip();
  const progress = view ? shopProgress(view.stores || [], mergedTripChecks(view.stores)) : { complete: false };
  const shop = $("shop");
  const existing = shop?.querySelector(".done-banner");
  if (progress.complete && shop && !existing) renderShop();
  else if (!progress.complete && existing) existing.remove();
  paintPlanBar();
}

function rememberListAsUsuals() {
  const items = [...list.values()].map((entry) => ({
    name: entry.product.familyName || entry.product.catalogName || entry.product.name,
    brand: entry.product.brand,
    catalogId: entry.product.id,
    quantity: entry.quantity,
  }));
  rememberUsuals(localStorage, items);
  paintUsuals();
}

let listHome = null;
function lists() {
  if (!listHome) {
    listHome = createListHome({
      escapeHtml,
      toast,
      haptic,
      addProduct,
      loadShelf: loadStarterShelf,
      searchTiles: async (query) => {
        const browse = pricedApi(`/api/catalog/browse?q=${encodeURIComponent(query)}&limit=12`);
        if (!browse) return null;
        const response = await fetchBrowse(browse, {}, PLAN_TIMEOUT_MS);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error || "The shelf didn't load.");
        const ranked = rankFoodMatches(body.items || [], query, query, eggRankStore());
        for (const tile of ranked) rememberTile(tile);
        return ranked;
      },
      productById: (id) => productsById.get(id),
      hasProduct: (id) => Boolean(findListEntry(id)),
      addCustom: (name, quantity) => {
        addProduct(customCatalogProduct(name), Math.max(1, Math.floor(Number(quantity) || 1)), { quiet: true, skipAsk: true });
      },
      locked: () => listIsLocked(),
      onChange: () => scheduleAccountSync(),
      mediaUrl,
      profile: () => getUserProfile(localStorage),
      shouldOfferDiets: () => Boolean(profileUi?.shouldAskDiets?.()),
      onAddDiets: () => profileUi?.openDietPrompt?.(),
      slotBlocked: (slot) => slotIsExcluded(getUserProfile(localStorage), slot),
      guideSlot: (input) => {
        const profile = getUserProfile(localStorage);
        const slot = input?.slot || {};
        const flavor = savedFlavor(profile, slot);
        const family = flavor?.family || familyFromQuery(slot.id) || familyFromQuery(slot.search) || familyFromQuery(slot.label);
        const base = guideSlot({ ...input, profile });
        if (input?.override && input.override.cleared !== true) return base;
        if (!family) return base;
        const resolved = resolveCategoryPreference({
          profile,
          family,
          query: flavor?.name || slot.search || slot.label || "",
          products: input?.products || [],
        });
        if (resolved.declined) return { ...base, product: null, excluded: true, missing: true, status: "excluded" };
        if (resolved.product && !resolved.ask) {
          return {
            ...base,
            product: resolved.product,
            source: resolved.mode || base.source,
            swapped: resolved.swapped || null,
            missing: false,
            excluded: false,
            status: resolved.status,
          };
        }
        if (flavor?.name) return { ...base, product: null, missing: true, wanted: flavor.name, status: "ask" };
        return base;
      },
      onEditFavorites: () => profileUi?.openFavorites?.(),
      onFavorite: (product, slotId) => {
        const name = product?.familyName || product?.catalogName || product?.name || "";
        if (name) {
          starUsual(localStorage, {
            name,
            brand: product?.brand || "",
            catalogId: product?.id || product?.defaultVariantId || "",
            flavor: product?.flavorLabel || "",
            size: product?.sizeLabel || product?.variantLabel || "",
          });
          paintUsuals();
        }
        const learned = learnPreference(getUserProfile(localStorage), product, { family: slotId, source: "swap", replace: true, locked: true });
        const next = learnCategoryFromProduct(acceptAlways(learned, product, "swap"), product);
        saveUserProfile(localStorage, next);
        scheduleAccountSync();
        toast("Marked as favorite");
      },
    });
  }
  return listHome;
}

function paintStarterLists() {
  lists().paint();
  paintRestock();
}

let usualsOpen = false;

function paintBuyAgain(rows) {
  const host = $("buy-again");
  const rail = $("buy-again-rail");
  if (!host || !rail) return;
  const items = Array.isArray(rows) ? rows : [];
  host.hidden = items.length === 0;
  rail.innerHTML = items
    .slice(0, 12)
    .map((row) => {
      const label = displayProductName(row.name, row.brand) || row.name;
      return `<button type="button" data-usual-key="${escapeHtml(usualKey(row))}">${escapeHtml(label)}</button>`;
    })
    .join("");
}

function paintUsuals() {
  const block = $("usuals-block");
  const listEl = $("usuals-list");
  if (!block || !listEl) return;
  const profile = getUserProfile(localStorage);
  const rows = readStarredUsuals(localStorage).filter((row) => !slotIsExcluded(profile, { label: row.name, search: row.name }));
  const summary = usualsSummary(rows.length);
  block.hidden = rows.length === 0;
  paintBuyAgain(rows);
  block.dataset.open = "false";
  const toggle = $("usuals-toggle");
  if (toggle) toggle.setAttribute("aria-label", `Your favorites, ${summary.label}`);
  const count = $("usuals-count");
  if (count) count.textContent = String(summary.count);
  listEl.innerHTML = usualsRowHtml(
    rows.map((row) => ({
      key: usualKey(row),
      label: displayProductName(row.name, row.brand) || row.name,
    })),
    escapeHtml
  );
}

async function addOneUsual(row) {
  if (!row) return;
  if (listIsLocked()) {
    toast("This list is view-only.");
    return;
  }
  try {
    const product = await resolveUsual(row);
    if (!product?.id) {
      toast("That usual isn't on the shelf right now.");
      return;
    }
    if (findListEntry(product.id)) {
      toast("Already on your list.");
      return;
    }
    addProduct(productsById.get(product.id) || product, row.quantity || 1);
  } catch {
    toast("That usual isn't on the shelf right now.");
  }
}

function flattenTiles(tiles) {
  const rows = [];
  for (const tile of tiles || []) {
    const variants = Array.isArray(tile.variants) && tile.variants.length ? tile.variants : [tile];
    for (const variant of variants) {
      rows.push({
        ...variant,
        name: variant.catalogName || variant.name || tile.name,
        familyName: variant.familyName || tile.familyName || tile.name,
        brand: variant.brand || tile.brand,
      });
    }
  }
  return rows;
}

async function openPreferenceChange(family) {
  const label = familyLabel(family) || "that item";
  let tiles = [];
  try {
    const browse = pricedApi(`/api/catalog/browse?q=${encodeURIComponent(label)}&limit=8`);
    const response = browse ? await fetchBrowse(browse, {}, 8000) : null;
    const body = await response.json().catch(() => ({}));
    tiles = filterTiles(getUserProfile(localStorage), body.items || []);
    for (const tile of tiles) rememberTile(tile);
  } catch {
    tiles = [];
  }
  const buttons = tiles.slice(0, 6).map((tile) => {
    const variant = selectedVariant(tile);
    const name = tile.familyName || tile.name || label;
    const meta = [tile.brand, variant.variantLabel || variant.sizeLabel || ""].filter(Boolean).join(" · ");
    const image = variant.imageUrls?.[0] || tile.imageUrls?.[0] || "";
    const starName = productDisplayName(tile, variant);
    const starred = readStarredUsuals(localStorage).some(
      (row) => usualKey(row) === usualKey({ catalogId: variant.id, name: starName, flavor: variant.flavorLabel || "", size: variant.sizeLabel || "" })
    );
    return `<div class="staple-pick">
      <button type="button" class="fav-star staple-star" data-fav-star="1" data-fav-name="${escapeHtml(starName)}" data-fav-brand="${escapeHtml(tile.brand || "")}" data-fav-id="${escapeHtml(variant.id)}" data-fav-flavor="${escapeHtml(variant.flavorLabel || "")}" data-fav-size="${escapeHtml(variant.sizeLabel || "")}" aria-pressed="${starred ? "true" : "false"}" aria-label="${starred ? "Unfavorite" : "Favorite"} ${escapeHtml(starName)}">★</button>
      <button type="button" class="staple-tile" data-pref-pick="${escapeHtml(variant.id)}" data-pref-family="${escapeHtml(family)}">
        ${productPhotoHtml(image, { resolve: mediaUrl })}
        <span class="staple-name">${escapeHtml(starName)}</span>
        <span class="staple-meta">${escapeHtml(meta)}</span>
      </button>
    </div>`;
  }).join("");
  productDialog.innerHTML = `<div class="sheet-body">
    <h2 id="dialog-title">Change ${escapeHtml(label.toLowerCase())}</h2>
    <p class="muted">Pick the one you buy. No store prices.</p>
    <div class="staple-row">${buttons || `<p class="muted">Nothing else is on the shelf right now.</p>`}</div>
    <button type="button" class="ghost" id="dialog-close">Close</button>
  </div>`;
  productDialog.showModal();
  productDialog.querySelector("#dialog-close").onclick = () => productDialog.close();
}

function choosePreference(family, product, options = {}) {
  const profile = getUserProfile(localStorage);
  const locked = Boolean(profile.productPreferences?.[family]?.locked) || Boolean(options.favorite);
  for (const [id, entry] of [...list]) {
    if (entry.preferenceFamily === family) list.delete(id);
  }
  productDialog.close();
  addProduct(product, 1, {
    preference: { family, status: "preferred" },
    source: "swap",
    replace: true,
    lock: locked,
    skipAsk: true,
  });
  betaEvent("match_changed");
  if (options.favorite) {
    const next = learnCategoryFromProduct(acceptAlways(getUserProfile(localStorage), product, "swap"), product);
    saveUserProfile(localStorage, next);
    scheduleAccountSync();
    toast("Marked as favorite");
  }
}

async function loadFamilyShelf(families) {
  let tiles = [];
  const seen = new Set();
  for (const family of families) {
    const search = categorySearch(family) || family;
    if (seen.has(search)) continue;
    seen.add(search);
    const browse = pricedApi(`/api/catalog/browse?q=${encodeURIComponent(search)}&limit=24`);
    if (!browse) return flattenTiles([]);
    const response = await fetchBrowse(browse, {}, PLAN_TIMEOUT_MS);
    const body = await response.json().catch(() => ({}));
    tiles = tiles.concat(body.items || []);
  }
  for (const tile of tiles) rememberTile(tile);
  return flattenTiles(tiles);
}

function preferenceReview(rows, note) {
  let host = $("preference-review");
  if (!host) {
    host = document.createElement("section");
    host.id = "preference-review";
    host.className = "preference-review";
    $("ask-hint")?.insertAdjacentElement("afterend", host);
  }
  const lines = rows
    .map((row) => {
      const productName = row.product?.familyName || row.product?.name || row.raw;
      const brand = row.product?.brand && !String(productName).toLowerCase().includes(String(row.product.brand).toLowerCase()) ? row.product.brand : "";
      const name = [brand, productName].filter(Boolean).join(" ");
      const change = row.family ? `<button type="button" class="text-btn" data-pref-change="${escapeHtml(row.family)}">Change</button>` : "";
      const why = row.declined ? "Left off. You don't buy this." : row.swapped ? `We swapped ${row.swapped.from} for ${row.swapped.to}` : row.mode === "cheapest" ? "Cheapest" : row.mode === "storeBrand" ? "Store brand" : row.brand || "";
      const flag = row.confidence === "low" ? `<span class="match-flag">Check this match</span>` : "";
      return `<li><span>${escapeHtml(name)}</span> ${flag} <span class="muted">${escapeHtml(why)}</span> ${change}</li>`;
    })
    .join("");
  host.hidden = false;
  const diets = profileUi?.shouldAskDiets?.()
    ? `<p class="diet-note"><button type="button" class="text-btn" data-add-diets>Add allergies or diets</button></p>`
    : "";
  host.innerHTML = `${diets}<h2>${escapeHtml(note)}</h2><ul>${lines}</ul><button type="button" class="primary" id="preference-plan">Review the split</button>`;
  host.querySelector("#preference-plan").onclick = () => {
    void planTrip();
  };
}

function askDietsThen(next) {
  if (!profileUi?.shouldAskDiets?.()) {
    next();
    return;
  }
  profileUi.openDietPrompt(next);
}

async function addMealFromPreferences(text) {
  const meal = mealPlan(text);
  if (!meal?.items?.length) return;
  await addFromPreferences(meal.items.map((item) => item.raw).join(", "));
}

async function addFromPreferences(text, options = {}) {
  const profile = getUserProfile(localStorage);
  const preview = resolveNeedList({ profile, text, products: [] });
  const families = [...new Set(preview.items.map((item) => item.family).filter(Boolean))];
  let shelf = [];
  try {
    shelf = await loadFamilyShelf(families);
  } catch {
    toast("The shelf didn't load.");
    return;
  }
  const result = resolveNeedList({ profile, text, products: shelf });
  let added = 0;
  for (const row of result.added) {
    const product = productsById.get(row.product.id) || row.product;
    if (!product?.id || findListEntry(product.id)) continue;
    const confidence = matchConfidence(product, row.family, shelf, text);
    addProduct(product, 1, {
      preference: { family: row.family, status: row.status, swapped: row.swapped || null },
      preferenceMode: row.mode,
      preferenceBrands: row.mode === "cheapestPicks" ? row.brands || getUserProfile(localStorage).categoryPreferences?.[row.family]?.brands || [] : undefined,
      source: "add",
      skipAsk: true,
      quiet: true,
      confidence,
    });
    added += 1;
  }
  const reviewRows = [
    ...result.added.map((row) => ({ ...row, brand: row.product?.brand, confidence: matchConfidence(row.product, row.family, shelf, text) })),
    ...result.skipped.map((row) => ({ ...row, product: { name: row.raw } })),
  ];
  const leftOff = result.skipped.filter((row) => row.declined).length;
  const count = options.prompt === false ? result.added.length : added;
  const fromFavorites = count > 0 && result.added.every((row) => row.mode && row.mode !== "skip");
  const note = count
    ? fromFavorites
      ? `Added ${count} ${count === 1 ? "item" : "items"} from your favorites`
      : `Added ${count} ${count === 1 ? "item" : "items"} using your preferences`
    : leftOff
      ? "Those are items you don't buy"
      : "Nothing on the shelf matched that list";
  if (reviewRows.length) preferenceReview(reviewRows, note);
  if (result.ask.length && options.prompt !== false) {
    const first = result.ask[0];
    toast(first?.raw ? `Which ${first.raw}? Pick it once and we'll remember.` : "Pick the ones you haven't set yet.");
    if (first?.family) profileUi?.openCategory?.(first.family);
  }
  if (added) openList(false);
  return result;
}

async function addResolvedQuery(text) {
  const profile = getUserProfile(localStorage);
  if (exclusionWarning(profile, text)) return false;
  try {
    const family = familyFromQuery(text);
    const shelf = family ? await loadFamilyShelf([family]) : await loadStarterShelf([{ name: text }]);
    const category = family ? resolveCategoryPreference({ profile, family, query: text, products: shelf }) : null;
    if (category?.declined) {
      toast(`Left off ${familyLabel(family) || text}. You don't buy it.`);
      return false;
    }
    if (category?.product && !category.ask) {
      const product = productsById.get(category.product.id) || category.product;
      const confidence = matchConfidence(product, family, shelf, text);
      addProduct(product, 1, {
        preference: category,
        preferenceMode: category.mode,
        source: category.mode === "brand" ? "manual" : "add",
        confidence,
        quiet: true,
      });
      const label = [product.brand, product.familyName || product.name].filter(Boolean).join(" ");
      preferenceReview(
        [{ raw: text, family, product, brand: product.brand, mode: category.mode, swapped: category.swapped, confidence }],
        confidence === "low" ? `Check this match: ${label}` : `Added ${label}`
      );
      return true;
    }
    const resolved = resolveProductPreference({ profile, query: text, products: shelf });
    if (!resolved.product) return false;
    if (resolved.status !== "preferred" && resolved.status !== "brand" && resolved.status !== "swapped") return false;
    const product = productsById.get(resolved.product.id) || resolved.product;
    addProduct(product, 1, { preference: resolved, source: resolved.locked ? "manual" : "add" });
    return true;
  } catch {
    return false;
  }
}

async function loadStarterShelf(picks) {
  const queries = [];
  const seen = new Set();
  for (const pick of picks || []) {
    const name = String(pick?.name || "").trim();
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    queries.push(name);
  }
  const pages = await Promise.all(
    queries.slice(0, 12).map((name) => {
      const browse = pricedApi(`/api/catalog/browse?q=${encodeURIComponent(name)}&limit=8`);
      if (!browse) return Promise.resolve({});
      return fetchBrowse(browse, {}, 4000)
        .then((response) => response.json().catch(() => ({})))
        .catch(() => ({}));
    })
  );
  const tiles = pages.flatMap((body) => body.items || []);
  for (const tile of tiles) rememberTile(tile);
  return flattenTiles(tiles);
}

async function addStarter(id) {
  const listDef = starterList(id);
  if (!listDef) return;
  if (listIsLocked()) {
    toast("This list is view-only.");
    return;
  }
  try {
    const shelf = await loadStarterShelf(listDef.picks);
    let added = 0;
    const missing = [];
    for (const pick of listDef.picks) {
      const product = matchPick(pick, shelf);
      const stored = product?.id ? productsById.get(product.id) || product : null;
      if (!stored?.id) {
        addProduct(customCatalogProduct(pick.name), 1, { quiet: true, skipAsk: true });
        added += 1;
        missing.push(pick.name);
        continue;
      }
      if (findListEntry(stored.id)) continue;
      addProduct(stored, Math.max(1, Math.floor(Number(pick.quantity) || 1)), { quiet: true });
      added += 1;
    }
    if (!added && missing.length) toast("Those items aren't on the shelf yet. Try browsing.");
    else if (missing.length) toast(`Added ${added} items. ${missing.join(", ")} ${missing.length === 1 ? "is" : "are"} on your list to match.`);
    else if (added) toast(`Added ${listDef.title}.`);
    else toast(`${listDef.title} is already on your list.`);
    haptic();
  } catch (error) {
    const kind = networkKind(error, navigator.onLine);
    if (kind) {
      const state = emptyState(kind);
      toast(`${state.title}. ${state.body}`);
    } else toast("Couldn't add that list. Try again.");
  }
}

async function resolveUsual(row) {
  if (row.catalogId && productsById.get(row.catalogId)) return productsById.get(row.catalogId);
  if (row.catalogId && !String(row.catalogId).startsWith("custom:")) {
    try {
      const productUrl = pricedApi(`/api/catalog/products/${encodeURIComponent(row.catalogId)}`);
      if (!productUrl) return null;
      const response = await fetch(productUrl);
      const body = await response.json().catch(() => ({}));
      if (response.ok && body.product?.id) {
        productsById.set(body.product.id, body.product);
        return body.product;
      }
    } catch {
      /* search by name */
    }
  }
  const shelf = await loadStarterShelf([{ name: row.name, brand: row.brand }]);
  return matchPick(row, shelf);
}

async function addUsualList() {
  const rows = readUsuals(localStorage);
  if (!rows.length) return;
  if (listIsLocked()) {
    toast("This list is view-only.");
    return;
  }
  let added = 0;
  for (const row of rows) {
    try {
      const product = await resolveUsual(row);
      if (!product?.id || findListEntry(product.id)) continue;
      addProduct(productsById.get(product.id) || product, row.quantity || 1, { quiet: true });
      added += 1;
    } catch {
      /* skip a row the shelf doesn't have */
    }
  }
  if (!added) toast("Those usuals aren't on the shelf right now. Try a starter list.");
  else toast(added === 1 ? "Added 1 usual." : `Added ${added} usuals.`);
  haptic();
}

function maybeAskAccount(intent, next) {
  if (
    !shouldAskToSignIn({
      accountsEnabled: Boolean(authStatus?.enabled),
      signedIn: Boolean(accountState?.id),
      intent,
      declined: accountAskDeclined,
    })
  ) {
    next();
    return;
  }
  accountAskNext = next;
  const dialog = $("account-ask");
  if (!dialog) {
    next();
    return;
  }
  if (!dialog.open) dialog.showModal();
}

function showZipStatus(message, kind) {
  const el = $("zip-status");
  if (!el) return;
  el.hidden = !message;
  el.textContent = message || "";
  el.dataset.kind = kind || "";
}

function paintStorePicker() {
  const host = $("store-picker-list");
  if (!host) return;
  const selected = new Set(selectedStoreNames());
  const nearby = nearbyStoreChoice();
  const place = zipPlaceLabel(normalizeZip(zipEl?.value || ""));
  const note = $("store-picker-note");
  const blocked = outOfAreaMessage(normalizeZip(zipEl?.value || ""));
  if (blocked) {
    if (note) note.textContent = blocked;
    host.innerHTML = "";
    return;
  }
  if (nearby.source !== "nearby") {
    if (note) note.textContent = "Enter a ZIP to see stores within about 25 miles.";
    host.innerHTML = "";
    return;
  }
  if (note) note.textContent = place ? `Near ${place}. ${nearby.note}` : nearby.note;
  const names = visibleStoreNames(nearby.stores);
  host.innerHTML = names
    .map((name) => {
      const on = selected.has(name);
      return `<label class="check-row"><input type="checkbox" data-shop-store="${escapeHtml(name)}" ${on ? "checked" : ""} /> ${escapeHtml(displayStoreName(name))}</label>`;
    })
    .join("");
}

function saveStorePicker() {
  const boxes = [...document.querySelectorAll("[data-shop-store]")];
  const picked = boxes.filter((box) => box.checked).map((box) => box.getAttribute("data-shop-store")).filter(Boolean);
  if (!picked.length) {
    toast("Pick at least one store.");
    paintStorePicker();
    return;
  }
  const visible = visibleStoreNames(nearbyStoreChoice().stores);
  const profile = getUserProfile(localStorage);
  const shopStores = mergeSavedStores(picked, profile.shopStores, picked.length === visible.length && visible.length > 0);
  saveUserProfile(localStorage, { ...profile, shopStores });
}

async function zipFromLocation() {
  const coords = await Promise.race([
    readDeviceCoords(),
    new Promise((_, reject) => {
      window.setTimeout(() => reject(Object.assign(new Error("Location timed out. Type a ZIP."), { code: 3 })), 14000);
    }),
  ]);
  const response = await fetchWithTimeout(
    fetch,
    apiUrl(`/api/geo/zip?lat=${encodeURIComponent(coords.lat)}&lng=${encodeURIComponent(coords.lng)}`),
    {},
    8000
  );
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !/^\d{5}/.test(String(body.zip || ""))) {
    throw new Error("Couldn't read a ZIP from this location. Type one and try again.");
  }
  const zip = String(body.zip).slice(0, 5);
  return {
    zip,
    lat: coords.lat,
    lng: coords.lng,
    accuracy: coords.accuracy,
    approximate: true,
  };
}

async function findNearbyStores() {
  openDrawer({ focus: "zip" });
  const button = $("find-stores");
  const typed = normalizeZip(zipEl.value);
  if (ZIP_PATTERN.test(typed)) {
    const applied = applyZip(typed);
    if (!applied.ok) {
      toast(applied.message || OUT_OF_AREA_MESSAGE);
      return;
    }
    const place = zipPlaceLabel(typed);
    showZipStatus(place ? `Using ${place}.` : `Using ZIP ${typed.slice(0, 5)}.`);
    paintStorePicker();
    toast(place ? `Nearby stores for ${place}.` : `Nearby stores for ${typed.slice(0, 5)}.`);
    haptic();
    return;
  }
  if (button) {
    button.disabled = true;
    setBusy(button, true);
  }
  showZipStatus("Looking up this location…");
  try {
    const located = await zipFromLocation();
    const zip = located.zip;
    const applied = applyZip(zip);
    if (!applied.ok) {
      toast(applied.message || OUT_OF_AREA_MESSAGE);
      return;
    }
    const place = zipPlaceLabel(zip);
    const approx = located.approximate ? `${APPROXIMATE_ZIP_NOTE} ` : "";
    showZipStatus(`${approx}${place ? `Using ${place}.` : `Using ZIP ${String(zip).slice(0, 5)}.`}`);
    paintStorePicker();
    toast(located.approximate ? APPROXIMATE_ZIP_NOTE : `Nearby stores for ${place || zip}.`);
    haptic();
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const denied = Number(error?.code) === 1 || /denied|permission/i.test(message);
    const timedOut = Number(error?.code) === 3 || /timed out|timeout/i.test(message);
    const text = denied
      ? locationDeniedCopy(navigator.userAgent)
      : timedOut
        ? "Location timed out. Type a ZIP and try again."
        : "Couldn't use location. Type a ZIP and try again.";
    showZipStatus(text, "error");
    toast(text);
  } finally {
    if (button) {
      button.disabled = false;
      setBusy(button, false);
    }
  }
}

function onPrimary() {
  haptic();
  const shopping = $("trip-dialog");
  if (shopping?.open && shopping.classList.contains("shopping-mode")) {
    closeShoppingMode();
    return;
  }
  if (flowStep === "add") {
    showStep("plan");
    return;
  }
  if (flowStep === "plan") {
    if (lastOptimize) showStep("shop");
    else void planTrip();
    return;
  }
  const view = currentTrip();
  const progress = view ? shopProgress(view.stores || [], mergedTripChecks(view.stores)) : null;
  if (progress?.complete) {
    toast("Nice. That trip is done.", 4500);
    return;
  }
  const left = Math.max(0, Number(progress?.left) || 0);
  const message = left === 1 ? "1 left." : left > 0 ? `${left} left.` : "Nothing to shop yet.";
  toast(message, 4500);
  const next = document.querySelector("#shop .shop-row:not(.is-done)");
  if (next instanceof HTMLElement) {
    next.classList.add("shop-ack");
    next.scrollIntoView({ block: "center" });
    window.setTimeout(() => next.classList.remove("shop-ack"), 4500);
  }
}

async function refreshPrices() {
  const button = $("refresh-prices");
  if (button) button.disabled = true;
  setBusy(button, true);
  const step = flowStep;
  try {
    await loadPage(true);
    let planned = "ok";
    if (list.size && (step === "plan" || step === "shop")) {
      planned = await planTrip({ stay: true, trigger: button });
      if (step === "shop" && flowStep !== "shop") showStep("shop", "restore");
      else if (step === "shop") renderShop();
    }
    if (planned !== "fail") {
      toast("Prices refreshed.");
      haptic();
    }
  } catch {
    toast("Couldn't refresh prices.");
  } finally {
    if (button) button.disabled = false;
    setBusy(button, false);
  }
}

async function sendToKrogerCart(button) {
  const stores = currentTrip()?.stores || [];
  const krogerStore = stores.find(
    (store) => store?.handoff?.action?.type === "kroger_cart" || /kroger/i.test(String(store?.storeName || ""))
  );
  if (!krogerStore) {
    toast("Send to Kroger cart is here when the list includes Kroger.");
    return;
  }
  if (planLimited("cartHandoffs")) {
    openPaywall();
    return;
  }
  maybeAskAccount("cart", () => {
    void startKroger(krogerStore.storeName, button);
  });
}

async function loadStoreScope() {
  try {
    const response = await fetchWithTimeout(fetch, apiUrl("/api/shopper/config"), {}, 4000);
    const body = await response.json().catch(() => ({}));
    setShowAdStores(Boolean(body.showAdStores));
  } catch {
    setShowAdStores(false);
  }
}

function restoreConnectAfterOAuthBack() {
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    if (!nav || nav.type !== "back_forward" || sessionStorage.getItem("gg-oauth-left") !== "connect") return;
    sessionStorage.removeItem("gg-oauth-left");
    const profile = JSON.parse(localStorage.getItem("gg-profile") || "{}");
    if (profile?.onboarding) {
      profile.onboarding.step = "connect";
      profile.onboarding.status = "in_progress";
      localStorage.setItem("gg-profile", JSON.stringify(profile));
    }
  } catch {
    /* a normal visit keeps the saved step */
  }
}

async function boot() {
  restoreConnectAfterOAuthBack();
  const pending = window.__ggInviteGate;
  const allowed = pending ? await pending : true;
  if (!allowed) {
    document.addEventListener(
      "gg-beta-unlocked",
      () => {
        void boot();
      },
      { once: true }
    );
    return;
  }
  const bootStep = chooseBootStep();
  try {
    await loadStoreScope();
    adoptSessionFromUrl();
    consumeKrogerReturn();
    paintKrogerConnected(krogerConnectedNow());
    listRevision = Number(localStorage.getItem(REVISION_KEY) || "0") || 0;
    await bootApp();
  } finally {
    document.documentElement.dataset.boot = "ready";
    if (profileConnectResume) {
      profileUi?.resumeAfterConnect?.();
    } else if (!landedFromKroger) {
      const profileDialog = document.getElementById("profile-onboard");
      if (shouldPromptProfile(localStorage)) {
        if (!profileDialog?.open) profileUi?.open();
      } else if (bootStep === "add" && flowStep === "add") welcome.maybeAutoOpen();
      else if (bootStep !== "add" && flowStep === bootStep) guide?.holdAfterReturn?.();
    }
    else releasePageForTaps(new Set(["cart-ready"]));
    const dropHold = () => document.documentElement.classList.remove("welcome-hold");
    if (document.getElementById("profile-onboard")?.open) requestAnimationFrame(() => requestAnimationFrame(dropHold));
    else dropHold();
    const wantsAlerts = new URLSearchParams(location.search).get("alerts") === "1";
    const onboard = $("onboarding");
    if (wantsAlerts && onboard?.open) {
      onboard.addEventListener("close", () => void openAlerts(true), { once: true });
    } else if (wantsAlerts) {
      void openAlerts(true);
    }
  }
}

function rememberResolvedNeed(name) {
  const clean = String(name || "").replace(/\s+/g, " ").trim();
  if (!clean) return;
  const names = resolvedNeedNames();
  if (!names.some((row) => row.toLowerCase() === clean.toLowerCase())) names.push(clean);
  try {
    sessionStorage.setItem("gg-needs-resolved", JSON.stringify(names));
  } catch {
    /* private browsing */
  }
}

function resolvedNeedNames() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem("gg-needs-resolved") || "[]");
    return Array.isArray(parsed) ? parsed.map((name) => String(name || "").trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

async function fillNeedsSearch(name, store, listId, host) {
  host.hidden = false;
  const both = !store || store === "both";
  host.innerHTML = `<p class="muted">Searching ${both ? "Kroger and Walmart" : escapeHtml(store)}…</p>`;
  try {
    const browse = pricedApi(`/api/catalog/browse?q=${encodeURIComponent(name)}&limit=12`);
    const response = browse ? await fetchBrowse(browse, {}, 8000) : null;
    const body = await response?.json().catch(() => ({}));
    const tiles = Array.isArray(body?.items) ? body.items : [];
    const ranked = rankFoodMatches(tiles, name, name, store || eggRankStore());
    if (!ranked.length) {
      host.innerHTML = `<p class="muted">Nothing at Kroger or Walmart for that name.</p>`;
      return;
    }
    host.innerHTML = ranked
      .slice(0, 8)
      .map((tile) => {
        const variant = (Array.isArray(tile.variants) && tile.variants.find((item) => item.id === tile.defaultVariantId)) || tile.variants?.[0] || tile;
        const id = variant.id || tile.id;
        if (!id) return "";
        productsById.set(id, { ...tile, ...variant, id, familyName: tile.familyName || variant.name });
        const label = productDisplayName(tile, variant);
        const offers = [];
        for (const offer of [...(variant.offers || []), ...(tile.offers || [])]) {
          const storeName = String(offer?.storeName || "").trim();
          if (storeName && !offers.some((row) => row.storeName === storeName)) offers.push({ storeName });
        }
        if (!offers.length) {
          const storeName = String(variant.bestOffer?.storeName || tile.bestOffer?.storeName || variant.storeName || tile.storeName || "").trim();
          if (storeName) offers.push({ storeName });
        }
        const rows = offers.length ? offers : [{ storeName: "" }];
        return rows
          .map((offer) => `<button type="button" data-needs-pick="${escapeHtml(id)}" data-needs-id="${escapeHtml(listId)}">${escapeHtml(label)}${offer.storeName ? ` at ${escapeHtml(offer.storeName)}` : ""}</button>`)
          .join("");
      })
      .join("");
  } catch {
    host.innerHTML = `<p class="muted">Couldn't search ${both ? "those stores" : escapeHtml(store)}.</p>`;
  }
}

function openNeedsInput() {
  const rows = [...list.values()].filter((entry) => entry.needsInput === true);
  if (!rows.length || sessionStorage.getItem("gg-needs-skip") === "1") return false;
  let dialog = document.getElementById("needs-input");
  if (!(dialog instanceof HTMLDialogElement)) {
    dialog = document.createElement("dialog");
    dialog.id = "needs-input";
    dialog.className = "sheet needs-sheet";
    document.body.appendChild(dialog);
  }
  const items = rows
    .map((entry) => {
      const name = entry.product?.familyName || entry.product?.name || "Item";
      const id = entry.itemId || entry.product?.id;
      return `<li class="needs-row" data-needs-row="${escapeHtml(id)}"><span>${escapeHtml(name)}</span>
        <button type="button" data-needs-search="both" data-needs-name="${escapeHtml(name)}" data-needs-id="${escapeHtml(id)}">Search</button>
        <div class="needs-results" hidden></div>
        <button type="button" data-needs-remove="${escapeHtml(id)}">Remove</button>
        <button type="button" data-needs-keep="${escapeHtml(id)}">Keep as-is</button></li>`;
    })
    .join("");
  dialog.innerHTML = `<div class="sheet-body"><h2>Needs your input</h2><p>These items are not matched yet. Search a store, keep them, or remove them, then continue to Review.</p><ul>${items}</ul><button type="button" class="primary" id="needs-continue">Continue to Review</button></div>`;
  dialog.showModal();
  dialog.querySelector("#needs-continue")?.addEventListener("click", () => {
    sessionStorage.setItem("gg-needs-skip", "1");
    dialog.close();
    showStep("plan");
  });
  dialog.onclick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const search = target?.closest("[data-needs-search]");
    if (search) {
      const name = search.getAttribute("data-needs-name") || "";
      const store = search.getAttribute("data-needs-search") || "";
      const row = search.closest(".needs-row");
      const host = row?.querySelector(".needs-results");
      if (host) void fillNeedsSearch(name, store, search.getAttribute("data-needs-id") || "", host);
      return;
    }
    const pick = target?.closest("[data-needs-pick]");
    if (pick) {
      const id = pick.getAttribute("data-needs-id") || "";
      const productId = pick.getAttribute("data-needs-pick") || "";
      const product = productsById.get(productId);
      const entry = list.get(id);
      if (product && entry) {
        const name = entry.product?.familyName || entry.product?.name || "";
        entry.needsInput = false;
        entry.product = { ...entry.product, ...product, id: product.id };
        rememberResolvedNeed(name);
        if (lastOptimize?.unavailable) {
          lastOptimize.unavailable = lastOptimize.unavailable.filter((row) => !guideNamesMatch(name, row));
        }
        saveList();
        betaEvent("match_changed");
      }
      const left = [...list.values()].filter((row) => row.needsInput === true);
      if (!left.length) {
        sessionStorage.setItem("gg-needs-skip", "1");
        dialog.close();
        showStep("plan");
      } else openNeedsInput();
      return;
    }
    const remove = target?.closest("[data-needs-remove]")?.getAttribute("data-needs-remove");
    const keep = target?.closest("[data-needs-keep]")?.getAttribute("data-needs-keep");
    if (keep) {
      const entry = list.get(keep);
      if (entry) {
        entry.needsInput = false;
        rememberResolvedNeed(entry.product?.familyName || entry.product?.name || "");
        saveList();
      }
    }
    if (remove) setQuantity(remove, 0);
    if (keep || remove) {
      const left = [...list.values()].filter((entry) => entry.needsInput === true);
      if (!left.length) {
        sessionStorage.setItem("gg-needs-skip", "1");
        dialog.close();
        showStep("plan");
      } else openNeedsInput();
    }
  };
  return true;
}

async function bootApp() {
  const stepAtStart = document.body.dataset.step || "add";
  migrateUnstarredUsuals(localStorage);
  const earlyStep = chooseBootStep();
  if (earlyStep !== "add") showStep(earlyStep, "boot");
  listenForTripTabs();
  hydrateListFromStorage();
  const factory = typeof indexedDB !== "undefined" ? indexedDB : null;
  if (list.size === 0) {
    const merged = richerTrip(await readTripDb(factory), readHandoffTrip(localStorage));
    let clearedAt = 0;
    try {
      clearedAt = Number(JSON.parse(localStorage.getItem("gg-trip-cleared") || "null")?.at) || 0;
    } catch {
      clearedAt = 0;
    }
    const saved = restoreWouldResurrect(merged, Math.max(readCompletedAt(localStorage), clearedAt)) ? null : merged;
    if (saved?.items?.length) {
      try {
        localStorage.setItem(LIST_KEY, JSON.stringify(saved.items));
      } catch {
        /* private browsing */
      }
      hydrateListFromStorage();
      if (saved.plan) lastOptimize = saved.plan;
      if (saved.step) idbBootStep = saved.step;
    }
  }
  renderEstimate();
  paintPastTrips();
  toastShellUpdate();
  watchShellUpdates();
  applyTheme(localStorage.getItem(THEME_KEY) || "system");
  bindKeyboardInset();
  $("dept-chips")?.addEventListener("scroll", syncChipHint, { passive: true });
  paintStarterLists();
  paintUsuals();
  paintPlanBar();
  zipEl.value = localStorage.getItem(ZIP_KEY) || "";
  paintZipPlace();
  paintStorePicker();
  void loadLocalBanner();
  browseOpen = true;
  syncBrowse();
  if (flowStep === "add") void loadPage(true);
  const savedArea = outOfAreaMessage(normalizeZip(zipEl.value));
  if (savedArea) showZipStatus(savedArea, "error");
  syncDrawerMode();
  allowSubsEl.checked = localStorage.getItem(SUBS_KEY) === "1";
  const accountSubs = $("account-allow-subs");
  if (accountSubs instanceof HTMLInputElement) accountSubs.checked = allowSubsEl.checked;
  if (listAlertsEl) listAlertsEl.checked = localStorage.getItem(ALERTS_KEY) === "1";
  const nameEl = $("display-name");
  if (nameEl) nameEl.value = localStorage.getItem(NAME_KEY) || "";
  const urlToken = listTokenFromPath(window.location.pathname);
  let savedRows = [];
  try {
    savedRows = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
  } catch {
    savedRows = [];
  }
  listLoading = !urlToken && Array.isArray(savedRows) && savedRows.some((row) => row?.id || row?.itemId);
  renderEstimate();
  if (typeof navigator !== "undefined" && navigator.onLine === false && restoreOfflineTrip()) {
    showCatalogError("You're offline. This trip is saved on this phone.");
    if (resultCountEl) resultCountEl.textContent = "Saved on this device";
    listLoading = false;
    listReady = true;
    guideHydrated = true;
    guide?.sync?.();
    return;
  }
  try {
    const deptResponse = await fetch(apiUrl("/api/catalog/departments"));
    if (!deptResponse.ok) throw new Error(`Departments failed (${deptResponse.status})`);
    const deptBody = await deptResponse.json();
    departments = deptBody.departments ?? [];
  } catch (error) {
    departments = [];
    const kind = networkKind(error, navigator.onLine) || "network";
    const state = emptyState(kind);
    if (gridEl) {
      gridEl.innerHTML = emptyStateMarkup(state, escapeHtml, "alert");
      resultCountEl.textContent = state.title;
    }
  }
  renderDepartments();
  const savedShare = readStoredJson(SHARE_KEY)?.shareToken;
  const ownedShare = readOwned()?.shareToken;
  if (urlToken) {
    const sameList = savedShare === urlToken || ownedShare === urlToken;
    if (sameList) await restoreList();
    await openSharedList(urlToken, { mergeLocal: sameList, present: true });
  } else {
    await restoreList();
    const resumeToken = savedShare || ownedShare;
    if (resumeToken) await openSharedList(resumeToken, { mergeLocal: true });
  }
  listLoading = false;
  listReady = true;
  renderEstimate();
  saveList();
  await loadAccount();
  guideHydrated = true;
  guide?.sync?.();
  await loadBilling();
  await refreshAlerts();
  await loadPushStatus();
  syncBrowse();
  paintKrogerConnected(krogerConnectedNow());
  void refreshKrogerFromServer();
  const browserPlugin = window.Capacitor?.Plugins?.Browser;
  if (isNative() && browserPlugin?.addListener) {
    void browserPlugin.addListener("browserFinished", () => {
      sawAppHidden = true;
      markWalmartCartLeft(localStorage);
      maybeShowReturnPrompt("browser-finished");
    });
  }
  const version = document.getElementById("app-version");
  if (version) {
    const baked = String(document.querySelector('meta[name="gg-build"]')?.getAttribute("content") || "").trim();
    const bakedSha = /^[0-9a-f]{7,}$/i.test(baked) ? baked.slice(0, 7) : "";
    version.textContent = bakedSha ? `${SHELL_CACHE} · ${bakedSha}` : SHELL_CACHE;
    void fetch(apiUrl("/api/version"), { cache: "no-store" })
      .then((response) => response.json())
      .then((body) => {
        const sha = String(body?.sha || "").trim();
        if (!/^[0-9a-f]{7}$/i.test(sha)) return;
        version.textContent = `${body?.shell || SHELL_CACHE} · ${sha}`;
      })
      .catch(() => undefined);
  }
  window.setInterval(() => void refreshAlerts(), 60_000);
  const movedDuringBoot = (document.body.dataset.step || "add") !== stepAtStart;
  if (pendingKrogerReturn) {
    const parsed = pendingKrogerReturn;
    pendingKrogerReturn = null;
    finishKrogerReturn(parsed);
  } else if (!movedDuringBoot) {
    const step = chooseBootStep();
    if (step !== "add") showStep(step, "boot");
    else {
      tabGuard = settleTabBoot(tabGuard);
      syncStepVisibility();
    }
  }
  document.body.dataset.boot = "done";
  maybeShowWalmartReturn("boot");
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    noteAppHidden();
    markWalmartCartLeft(localStorage);
    returnWatch = returnPromptDecision(returnWatch, {
      source: "visibility",
      visibility: "hidden",
      now: Date.now(),
    }).state;
    return;
  }
  noteAppVisible();
  maybeShowReturnPrompt("visibility");
});

window.addEventListener("pageshow", () => {
  maybeShowWalmartReturn("pageshow");
});

window.addEventListener("focus", onWalmartFocusReturn);

function onWalmartFocusReturn() {
  if (document.visibilityState !== "visible") return;
  maybeShowWalmartReturn("focus");
}

const pullHost = document.querySelector(".catalog");
pullHost?.addEventListener(
  "touchstart",
  (event) => {
    const touched = event.target instanceof Element ? event.target : null;
    const blocked =
      !pullAllowed({ sheetOpen: Boolean(document.querySelector("dialog[open]")), scrollY: window.scrollY }) ||
      touched?.closest("input, textarea, select, button, a, label") ||
      $("app-drawer")?.classList.contains("is-open");
    if (blocked) {
      hidePullStatus();
      return;
    }
    pullActive = true;
    pullStart = event.touches[0]?.clientY ?? null;
    pullTravel = 0;
    syncPullStatus();
  },
  { passive: true }
);
pullHost?.addEventListener(
  "touchmove",
  (event) => {
    if (!pullActive || pullStart == null) return;
    pullTravel = pullDistance(pullStart, event.touches[0]?.clientY ?? pullStart, window.scrollY <= 8);
    syncPullStatus();
  },
  { passive: true }
);
pullHost?.addEventListener("touchend", () => {
  const should = pullActive && pullShouldRefresh(pullTravel);
  hidePullStatus();
  if (should) void refreshPrices();
});
pullHost?.addEventListener("touchcancel", () => {
  hidePullStatus();
});

document.addEventListener("input", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (target) lists().onInput(target);
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "theme-add-form") return;
  event.preventDefault();
  lists().onSubmit(form);
});

document.addEventListener("focusin", (event) => {
  const field = event.target;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
  const y = window.scrollY;
  requestAnimationFrame(() => {
    if (Math.abs(window.scrollY - y) > 80) window.scrollTo(0, y);
  });
});

document.addEventListener("click", (event) => {
  const popup = event.target instanceof Element ? event.target.closest("[data-cart-popup]") : null;
  if (popup) {
    event.preventDefault();
    event.stopPropagation();
    const name = popup.getAttribute("data-cart-popup") || "Cart";
    const lines = document.querySelector(`[data-store="${CSS.escape(name)}"] .review-lines`);
    let dialog = document.getElementById("cart-popup");
    if (!(dialog instanceof HTMLDialogElement)) {
      dialog = document.createElement("dialog");
      dialog.id = "cart-popup";
      dialog.className = "sheet cart-popup";
      dialog.innerHTML = `<form method="dialog" class="sheet-body"><div class="list-head"><h2 id="cart-popup-title"></h2><button type="submit" class="text-btn">Close</button></div><ul id="cart-popup-body" class="review-lines"></ul></form>`;
      document.body.appendChild(dialog);
    }
    const title = dialog.querySelector("#cart-popup-title");
    const body = dialog.querySelector("#cart-popup-body");
    if (title) title.textContent = `${name} cart`;
    if (body) body.innerHTML = lines?.innerHTML || `<li class="muted">Nothing in this cart yet.</li>`;
    if (!dialog.open) dialog.showModal();
    return;
  }
  const button = event.target instanceof Element ? event.target.closest("[data-empty-action]") : null;
  if (!button) return;
  const action = button.getAttribute("data-empty-action");
  if (action === "review") {
    showStep("plan");
  } else if (action === "add-items") {
    openList(false);
    void openAlerts(false);
    showStep("add");
    searchEl.focus();
  } else if (action === "browse") {
    openList(false);
    void openAlerts(false);
    showStep("add");
    openBrowse();
    searchEl.focus();
  } else if (action === "find-stores") {
    $("find-stores")?.click();
  } else if (action === "change-zip") {
    openDrawer({ focus: "zip" });
  } else if (action === "retry-aisle") {
    void loadPage(true);
  } else if (action === "clear-search") {
    query = "";
    searchEl.value = "";
    closeSuggestions();
    syncBrowse();
    if (browseOpen) void loadPage(true);
    else if (gridEl) gridEl.innerHTML = "";
    searchEl.focus();
  } else if (action === "clear-filters") {
    activeDepartment = "all";
    query = "";
    searchEl.value = "";
    closeSuggestions();
    renderDepartments();
    $("filters-clear")?.click();
  } else if (action === "retry") {
    void loadPage(true);
  } else if (action === "retry-alerts") {
    void refreshAlerts().then(() => paintAlertList());
  } else if (action === "retry-share") {
    if (shareProblemToken) void openSharedList(shareProblemToken);
  } else if (action === "edit-zip") {
    $("trip-back")?.click();
    zipEl.focus();
  } else if (action === "enable-alerts") {
    if (listAlertsEl?.disabled) {
      toast("Coming soon");
      return;
    }
    if (listAlertsEl && !listAlertsEl.checked) {
      listAlertsEl.checked = true;
      listAlertsEl.dispatchEvent(new Event("change"));
    }
    void openAlerts(false);
    openList(true);
    listAlertsEl?.focus();
  } else if (action === "see-pro") {
    openPaywall();
  }
});

window.addEventListener("popstate", () => {
  if (productDialog?.open) closeProductDetail(true);
  consumeKrogerReturn();
});

const welcome = mountWelcome({
  isNative,
  apiUrl,
  fetch: (...args) => globalThis.fetch(...args),
  getZip: () => normalizeZip(zipEl.value),
  setZip: (zip) => applyZip(zip),
  focusZip: () => focusZipField(),
  readCoords: readDeviceCoords,
  openAuthorize,
  toast,
  krogerKnownConnected: () => krogerConnectedNow(),
  themeLabel: () => themeButtonLabel(document.documentElement.dataset.theme || "system", window.matchMedia("(prefers-color-scheme: dark)").matches),
  cycleTheme: () => applyTheme(nextTheme(document.documentElement.dataset.theme || "system")),
  accountsEnabled: () => Boolean(authStatus?.enabled),
  signedIn: () => Boolean(accountState?.id),
  getBilling: () => billingStatus,
});

function finishProfile(profile) {
  localStorage.setItem(ONBOARDING_KEY, "1");
  migrateUnstarredUsuals(localStorage);
  paintUsuals();
  const head = defaultHeadcount(profile);
  if (head && !localStorage.getItem("gg-party")) localStorage.setItem("gg-party", String(head));
  const stops = profile?.style?.stops;
  if (!tripEdits.planChosen && (stops === "1" || stops === "2")) tripEdits = { ...tripEdits, planMode: "fewer" };
  scheduleAccountSync();
  const savedZip = normalizeZip(zipEl?.value || localStorage.getItem(ZIP_KEY) || "");
  if (savedZip && zipEl && zipEl.value !== savedZip) zipEl.value = savedZip;
  paintZipPill();
  if (flowStep === "add") void loadPage(true);
}

async function postImport(path, body, onProgress) {
  const zip = currentCatalogZip();
  const sent = zip && body && typeof body === "object" && !Array.isArray(body) ? { ...body, zipCode: zip } : body;
  const response = await fetch(apiUrl(path), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-device-id": deviceId(),
    },
    body: JSON.stringify(sent),
  });
  const type = response.headers.get("content-type") || "";
  if (type.includes("ndjson")) {
    const streamed = await readNdjsonResponse(response, onProgress);
    if (response.ok && path === "/api/import/receipt") betaEvent("receipt_imported");
    return streamed;
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok && !payload?.receipt && !payload?.lines) {
    throw new Error(payload?.error || "We couldn't read that.");
  }
  if (path === "/api/import/receipt" && (response.ok || payload?.receipt || payload?.lines)) betaEvent("receipt_imported");
  return payload;
}

let shelfFollowUp = null;

function withoutFamily(text, family) {
  return parseNeedItems(text)
    .filter((item) => item.family !== family)
    .map((item) => item.raw)
    .join(", ");
}

async function addShelfItems(text) {
  let pending = text;
  shelfFollowUp = async (family, extra) => {
    if (extra?.cancelled) {
      shelfFollowUp = null;
      return;
    }
    if (family) {
      const pref = getUserProfile(localStorage).categoryPreferences?.[family];
      if (!pref || pref.mode === "skip") pending = withoutFamily(pending, family);
    }
    if (!pending.trim()) {
      shelfFollowUp = null;
      return;
    }
    const result = await addFromPreferences(pending, { prompt: false });
    let next = result?.ask?.[0]?.family || "";
    if (family && next === family) {
      pending = withoutFamily(pending, family);
      if (!pending.trim()) {
        shelfFollowUp = null;
        return;
      }
      return shelfFollowUp(null);
    }
    if (!next) {
      shelfFollowUp = null;
      return;
    }
    const label = result.ask[0]?.raw || familyLabel(next) || next;
    toast(`Which ${label}? Pick it once and we'll remember.`);
    profileUi?.openCategory?.(next);
  };
  return shelfFollowUp(null);
}

profileUi = mountProfileOnboarding({
  storage: localStorage,
  toast,
  onLazyDone(family, extra) {
    void shelfFollowUp?.(family, extra);
  },
  getZip: () => zipEl?.value || localStorage.getItem(ZIP_KEY) || "",
  setZip: (zip) => applyZip(zip, { reload: false }),
  locateZip: () => zipFromLocation(),
  holdGuide: () => guide?.holdAfterImport?.(),
  addLearnedLines: async (lines) => {
    guide?.holdAfterImport?.();
    const rows = lines || [];
    let added = 0;
    for (const line of rows) {
      const brand = String(line.brand || "").trim();
      const itemName = String(line.name || "").trim();
      if (!brand && !itemName) continue;
      const name = joinBrandName(brand, itemName);
      const qty = Math.max(1, Math.min(99, Math.floor(Number(line.quantity) || 1)));
      addProduct(customCatalogProduct(name), qty, { quiet: true, skipAsk: true });
      added += 1;
    }
    showStep("add");
    renderEstimate();
    toast(added === 1 ? "Added 1 item." : added ? `Added ${added} items.` : "Nothing new to add.");
    if (added) void planTrip({ stay: true, quiet: true });
  },
  readReceipts: async ({ text, files, onProgress } = {}) => {
    let photo = false;
    try {
      const status = await fetch(apiUrl("/api/import/status"), { cache: "no-store" });
      if (status.ok) photo = Boolean((await status.json()).photo);
    } catch {
      photo = false;
    }
    const result = await readReceiptBatch(
      {
        photo,
        onProgress,
        postPhoto: async (file) => postImport("/api/import/photo", { imageBase64: await fileToBase64(file), mimeType: file.type || "image/jpeg" }),
        postPdf: async (file, onFile) =>
          postImport("/api/import/pdf", { pdfBase64: await fileToBase64(file), progress: true }, (event) => {
            onFile?.(event);
            onProgress?.(event);
          }),
        postText: async (value) => postImport("/api/import/receipt", { text: value }),
        postLines: async (lines) => postImport("/api/import/receipt", { lines }),
      },
      { text, files }
    );
    proveLatestTripFromReceipt(result);
    return result;
  },
  readLines: (lines) => postImport("/api/import/receipt", { lines }),
  loadStaple: async (search, timeout = 8000) => {
    const browse = pricedApi(`/api/catalog/browse?q=${encodeURIComponent(search)}&limit=24`);
    if (!browse) return [];
    const response = await fetchBrowse(browse, {}, timeout);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "The aisle is busy.");
    const want = familyFromQuery(search);
    const matched = want ? selectStapleTiles(body.items || [], want, 12, search) : body.items || [];
    return matched.map((tile) => {
      const variant = Array.isArray(tile.variants) && tile.variants.length
        ? tile.variants.find((item) => item.id === tile.defaultVariantId) || tile.variants[0]
        : tile;
      return {
        id: variant.id || tile.id,
        name: tile.familyName || variant.name || tile.name,
        familyName: tile.familyName || variant.familyName || tile.name,
        brand: variant.brand || tile.brand || "",
        sizeLabel: variant.variantLabel || variant.sizeLabel || variant.label || "",
        imageUrl: (variant.imageUrls || tile.imageUrls || [])[0] || "",
        imageUrls: variant.imageUrls || tile.imageUrls || [],
        catalogName: variant.catalogName || variant.name || tile.catalogName || tile.name,
        variants: tile.variants || [],
        upc: variant.upc || tile.upc || "",
      };
    });
  },
  onDone: finishProfile,
});

alwaysPrompt = mountAlwaysPrompt({
  storage: localStorage,
  onAnswer(choice, product) {
    const profile = getUserProfile(localStorage);
    const next = choice === "always" ? learnCategoryFromProduct(acceptAlways(profile, product, "add"), product) : declineAlways(profile, product);
    saveUserProfile(localStorage, next);
    scheduleAccountSync();
    myProducts?.paint?.();
  },
});

myProducts = mountMyProducts({
  storage: localStorage,
  onEditProfile: () => profileUi?.openEditor(),
  onReview: () => profileUi?.openFavorites?.(),
  onEditCategory: (family) => profileUi?.openCategory?.(family),
  onChange: () => scheduleAccountSync(),
});

$("cart-ready-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  $("cart-ready")?.close();
});
$("cart-ready-retry")?.addEventListener("click", () => {
  $("cart-ready")?.close();
  const retry = krogerRetry;
  krogerRetry = null;
  if (typeof retry === "function") retry();
});
$("drawer-profile")?.addEventListener("click", () => {
  closeDrawer();
  profileUi?.openEditor();
});
$("drawer-buy")?.addEventListener("click", () => {
  closeDrawer();
  profileUi?.openFavorites?.();
});
$("drawer-products")?.addEventListener("click", () => {
  closeDrawer();
  myProducts?.open();
});

function guideView() {
  let plans = null;
  let mode = "spread";
  try {
    const state = reviewState();
    plans = state?.plans || null;
    mode = state?.mode || "spread";
  } catch {
    plans = null;
  }
  const showingSavingsCard = flowStep === "plan" && mode !== "single" && !tripEdits.keepSplit && Boolean(savingsNudge(plans));
  const pricedAt = Number(lastOptimize?.pricedAt) || readPlanCache(localStorage)?.savedAt || 0;
  const unfound = unmatchedItemNames(lastOptimize);
  return {
    step: flowStep,
    itemCount: list.size,
    listNames: [...list.values()].map((entry) => String(entry?.product?.familyName || entry?.product?.catalogName || entry?.product?.name || "")),
    usuals: readUsuals(localStorage).map((row) => ({ name: row.name, times: row.times })),
    savingsCard: showingSavingsCard,
    pricesLabel: pricesUpdatedLabel(pricedAt, Date.now()),
    unfound,
    search: unfound[0] ? unfoundSearchLinks(unfound[0]) : null,
    hydrating: !guideHydrated,
  };
}

function guideNameOnList(name) {
  for (const entry of list.values()) {
    const have = entry?.product?.familyName || entry?.product?.catalogName || entry?.product?.name || "";
    if (guideNamesMatch(name, have)) return true;
  }
  return false;
}

function onGuideAction(action, detail = {}) {
  if (action === "later") return;
  if (action === "focus-ask") {
    showStep("add");
    document.getElementById("import-dialog")?.close();
    window.scrollTo(0, 0);
    openBrowse();
    const search = document.getElementById("search");
    if (search instanceof HTMLElement) {
      const focusSearch = () => {
        if (document.activeElement !== search) search.focus();
      };
      focusSearch();
      // Hiding the guide chip moves focus after this click. Focus again once that settles.
      setTimeout(focusSearch, 0);
    }
    return;
  }
  if (action === "commit-picks") {
    const names = (detail.names || []).filter((name) => name && !guideNameOnList(name));
    for (const name of names) addProduct(customCatalogProduct(name), 1, { quiet: true, skipAsk: true, source: "guide" });
    showStep("add");
    if (!names.length) toast("Choose at least one item.");
    else toast(names.length === 1 ? "Added 1 item." : `Added ${names.length} items.`);
    return;
  }
  if (action === "use-usuals") {
    showStep("add");
    usualsOpen = true;
    paintUsuals();
    const rows = readUsuals(localStorage);
    if (!rows.length) {
      toast("No usuals yet. A starter list is just below.");
      $("start-here")?.scrollIntoView({ block: "start" });
      return;
    }
    void addUsualList();
    return;
  }
  if (action === "upload-receipt") {
    importer?.open?.("home");
    document.getElementById("import-file")?.click();
    return;
  }
  if (action === "pick-receipt") {
    toast("Choose the items on the card, then tap Add selected.");
    return;
  }
  if (action === "add-usual") {
    const row = readUsuals(localStorage).find((item) => guideNamesMatch(item.name, detail.name));
    if (row) void addOneUsual(row);
    else if (detail.name) addProduct(customCatalogProduct(detail.name), 1, { quiet: false, skipAsk: true, source: "guide" });
    return;
  }
  if (action === "review") {
    showStep("plan");
    return;
  }
  if (action === "open-search") {
    const fold = document.querySelector("[data-unfound]");
    if (fold instanceof HTMLElement) fold.scrollIntoView({ block: "nearest" });
    matchSheet?.open?.(detail.name || "");
    return;
  }
  if (action === "save-list") {
    const captured = completedListSave;
    completedListSave = null;
    const items = captured?.length ? captured : listRowsForSave();
    if (!items.length) {
      toast("Nothing on the list to save yet.");
      return;
    }
    rememberUsuals(localStorage, items, Date.now(), { star: true });
    paintUsuals();
    toast("Saved for the next Shopping list.");
  }
}

guide = mountGuide({
  storage: localStorage,
  getState: guideView,
  onAction: onGuideAction,
  onQuiet() {
    importer?.stopListening?.();
  },
});

matchSheet = mountMatchSheet({
  apiUrl,
  fetchBrowse,
  isStarred(product, title) {
    return readStarredUsuals(localStorage).some(
      (row) =>
        usualKey(row) ===
        usualKey({
          catalogId: product?.id,
          name: title || product?.name,
          flavor: product?.flavorLabel || "",
          size: product?.sizeLabel || "",
        })
    );
  },
  onStar(product) {
    const title = productDisplayName(product, product);
    const on = toggleStarredUsual(localStorage, {
      name: title,
      brand: product?.brand || "",
      catalogId: product?.id || "",
      flavor: product?.flavorLabel || "",
      size: product?.sizeLabel || "",
    });
    toast(on ? "Marked as favorite" : "Removed from favorites");
    return on;
  },
  onPick(product, name, store, options = {}) {
    const wanted = String(name || "").trim();
    for (const [id, entry] of [...list]) {
      const labels = [entry?.product?.name, entry?.product?.familyName, entry?.product?.catalogName].filter(Boolean);
      if (labels.some((label) => guideNamesMatch(wanted, label))) list.delete(id);
    }
    addProduct(product, 1, {
      quiet: true,
      source: "match",
      skipAsk: true,
      skipLearn: !options.favorite,
      lock: Boolean(options.favorite),
      preferredStore: store || "",
    });
    betaEvent("match_changed");
    if (options.favorite) {
      const next = learnCategoryFromProduct(acceptAlways(getUserProfile(localStorage), product, "match"), product);
      saveUserProfile(localStorage, next);
      scheduleAccountSync();
      toast("Marked as favorite");
    }
    const added = findListEntry(product.id);
    if (added && store) added.preferredStore = store;
    const offer = (Array.isArray(product.offers) ? product.offers : product.bestOffer ? [product.bestOffer] : []).find((row) =>
      store ? String(row?.storeName || "").trim().toLowerCase() === String(store).trim().toLowerCase() : Number(row?.price) > 0
    );
    const catalogPrice = Number(offer?.price ?? product.bestOffer?.price ?? product.price);
    const title = productDisplayName(product, product) || String(wanted || "Item");
    const lineId = `pref-${product.id || title}`;
    const placed = placePickedLine(document, {
      storeName: store || offer?.storeName || "",
      lineId,
      title,
      price: Number.isFinite(catalogPrice) && catalogPrice > 0 ? catalogPrice : undefined,
      quantity: 1,
    });
    if (placed.placed && wanted && Array.isArray(lastOptimize?.unavailable)) {
      lastOptimize.unavailable = lastOptimize.unavailable.filter((row) => !guideNamesMatch(wanted, row));
      lastOptimize.toFindInStore = toFindRecords(lastOptimize.unavailable);
      const unfound = document.querySelector("[data-unfound]");
      if (unfound instanceof HTMLElement) {
        const needle = wanted.toLowerCase();
        for (const row of [...unfound.querySelectorAll("li")]) {
          if ((row.textContent || "").toLowerCase().includes(needle)) row.remove();
        }
        const left = unfound.querySelectorAll("li").length;
        const heading = unfound.querySelector("h3");
        if (heading) heading.textContent = left === 1 ? "1 item to find in store" : `${left} items to find in store`;
        if (!left) unfound.remove();
      }
    }
    saveList();
    if (lastOptimize) pinPreferredStores(lastOptimize);
    if (flowStep === "plan") void planTrip({ stay: true });
    else if (flowStep === "shop") renderShop();
    toast(store ? `Added to the ${store} cart.` : "Added that match.");
  },
});

importer = mountImport({
  onStatus(importStatus) {
    const hint = $("ask-hint");
    if (hint && importStatus && importStatus.ai === false) {
      hint.textContent = "A product like milk, or a list like bread, milk, eggs. Grocery Gitter learns what you buy over time.";
    }
    const diagnostics = $("account-diagnostics");
    if (diagnostics) diagnostics.hidden = !(importStatus && importStatus.ai === false);
  },
  offerDiets: () => Boolean(profileUi?.shouldAskDiets?.()),
  onAddDiets: () => profileUi?.openDietPrompt?.(),
  async onSpoken(text) {
    const items = parseNeedItems(text);
    if (!items.some((item) => item.family) && !isPreferenceList(text)) return false;
    await addFromPreferences(text);
    return true;
  },
  addProduct,
  showStep,
  remember(items) {
    rememberUsuals(localStorage, items);
    paintUsuals();
  },
  apiUrl,
  fetchBrowse,
  toast,
  holdForReceiptSheet() {
    return Boolean(guide?.openOverImport?.());
  },
  persistList() {
    saveList();
  },
  mediaUrl,
  askConstraints() {
    return profileToConstraints(getUserProfile(localStorage));
  },
  shapeReview(review) {
    return shapeImportReview(review, getUserProfile(localStorage));
  },
  isOnList(product, name) {
    if (product?.id && findListEntry(product.id)) return true;
    const wanted = String(name || product?.name || product?.familyName || "").trim().toLowerCase();
    if (!wanted) return false;
    for (const entry of list.values()) {
      const labels = [entry.product?.name, entry.product?.familyName, entry.product?.catalogName]
        .map((value) => String(value || "").trim().toLowerCase())
        .filter(Boolean);
      if (labels.some((label) => label === wanted || label.includes(wanted) || wanted.includes(label))) return true;
    }
    return false;
  },
  prepareAdd(item, product) {
    const profile = getUserProfile(localStorage);
    const shelf = [product, ...(item.choices || []).map((choice) => choice.product).filter(Boolean)];
    const resolved = resolveProductPreference({ profile, query: item.name || product?.name || "", products: shelf });
    if (resolved.status === "excluded") return null;
    if (resolved.product && (resolved.status === "preferred" || resolved.status === "swapped" || resolved.status === "brand")) {
      return { product: resolved.product, options: { quiet: true, preference: resolved, source: "import", skipAsk: true } };
    }
    return { product, options: { quiet: true, source: "import", skipAsk: true } };
  },
});

mountShelfScan({
  apiUrl,
  toast,
  addNeeds(text) {
    if (listIsLocked()) {
      toast("This list is view-only.");
      return;
    }
    return Promise.resolve(addShelfItems(text)).finally(() => paintRestock());
  },
});

bindAppTabs({
  openList,
  openDrawer,
  closeDrawer,
  showStep,
});

void boot().finally(() => {
  void hideSplash();
});

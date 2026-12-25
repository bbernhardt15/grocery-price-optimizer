export type ThemeChoice = "light" | "dark" | "system";
export type TabId = "shop" | "list" | "compare" | "account";

export type Department = {
  id: string;
  name: string;
};

export type CatalogOffer = {
  storeName: string;
  price: number;
  unitPrice?: number;
  unitPriceText?: string;
  onSale?: boolean;
  regularPrice?: number;
  priceSource?: string;
};

export type BrowseItem = {
  id: string;
  upc?: string;
  name: string;
  brand: string;
  departmentId: string;
  departmentName: string;
  sizeLabel?: string;
  offers: CatalogOffer[];
  bestOffer: CatalogOffer;
  typicalPrice?: number;
  priceFrom?: number;
};

export type BrowsePage = {
  items: BrowseItem[];
  total: number;
  nextCursor: string | null;
  warnings: string[];
  catalogSource?: string;
};

export type ListItem = {
  id: string;
  name: string;
  brand?: string;
  sizeLabel?: string;
  departmentId?: string;
  departmentName?: string;
  quantity: number;
  checked: boolean;
  upc?: string;
  catalogId?: string;
};

export type BannerInfo = {
  zip: string;
  name: string;
  cartUrl?: string;
};

export type BillingStatus = {
  enforced: boolean;
  plan: string;
  pro: boolean;
  limits: {
    multiStore: boolean;
    cartHandoffs: boolean;
  };
};

export type ItemOffer = {
  storeName: string;
  name: string;
  price: number;
  priceSeenAt?: string;
};

export type PickedItem = {
  query: string;
  name: string;
  brand: string;
  storeName: string;
  price: number;
  quantity: number;
  itemTotal: number;
  unitPriceText?: string;
  size?: string;
  department?: string;
  priceSeenAt?: string;
  offers?: ItemOffer[];
  upc?: string;
  productId?: string;
};

export type StoreHandoffAction = {
  type: string;
  label: string;
  url?: string;
  status: string;
  detail?: string;
  fallbackUrl?: string;
};

export type PlanStore = {
  storeName: string;
  items: PickedItem[];
  subtotal: number;
  itemCount?: number;
  handoff?: {
    action: StoreHandoffAction;
    coupon?: { label?: string; url?: string };
    priceLabel?: string;
  };
  nearbyStore?: { name?: string; city?: string };
};

export type OptimizePlan = {
  stores: PlanStore[];
  unavailable: string[];
  total: number;
  tripPlan?: { summary: string; storeCount: number; itemCount: number };
  entitlement?: { plan: string; limited: string[] } | null;
  pricingWarning?: string;
  krogerStoreNote?: string;
  zipCode?: string;
  partial?: boolean;
};

export type ImportReviewItem = {
  name: string;
  quantity: number;
  brand?: string;
  size?: string;
  upc?: string;
  accepted?: boolean;
};

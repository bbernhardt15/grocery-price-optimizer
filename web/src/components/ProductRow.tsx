import { formatMoney, formatUnitPrice, savingsAmount } from "../lib/money";
import type { BrowseItem } from "../lib/types";

type Props = {
  item: BrowseItem;
  quantity: number;
  onAdd: () => void;
  onQty: (quantity: number) => void;
};

export function ProductRow({ item, quantity, onAdd, onQty }: Props) {
  const offer = item.bestOffer;
  const unit = formatUnitPrice(offer);
  const saved = savingsAmount(offer?.regularPrice, offer?.price ?? 0);
  const meta = [item.brand, item.sizeLabel].filter(Boolean).join(" · ");

  return (
    <article class="row" data-product-row>
      <div>
        <h2 class="row-name">{item.name}</h2>
        {meta ? <p class="row-meta">{meta}</p> : null}
        <p class="row-price-line">
          {offer?.storeName ? <span class="pill">{offer.storeName}</span> : null}{" "}
          <span class="price">{formatMoney(offer?.price)}</span>
          {unit ? <span> · {unit}</span> : null}{" "}
          {saved ? <span class="save">Save {formatMoney(saved)}</span> : null}
        </p>
      </div>
      <div class="row-side">
        {quantity > 0 ? (
          <div class="stepper">
            <button type="button" class="ghost" aria-label={`Decrease ${item.name}`} onClick={() => onQty(quantity - 1)}>
              −
            </button>
            <span>{quantity}</span>
            <button type="button" aria-label={`Increase ${item.name}`} onClick={() => onQty(quantity + 1)}>
              +
            </button>
          </div>
        ) : (
          <button type="button" class="add" aria-label={`Add ${item.name}`} onClick={onAdd}>
            +
          </button>
        )}
      </div>
    </article>
  );
}

export function ProductSkeleton() {
  return (
    <div class="skel" aria-hidden="true">
      <div>
        <div class="bone wide" />
        <div class="bone mid" />
      </div>
      <div class="bone" style={{ width: 36, height: 36, borderRadius: 12 }} />
    </div>
  );
}

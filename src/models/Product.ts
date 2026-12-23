import mongoose, { Schema, InferSchemaType } from "mongoose";

const groceryUnits = ["oz", "lbs", "count", "g", "kg", "ml", "l", "gal"] as const;

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    storeName: { type: String, required: true, trim: true },
    locationId: { type: String, trim: true, index: true },
    productId: { type: String, trim: true },
    upc: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    /** Raw package size from a retailer API ("12 oz", "1 gal", "18 ct"). */
    size: { type: String, trim: true },
    unit: {
      type: String,
      required: true,
      trim: true,
      enum: groceryUnits,
    },
    // Canonical unit used for price-per-unit comparison (e.g. "oz" when the package is sold in lbs).
    normalizedUnit: {
      type: String,
      required: true,
      trim: true,
      enum: groceryUnits,
    },
    lastUpdated: { type: Date, required: true, default: Date.now },
    /** live = upserted from a retailer API; weekly_ad = flyer/circular; seed = demo catalog / unknown. */
    priceSource: {
      type: String,
      enum: ["live", "weekly_ad", "seed"],
      default: "seed",
      index: true,
    },
    /** Set only when the price source says this selling price is a sale. */
    onSale: { type: Boolean, default: false },
    /** Previous price from that same source, when it is higher than `price`. */
    regularPrice: { type: Number },
    /** YYYY-MM-DD sale end, when the source sent one. */
    saleEndsOn: { type: String, trim: true },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

productSchema.index({ name: 1, brand: 1, storeName: 1, locationId: 1 });
productSchema.index({ name: 1, updatedAt: -1 });
productSchema.index({ name: "text" });
/** Fresh UPC / product-id cache reads used by list pricing. */
productSchema.index({ storeName: 1, upc: 1, updatedAt: -1 });
productSchema.index({ storeName: 1, productId: 1, updatedAt: -1 });
productSchema.index({ upc: 1, updatedAt: -1 });
productSchema.index({ storeName: 1, locationId: 1, price: 1 });

export type ProductDocument = InferSchemaType<typeof productSchema> & {
  _id: mongoose.Types.ObjectId;
  updatedAt: Date;
};

export const Product = mongoose.model("Product", productSchema);

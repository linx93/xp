export type ToyProduct = {
  productId: string;
  sourcePlatform: "jd";
  category: string;
  title: string;
  productUrl: string;
  imageUrl: string | null;
  priceText: string | null;
  priceValue: number | null;
  shopName: string | null;
  popularityLabel: string | null;
  commentCount: number | null;
  commentSummary: string | null;
  positivePoints: string[];
  negativePoints: string[];
  capturedAt: string;
  batchId: string;
};

export type ValidationResult =
  | { ok: true; value: ToyProduct }
  | { ok: false; errors: string[] };

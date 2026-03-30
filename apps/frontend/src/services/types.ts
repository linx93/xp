export type ToyProductSummary = {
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
  capturedAt: string;
  batchId?: string;
};

export type ToyDashboardStats = {
  totalProducts: number;
  totalBatches: number;
  averagePrice: number;
};

export type ToyProductListResponse = {
  total: number;
  items: ToyProductSummary[];
};

export type ToyProductDetailAnalysis = {
  commentSummary: string | null;
  positivePoints: string[];
  negativePoints: string[];
  createdAt: string | null;
};

export type ToyProductDetailResponse = {
  product: ToyProductSummary & { batchId: string };
  analysis: ToyProductDetailAnalysis;
};

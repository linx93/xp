import type { McpServerContext } from "../db/client.ts";

export function getToyProductDetail(server: McpServerContext, productId: string) {
  const product = server.db.prepare(
    `SELECT product_id as productId, source_platform as sourcePlatform, category, title, product_url as productUrl,
            image_url as imageUrl, price_text as priceText, price_value as priceValue, shop_name as shopName,
            popularity_label as popularityLabel, comment_count as commentCount, captured_at as capturedAt, batch_id as batchId
     FROM products WHERE product_id = ?`
  ).get(productId);

  if (!product) return null;

  const analysisRow = server.db.prepare(
    `SELECT comment_summary as commentSummary, positive_points_json as positivePointsJson,
            negative_points_json as negativePointsJson, created_at as createdAt
     FROM product_analysis WHERE product_id = ? ORDER BY created_at DESC LIMIT 1`
  ).get(productId) as
    | { commentSummary: string | null; positivePointsJson: string; negativePointsJson: string; createdAt: string }
    | undefined;

  return {
    product,
    analysis: {
      commentSummary: analysisRow?.commentSummary ?? null,
      positivePoints: JSON.parse(analysisRow?.positivePointsJson ?? "[]"),
      negativePoints: JSON.parse(analysisRow?.negativePointsJson ?? "[]"),
      createdAt: analysisRow?.createdAt ?? null
    }
  };
}

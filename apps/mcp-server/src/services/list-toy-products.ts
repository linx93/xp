import type { McpServerContext } from "../db/client.ts";

export function listToyProducts(server: McpServerContext, input: { limit?: number } = {}) {
  const limit = input.limit ?? 20;
  const totalRow = server.db.prepare(`SELECT COUNT(*) as total FROM products`).get() as { total: number };
  const items = server.db.prepare(
    `SELECT product_id as productId, source_platform as sourcePlatform, category, title, product_url as productUrl,
            image_url as imageUrl, price_text as priceText, price_value as priceValue, shop_name as shopName,
            popularity_label as popularityLabel, comment_count as commentCount, captured_at as capturedAt
     FROM products
     ORDER BY captured_at DESC, product_id ASC
     LIMIT ?`
  ).all(limit);

  return { total: totalRow.total, items };
}

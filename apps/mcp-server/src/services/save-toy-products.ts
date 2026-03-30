import { randomUUID } from "node:crypto";
import type { ToyProduct } from "../../../packages/shared/src/index.ts";
import type { McpServerContext } from "../db/client.ts";

export function saveToyProducts(
  server: McpServerContext,
  input: { sourcePlatform: "jd"; category: string; products: ToyProduct[] }
) {
  const batchId = randomUUID();
  const now = new Date().toISOString();

  server.db.prepare(
    `INSERT INTO crawl_batches (id, source_platform, category, started_at, finished_at, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(batchId, input.sourcePlatform, input.category, now, now, "completed", null);

  const insertProduct = server.db.prepare(
    `INSERT OR REPLACE INTO products (
      id, batch_id, product_id, source_platform, category, title, product_url, image_url,
      price_text, price_value, shop_name, popularity_label, comment_count, captured_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const insertAnalysis = server.db.prepare(
    `INSERT OR REPLACE INTO product_analysis (
      id, product_id, comment_summary, positive_points_json, negative_points_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)`
  );

  for (const product of input.products) {
    insertProduct.run(
      randomUUID(),
      batchId,
      product.productId,
      product.sourcePlatform,
      product.category,
      product.title,
      product.productUrl,
      product.imageUrl,
      product.priceText,
      product.priceValue,
      product.shopName,
      product.popularityLabel,
      product.commentCount,
      product.capturedAt
    );

    insertAnalysis.run(
      randomUUID(),
      product.productId,
      product.commentSummary,
      JSON.stringify(product.positivePoints),
      JSON.stringify(product.negativePoints),
      now
    );
  }

  return { batchId, savedCount: input.products.length };
}

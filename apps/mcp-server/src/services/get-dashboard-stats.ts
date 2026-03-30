import type { McpServerContext } from "../db/client.ts";

export function getToyDashboardStats(server: McpServerContext) {
  const totals = server.db.prepare(
    `SELECT COUNT(*) as totalProducts, COUNT(DISTINCT batch_id) as totalBatches, AVG(price_value) as averagePrice
     FROM products`
  ).get() as { totalProducts: number; totalBatches: number; averagePrice: number | null };

  return {
    totalProducts: totals.totalProducts,
    totalBatches: totals.totalBatches,
    averagePrice: totals.averagePrice === null ? 0 : Number(totals.averagePrice.toFixed(2))
  };
}

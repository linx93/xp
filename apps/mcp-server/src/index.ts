import path from "node:path";
import { ensureDatabase, type McpServerContext } from "./db/client.ts";
import { startApiServer } from "./http-server.ts";
import { crawlJdToyProductsWithBrowser } from "./integrations/jd/crawl-jd-toys-browser.ts";
import { getMcpToolDefinitions, handleMcpRequest } from "./mcp/handle-mcp-request.ts";
import { getToyDashboardStats } from "./services/get-dashboard-stats.ts";
import { getToyProductDetail } from "./services/get-toy-product-detail.ts";
import { listToyProducts } from "./services/list-toy-products.ts";
import { saveToyProducts } from "./services/save-toy-products.ts";
import { isMainModule } from "./utils/is-main-module.ts";

export function createMcpServer(input: { dbPath: string }): McpServerContext {
  return {
    dbPath: input.dbPath,
    db: ensureDatabase(input.dbPath)
  };
}

export {
  crawlJdToyProductsWithBrowser,
  getMcpToolDefinitions,
  getToyDashboardStats,
  getToyProductDetail,
  handleMcpRequest,
  listToyProducts,
  saveToyProducts,
  startApiServer
};

const isMain = isMainModule(import.meta.url);
if (isMain) {
  const dbPath = path.resolve("D:/code/go/xp/data/sqlite/ai-share.sqlite");
  const port = Number(process.env.PORT ?? "3210");
  const server = createMcpServer({ dbPath });
  const api = await startApiServer(server, { port });
  console.log(`AI share MCP API running at http://127.0.0.1:${api.port}`);
  console.log(`Database: ${dbPath}`);
}

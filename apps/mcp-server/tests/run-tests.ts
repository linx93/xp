import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  createMcpServer,
  getToyDashboardStats,
  getToyProductDetail,
  handleMcpRequest,
  listToyProducts,
  saveToyProducts,
  startApiServer
} from "../src/index.ts";
import type { ToyProduct } from "../../../packages/shared/src/index.ts";
import { detectManualGateReasonFromText } from "../src/integrations/jd/browser-manual-gate.ts";
import {
  buildCanonicalJdProductUrl,
  extractJdProductIdFromUrl,
  mapBrowserSnapshotToToyProduct,
  parseCommentCountText,
  parsePriceValue,
  summarizeJdCommentText
} from "../src/integrations/jd/extract-jd-toy-products-from-browser.ts";
import { parseManualTimeoutMs } from "../src/integrations/jd/crawl-jd-toys-browser.ts";
import { isMainModule } from "../src/utils/is-main-module.ts";

function run(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => console.log(`PASS ${name}`));
}

const dbPath = path.resolve("D:/code/go/xp/data/sqlite/test-ai-share.sqlite");
if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);

const protocolDbPath = path.resolve("D:/code/go/xp/data/sqlite/test-ai-share-mcp.sqlite");
if (fs.existsSync(protocolDbPath)) fs.unlinkSync(protocolDbPath);

const server = createMcpServer({ dbPath });
const protocolServer = createMcpServer({ dbPath: protocolDbPath });

const products: ToyProduct[] = [
  {
    productId: "jd-1001",
    sourcePlatform: "jd",
    category: "toys",
    title: "Remote Control Car",
    productUrl: "https://item.jd.com/1001.html",
    imageUrl: "https://img.jd.com/1001.jpg",
    priceText: "59.00",
    priceValue: 59,
    shopName: "Fun Toys Store",
    popularityLabel: "爆款",
    commentCount: 300,
    commentSummary: "Kids like the speed and battery life.",
    positivePoints: ["speed", "battery"],
    negativePoints: ["controller size"],
    capturedAt: "2026-03-29T22:00:00.000Z",
    batchId: "batch-jd-001"
  },
  {
    productId: "jd-1002",
    sourcePlatform: "jd",
    category: "toys",
    title: "Building Blocks Castle",
    productUrl: "https://item.jd.com/1002.html",
    imageUrl: null,
    priceText: "90.00",
    priceValue: 90,
    shopName: "Blocks House",
    popularityLabel: "最受欢迎",
    commentCount: 500,
    commentSummary: "Parents like the design and educational value.",
    positivePoints: ["design", "educational"],
    negativePoints: ["small pieces"],
    capturedAt: "2026-03-29T22:00:00.000Z",
    batchId: "batch-jd-001"
  }
];

await run("isMainModule handles Windows CLI paths for browser crawl", () => {
  const moduleUrl = "file:///D:/code/go/xp/apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts";
  const argvPath = "D:\\code\\go\\xp\\apps\\mcp-server\\src\\integrations\\jd\\crawl-jd-toys-browser.ts";

  assert.equal(isMainModule(moduleUrl, argvPath), true);
});

await run("detectManualGateReasonFromText identifies captcha prompts", () => {
  assert.equal(
    detectManualGateReasonFromText("为了你的账号安全，请完成验证码校验后继续访问"),
    "检测到验证码或安全验证页面"
  );
  assert.equal(
    detectManualGateReasonFromText("京东欢迎登录 登录后即可查看你的订单信息"),
    "检测到登录页面，需要人工登录后继续"
  );
  assert.equal(detectManualGateReasonFromText("你好，请登录 免费注册 京东秒杀"), null);
  assert.equal(detectManualGateReasonFromText("商品列表一切正常"), null);
});

await run("parseManualTimeoutMs normalizes manual takeover wait time", () => {
  assert.equal(parseManualTimeoutMs("15"), 15 * 60 * 1000);
  assert.equal(parseManualTimeoutMs("0"), 10 * 60 * 1000);
  assert.equal(parseManualTimeoutMs(undefined), 10 * 60 * 1000);
});

await run("extractJdProductIdFromUrl reads product ids from JD links", () => {
  assert.equal(extractJdProductIdFromUrl("https://item.jd.com/123456.html"), "123456");
  assert.match(extractJdProductIdFromUrl("https://example.com/toy", "积木玩具"), /^jd-/);
});

await run("buildCanonicalJdProductUrl converts jdcs redirects into JD item pages", () => {
  assert.equal(
    buildCanonicalJdProductUrl("https://jdcs.jd.com/index.action?entry=jd_search&pid=100164913994&seller=x"),
    "https://item.jd.com/100164913994.html"
  );
  assert.equal(
    buildCanonicalJdProductUrl("https://item.jd.com/123456.html"),
    "https://item.jd.com/123456.html"
  );
});

await run("price and comment parsing normalize browser text", () => {
  assert.equal(parsePriceValue("¥ 199.50"), 199.5);
  assert.equal(parsePriceValue(null), null);
  assert.equal(parseCommentCountText("2.3万+评论"), 23000);
  assert.equal(parseCommentCountText("已有128人评论"), 128);
});

await run("summarizeJdCommentText extracts positive and negative points", () => {
  const result = summarizeJdCommentText("质量很好，孩子很喜欢，安装简单，不过价格偏贵");

  assert.equal(result.commentSummary, "质量很好，孩子很喜欢，安装简单");
  assert.deepEqual(result.positivePoints, ["质量很好", "孩子很喜欢", "安装简单"]);
  assert.deepEqual(result.negativePoints, ["不过价格偏贵"]);
});

await run("mapBrowserSnapshotToToyProduct normalizes browser-collected data", () => {
  const product = mapBrowserSnapshotToToyProduct(
    {
      title: "儿童积木玩具大颗粒",
      productUrl: "https://item.jd.com/778899.html",
      imageUrl: "https://img10.360buyimg.com/test.jpg",
      priceText: "¥ 129.00",
      shopName: "京东自营",
      commentCountText: "1.2万+评论",
      commentSummaryText: "颜色鲜艳，拼装简单，不过零件稍少"
    },
    {
      batchId: "browser-batch-001",
      capturedAt: "2026-03-30T08:00:00.000Z"
    }
  );

  assert.equal(product.productId, "778899");
  assert.equal(product.popularityLabel, "热销候选");
  assert.equal(product.priceValue, 129);
  assert.equal(product.commentCount, 12000);
  assert.deepEqual(product.negativePoints, ["不过零件稍少"]);
});

await run("mapBrowserSnapshotToToyProduct sanitizes corrupted popularity labels", () => {
  const product = mapBrowserSnapshotToToyProduct(
    {
      title: "儿童遥控赛车",
      productUrl: "https://item.jd.com/112233.html",
      popularityLabel: "??????"
    },
    {
      batchId: "browser-batch-002",
      capturedAt: "2026-03-30T08:05:00.000Z"
    }
  );

  assert.equal(product.popularityLabel, "热销候选");
});

await run("handleMcpRequest initializes MCP capabilities", () => {
  const response = handleMcpRequest(protocolServer, {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "demo-client", version: "1.0.0" }
    }
  });

  assert.equal(response.jsonrpc, "2.0");
  assert.equal(response.id, 1);
  assert.equal(response.result.protocolVersion, "2025-03-26");
  assert.equal(response.result.serverInfo.name, "ai-share-mcp-server");
  assert.equal(response.result.capabilities.tools.listChanged, false);
});

await run("handleMcpRequest lists available tools", () => {
  const response = handleMcpRequest(protocolServer, {
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list"
  });

  assert.equal(response.result.tools.length, 4);
  assert.equal(response.result.tools.some((tool) => tool.name === "save_toy_products"), true);
  assert.equal(response.result.tools.some((tool) => tool.name === "get_toy_dashboard_stats"), true);
});

await run("handleMcpRequest calls save_toy_products", () => {
  const response = handleMcpRequest(protocolServer, {
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "save_toy_products",
      arguments: {
        sourcePlatform: "jd",
        category: "toys",
        products: [
          {
            productId: "mcp-2001",
            sourcePlatform: "jd",
            category: "toys",
            title: "MCP Demo Toy",
            productUrl: "https://item.jd.com/2001.html",
            imageUrl: null,
            priceText: null,
            priceValue: null,
            shopName: null,
            popularityLabel: "TOP 1",
            commentCount: 12,
            commentSummary: "Demo summary",
            positivePoints: ["demo"],
            negativePoints: [],
            capturedAt: "2026-03-30T01:00:00.000Z",
            batchId: "mcp-batch-001"
          }
        ]
      }
    }
  });

  assert.equal(response.result.isError, false);
  assert.equal(response.result.structuredContent.savedCount, 1);

  const list = listToyProducts(protocolServer, { limit: 10 });
  assert.equal(list.total, 1);
  assert.equal(list.items[0]?.productId, "mcp-2001");
});

await run("saveToyProducts persists a batch", async () => {
  const result = saveToyProducts(server, {
    sourcePlatform: "jd",
    category: "toys",
    products
  });

  assert.equal(result.savedCount, 2);
  assert.equal(result.batchId.length > 0, true);
});

await run("listToyProducts returns persisted products", () => {
  const result = listToyProducts(server, { limit: 10 });

  assert.equal(result.total, 2);
  assert.equal(result.items[0]?.category, "toys");
});

await run("getToyProductDetail returns detail and analysis", () => {
  const result = getToyProductDetail(server, "jd-1001");

  assert.equal(result?.product.productId, "jd-1001");
  assert.match(result?.analysis.commentSummary ?? "", /battery/i);
});

await run("getToyProductDetail prefers the latest analysis record", () => {
  saveToyProducts(server, {
    sourcePlatform: "jd",
    category: "toys",
    products: [
      {
        ...products[0],
        commentSummary: "Latest summary from rerun",
        positivePoints: ["latest positive"],
        negativePoints: ["latest negative"]
      }
    ]
  });

  const result = getToyProductDetail(server, "jd-1001");

  assert.equal(result?.analysis.commentSummary, "Latest summary from rerun");
  assert.deepEqual(result?.analysis.positivePoints, ["latest positive"]);
});

await run("getToyDashboardStats aggregates total and average price", () => {
  const result = getToyDashboardStats(server);

  assert.equal(result.totalProducts, 2);
  assert.equal(result.totalBatches, 2);
  assert.equal(result.averagePrice, 74.5);
});

await run("HTTP API responds to CORS preflight and exposes allow-origin headers", async () => {
  const api = await startApiServer(server, { port: 3212 });
  try {
    const preflight = await fetch("http://127.0.0.1:3212/api/stats", {
      method: "OPTIONS",
      headers: {
        Origin: "http://127.0.0.1:5173",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "content-type"
      }
    });

    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "http://127.0.0.1:5173");
    assert.match(preflight.headers.get("access-control-allow-methods") ?? "", /GET/);
    assert.match(preflight.headers.get("access-control-allow-headers") ?? "", /content-type/i);

    const response = await fetch("http://127.0.0.1:3212/api/stats", {
      headers: {
        Origin: "http://127.0.0.1:5173"
      }
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), "http://127.0.0.1:5173");
  } finally {
    await api.close();
  }
});
await run("HTTP API exposes persisted product list", async () => {
  const api = await startApiServer(server, { port: 3211 });
  try {
    const response = await fetch("http://127.0.0.1:3211/api/products");
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.total, 2);
    assert.equal(Array.isArray(body.items), true);
  } finally {
    await api.close();
  }
});






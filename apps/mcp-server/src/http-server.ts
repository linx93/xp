import http from "node:http";
import type { McpServerContext } from "./db/client.ts";
import { getToyDashboardStats } from "./services/get-dashboard-stats.ts";
import { getToyProductDetail } from "./services/get-toy-product-detail.ts";
import { listToyProducts } from "./services/list-toy-products.ts";

function buildCorsHeaders(request: http.IncomingMessage) {
  const origin = request.headers.origin;
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers": request.headers["access-control-request-headers"] || "Content-Type",
    Vary: "Origin, Access-Control-Request-Headers"
  } satisfies Record<string, string>;
}

function json(response: http.ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    ...headers
  });
  response.end(JSON.stringify(body));
}

export async function startApiServer(serverContext: McpServerContext, input: { port: number }) {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "127.0.0.1"}`);
    const corsHeaders = buildCorsHeaders(request);

    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      response.writeHead(204, corsHeaders);
      response.end();
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/products") {
      const limitParam = Number(url.searchParams.get("limit") ?? "20");
      return json(response, 200, listToyProducts(serverContext, { limit: Number.isFinite(limitParam) ? limitParam : 20 }), corsHeaders);
    }

    if (request.method === "GET" && url.pathname.startsWith("/api/products/")) {
      const productId = decodeURIComponent(url.pathname.replace("/api/products/", ""));
      const detail = getToyProductDetail(serverContext, productId);
      return detail ? json(response, 200, detail, corsHeaders) : json(response, 404, { message: "Product not found" }, corsHeaders);
    }

    if (request.method === "GET" && url.pathname === "/api/stats") {
      return json(response, 200, getToyDashboardStats(serverContext), corsHeaders);
    }

    return json(response, 404, { message: "Not found" }, corsHeaders);
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(input.port, "127.0.0.1", () => resolve());
  });

  return {
    port: input.port,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      })
  };
}

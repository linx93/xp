import type { ToyProduct } from "../../../../packages/shared/src/index.ts";
import type { McpServerContext } from "../db/client.ts";
import { getToyDashboardStats } from "../services/get-dashboard-stats.ts";
import { getToyProductDetail } from "../services/get-toy-product-detail.ts";
import { listToyProducts } from "../services/list-toy-products.ts";
import { saveToyProducts } from "../services/save-toy-products.ts";

const MCP_PROTOCOL_VERSION = "2025-03-26";

export type JsonRpcId = string | number | null;

export type McpJsonRpcRequest = {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
};

export type McpJsonRpcResponse = {
  jsonrpc: "2.0";
  id: JsonRpcId;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
};

export function getMcpToolDefinitions() {
  return [
    {
      name: "save_toy_products",
      description: "Persist a batch of JD toy products and their comment analysis into SQLite.",
      inputSchema: {
        type: "object",
        properties: {
          sourcePlatform: { type: "string", enum: ["jd"] },
          category: { type: "string" },
          products: {
            type: "array",
            items: { type: "object" }
          }
        },
        required: ["sourcePlatform", "category", "products"]
      }
    },
    {
      name: "list_toy_products",
      description: "List persisted JD toy products for dashboards or reviews.",
      inputSchema: {
        type: "object",
        properties: {
          limit: { type: "number" }
        }
      }
    },
    {
      name: "get_toy_product_detail",
      description: "Get one toy product plus comment analysis by productId.",
      inputSchema: {
        type: "object",
        properties: {
          productId: { type: "string" }
        },
        required: ["productId"]
      }
    },
    {
      name: "get_toy_dashboard_stats",
      description: "Get aggregated totals and average price for the toy dashboard.",
      inputSchema: {
        type: "object",
        properties: {}
      }
    }
  ];
}

function createSuccessResponse(id: JsonRpcId, result: unknown): McpJsonRpcResponse {
  return {
    jsonrpc: "2.0",
    id,
    result
  };
}

function createErrorResponse(id: JsonRpcId, code: number, message: string, data?: unknown): McpJsonRpcResponse {
  return {
    jsonrpc: "2.0",
    id,
    error: { code, message, data }
  };
}

function toToolResult(structuredContent: unknown) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(structuredContent, null, 2)
      }
    ],
    structuredContent,
    isError: false
  };
}

export function handleMcpRequest(server: McpServerContext, request: McpJsonRpcRequest): McpJsonRpcResponse {
  const id = request.id ?? null;

  try {
    switch (request.method) {
      case "initialize": {
        const requestedProtocolVersion = typeof request.params?.protocolVersion === "string"
          ? request.params.protocolVersion
          : MCP_PROTOCOL_VERSION;

        return createSuccessResponse(id, {
          protocolVersion: requestedProtocolVersion,
          capabilities: {
            tools: {
              listChanged: false
            }
          },
          serverInfo: {
            name: "ai-share-mcp-server",
            version: "0.1.0"
          }
        });
      }

      case "ping":
        return createSuccessResponse(id, {});

      case "tools/list":
        return createSuccessResponse(id, {
          tools: getMcpToolDefinitions()
        });

      case "tools/call": {
        const toolName = typeof request.params?.name === "string" ? request.params.name : "";
        const toolArguments = (request.params?.arguments ?? {}) as Record<string, unknown>;

        switch (toolName) {
          case "save_toy_products": {
            const result = saveToyProducts(server, {
              sourcePlatform: toolArguments.sourcePlatform as "jd",
              category: String(toolArguments.category ?? "toys"),
              products: (toolArguments.products ?? []) as ToyProduct[]
            });
            return createSuccessResponse(id, toToolResult(result));
          }

          case "list_toy_products": {
            const result = listToyProducts(server, {
              limit: Number(toolArguments.limit ?? 20)
            });
            return createSuccessResponse(id, toToolResult(result));
          }

          case "get_toy_product_detail": {
            const result = getToyProductDetail(server, String(toolArguments.productId ?? ""));
            return createSuccessResponse(id, toToolResult(result));
          }

          case "get_toy_dashboard_stats": {
            const result = getToyDashboardStats(server);
            return createSuccessResponse(id, toToolResult(result));
          }

          default:
            return createErrorResponse(id, -32601, `Unknown tool: ${toolName}`);
        }
      }

      default:
        return createErrorResponse(id, -32601, `Method not found: ${request.method}`);
    }
  } catch (error) {
    return createErrorResponse(
      id,
      -32000,
      error instanceof Error ? error.message : "Unknown MCP server error"
    );
  }
}

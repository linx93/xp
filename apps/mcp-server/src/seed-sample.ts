import fs from "node:fs";
import path from "node:path";
import { createMcpServer, saveToyProducts } from "./index.ts";
import type { ToyProduct } from "../../../packages/shared/src/index.ts";

const dbPath = path.resolve("D:/code/go/xp/data/sqlite/ai-share.sqlite");
const samplePath = path.resolve("D:/code/go/xp/data/samples/jd-toy-sample.json");
const raw = fs.readFileSync(samplePath, "utf8").replace(/^\uFEFF/, "");
const products = JSON.parse(raw) as ToyProduct[];

const server = createMcpServer({ dbPath });
const result = saveToyProducts(server, {
  sourcePlatform: "jd",
  category: "toys",
  products
});

console.log(`Seeded ${result.savedCount} products into ${dbPath}`);
console.log(`Batch ID: ${result.batchId}`);

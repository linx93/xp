import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export type McpServerContext = {
  db: DatabaseSync;
  dbPath: string;
};

export function ensureDatabase(dbPath: string): DatabaseSync {
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS crawl_batches (
      id TEXT PRIMARY KEY,
      source_platform TEXT NOT NULL,
      category TEXT NOT NULL,
      started_at TEXT NOT NULL,
      finished_at TEXT NOT NULL,
      status TEXT NOT NULL,
      notes TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      batch_id TEXT NOT NULL,
      product_id TEXT NOT NULL UNIQUE,
      source_platform TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      product_url TEXT NOT NULL,
      image_url TEXT,
      price_text TEXT,
      price_value REAL,
      shop_name TEXT,
      popularity_label TEXT,
      comment_count INTEGER,
      captured_at TEXT NOT NULL,
      FOREIGN KEY(batch_id) REFERENCES crawl_batches(id)
    );

    CREATE TABLE IF NOT EXISTS product_analysis (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      comment_summary TEXT,
      positive_points_json TEXT NOT NULL,
      negative_points_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(product_id) REFERENCES products(product_id)
    );
  `);

  return db;
}

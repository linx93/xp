import { DatabaseSync } from 'node:sqlite';

const dbPath = process.argv[2] || 'D:/code/go/xp/data/sqlite/ai-share.sqlite';
const db = new DatabaseSync(dbPath, { readonly: true });

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
const latestBatches = db.prepare(`
  SELECT id, source_platform, category, started_at, finished_at, status, notes
  FROM crawl_batches
  ORDER BY finished_at DESC
  LIMIT 5
`).all();
const latestProducts = db.prepare(`
  SELECT batch_id, product_id, title, price_text, shop_name, popularity_label, captured_at
  FROM products
  ORDER BY captured_at DESC
  LIMIT 10
`).all();

console.log(JSON.stringify({ dbPath, tables, latestBatches, latestProducts }, null, 2));

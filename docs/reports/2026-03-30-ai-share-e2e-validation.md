# AI Share E2E Validation

Date: 2026-03-30

## Scope

Validate the main project flow from data ingest to MCP API to Vue frontend routing.

## Commands Run

### 1. Seed sample data

```powershell
npm run seed --workspace @ai-share/mcp-server
```

Result:

- Seeded 3 products into `D:\code\go\xp\data\sqlite\ai-share.sqlite`

### 2. Replay JD fixture crawl

```powershell
npm run crawl:jd --workspace @ai-share/mcp-server -- --fixture D:/code/go/xp/skills/jd-toy-collector/assets/fixtures/jd-toy-ranking-sample.html --db-path D:/code/go/xp/data/sqlite/crawl-fixture.sqlite
```

Result:

- Parsed 2 products
- Saved 2 products
- Batch ID: `60521b74-e3f3-4149-a0c8-4cdcfa6d9a17`

### 3. Build frontend

```powershell
npm run build --workspace @ai-share/frontend
```

Result:

- Build passed
- Non-blocking Vite chunk-size warning remains

## Runtime Verification

### MCP API

Started:

```powershell
npm run dev --workspace @ai-share/mcp-server
```

Observed log:

- MCP API listening at `http://127.0.0.1:3210`

Verified endpoints:

- `GET /api/stats`
  - Returned `{"totalProducts":3,"totalBatches":1,"averagePrice":92.33}`
- `GET /api/products?limit=3`
  - Returned 3 product summaries
- `GET /api/products/jd-demo-001`
  - Returned product detail plus analysis

### Frontend

Started:

```powershell
npm run dev --workspace @ai-share/frontend
```

Observed runtime behavior:

- Requested port `4310` was already occupied by an older local process
- Vite auto-shifted to `http://127.0.0.1:4312/`

Verified routes:

- `GET /dashboard` on `4312`
  - Returned Vite HTML entry successfully
- `GET /dashboard` on `4310`
  - Also returned a frontend HTML response from the existing occupied port

## Skill/MCP Alignment Check

The OpenClaw skill and MCP persistence model are aligned on the core fields:

- `title`
- `product_url`
- `image_url`
- `price_text`
- `price_value`
- `shop_name`
- `popularity_label`
- `comment_count`
- `comment_summary`
- `positive_points`
- `negative_points`

The skill document example also matches the current `ToyProduct` storage shape:

- `productId`
- `sourcePlatform`
- `category`
- `capturedAt`
- `batchId`

## Current Mainline Status

Completed:

- Shared toy product model
- SQLite persistence
- MCP API and JSON-RPC tool layer
- JD fixture parsing and crawl replay
- OpenClaw skill documentation
- Vue 3 + Element Plus frontend with:
  - `/dashboard`
  - `/products`
  - `/products/:productId`
- README and sharing documents updated to the current frontend stack

## Remaining Risks

- Frontend dev server default port `4310` may already be occupied locally; for demos, verify the actual Vite port printed in the terminal.
- Frontend build still emits a large chunk warning; this is not blocking but route-level code splitting is still recommended.
- Real JD scraping still depends on page stability and may require fallback to fixture replay during a live presentation.

## Demo Recommendation

For tomorrow's presentation, the most stable sequence is:

1. Run MCP tests
2. Seed sample data
3. Replay fixture crawl
4. Start MCP API
5. Start frontend and confirm the actual Vite port
6. Demo `/dashboard`, `/products`, `/products/:productId`

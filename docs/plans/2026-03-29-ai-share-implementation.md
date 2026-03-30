# AI 分享项目 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 构建一套用于 AI 技术分享的 TypeScript 全栈演示项目，覆盖 MCP、OpenClaw skill、京东玩具抓取、SQLite 持久化、前端可视化与 README 文档。

**Architecture:** 采用单仓结构，将共享类型、MCP 服务、OpenClaw skill、前端项目与分享文档集中管理。先固定共享数据模型，再逐步打通“抓取 -> 持久化 -> 展示 -> 文档演示”主链路。

**Tech Stack:** TypeScript、Node.js、SQLite、OpenClaw Skills、前端 Web 应用（建议 React + Vite）、Markdown 文档

---

### Task 1: 初始化项目目录骨架

**Files:**
- Create: `apps/mcp-server/`
- Create: `apps/frontend/`
- Create: `packages/shared/src/`
- Create: `skills/jd-toy-collector/`
- Create: `docs/share/`
- Create: `data/sqlite/`
- Create: `data/samples/`

**Step 1: 创建骨架目录**

Run:

```powershell
New-Item -ItemType Directory -Force `
  apps/mcp-server, `
  apps/frontend, `
  packages/shared/src, `
  skills/jd-toy-collector, `
  docs/share, `
  data/sqlite, `
  data/samples
```

**Step 2: 验证目录已创建**

Run:

```powershell
Get-ChildItem -Force
```

**Step 3: Commit**

```bash
git add apps packages skills docs data
git commit -m "chore: initialize AI share project structure"
```

---

### Task 2: 初始化 monorepo 配置

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`

**Step 1: 编写根 package.json**

包含 workspace scripts 与基础脚本。

**Step 2: 添加 workspace 配置**

`pnpm-workspace.yaml` 覆盖：

- `apps/*`
- `packages/*`

**Step 3: 添加 TypeScript 基础配置**

`tsconfig.base.json` 定义：

- target
- module
- strict
- 路径别名预留

**Step 4: 添加 .gitignore**

至少忽略：

- `node_modules`
- `dist`
- `.vite`
- `*.db`
- `data/sqlite/*.sqlite`
- `.env*`

**Step 5: Commit**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json .gitignore
git commit -m "chore: add monorepo base configuration"
```

---

### Task 3: 定义共享数据模型与校验结构

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/types/toy-product.ts`
- Create: `packages/shared/src/types/mcp.ts`
- Create: `packages/shared/src/schemas/toy-product-schema.ts`
- Create: `packages/shared/src/index.ts`

**Step 1: 定义 ToyProduct 类型**

包括：

- 商品基础字段
- 评论摘要字段
- 批次字段

**Step 2: 定义 MCP 请求/响应类型**

至少覆盖：

- `save_toy_products`
- `list_toy_products`
- `get_toy_product_detail`
- `get_toy_dashboard_stats`

**Step 3: 定义 schema 校验结构**

建议使用 `zod`。

**Step 4: 导出统一入口**

`index.ts` 导出所有类型和 schema。

---

### Task 4: 实现 SQLite 数据库结构

**Files:**
- Create: `apps/mcp-server/package.json`
- Create: `apps/mcp-server/tsconfig.json`
- Create: `apps/mcp-server/src/db/schema.ts`
- Create: `apps/mcp-server/src/db/client.ts`
- Create: `apps/mcp-server/src/db/migrate.ts`

**Step 1: 设计数据库表结构**

表至少包括：

- `crawl_batches`
- `products`
- `product_analysis`

**Step 2: 实现数据库初始化逻辑**

创建 SQLite 文件并执行建表语句。

**Step 3: 提供 migrate 入口**

Run:

```powershell
pnpm --filter @ai-share/mcp-server migrate
```

---

### Task 5: 实现 MCP 持久化写入能力

**Files:**
- Create: `apps/mcp-server/src/services/save-toy-products.ts`
- Create: `apps/mcp-server/src/services/list-toy-products.ts`
- Create: `apps/mcp-server/src/services/get-toy-product-detail.ts`
- Create: `apps/mcp-server/src/services/get-dashboard-stats.ts`
- Create: `apps/mcp-server/src/index.ts`

**Step 1: 实现批量保存服务**

逻辑包括：

- 校验输入
- 创建批次
- 写入商品
- 写入分析数据

**Step 2: 实现列表查询服务**

**Step 3: 实现详情查询服务**

**Step 4: 实现统计查询服务**

---

### Task 6: 为 MCP 服务补测试

**Files:**
- Create: `apps/mcp-server/tests/save-toy-products.test.ts`
- Create: `apps/mcp-server/tests/list-toy-products.test.ts`
- Create: `apps/mcp-server/tests/get-dashboard-stats.test.ts`

**Step 1: 写保存逻辑测试**

覆盖：

- 正常写入
- 缺字段失败
- 多商品同批次写入

**Step 2: 写查询测试**

**Step 3: 运行测试**

Run:

```powershell
pnpm --filter @ai-share/mcp-server test
```

---

### Task 7: 设计并实现 OpenClaw skill 文档骨架

**Files:**
- Create: `skills/jd-toy-collector/SKILL.md`
- Create: `skills/jd-toy-collector/templates/output-template.md`

**Step 1: 编写 skill 目标**

内容包括：

- 适用场景
- 执行顺序
- 停手条件
- 输出格式

**Step 2: 写入京东抓取流程**

---

### Task 8: 实现 skill 可复用的抓取映射逻辑

**Files:**
- Create: `skills/jd-toy-collector/assets/field-mapping.md`
- Create: `data/samples/jd-toy-sample.json`

**Step 1: 固定抓取字段映射**

说明从京东页面抽取哪些字段：

- 标题
- 图片
- 链接
- 价格
- 评论数
- 店铺
- 热度标签
- 评论摘要

---

### Task 9: 初始化前端项目

**Files:**
- Create: `apps/frontend/package.json`
- Create: `apps/frontend/tsconfig.json`
- Create: `apps/frontend/index.html`
- Create: `apps/frontend/src/main.tsx`
- Create: `apps/frontend/src/App.tsx`
- Create: `apps/frontend/src/styles.css`

**Step 1: 搭建前端基础框架**

推荐：

- React
- Vite

---

### Task 10: 实现前端列表页

**Files:**
- Create: `apps/frontend/src/pages/ProductListPage.tsx`
- Create: `apps/frontend/src/components/ProductCard.tsx`
- Create: `apps/frontend/src/lib/api.ts`

**Step 1: 实现列表数据读取**

**Step 2: 实现卡片展示**

**Step 3: 增加筛选与状态反馈**

---

### Task 11: 实现前端详情页

**Files:**
- Create: `apps/frontend/src/pages/ProductDetailPage.tsx`
- Modify: `apps/frontend/src/App.tsx`

**Step 1: 添加详情路由**

**Step 2: 展示详情内容**

---

### Task 12: 实现统计分析页

**Files:**
- Create: `apps/frontend/src/pages/DashboardPage.tsx`
- Create: `apps/frontend/src/components/StatCard.tsx`
- Create: `apps/frontend/src/components/InsightPanel.tsx`

**Step 1: 展示核心统计**

**Step 2: 展示观点聚合**

**Step 3: 调整视觉样式**

---

### Task 13: 编写分享文档

**Files:**
- Create: `docs/share/outline.md`
- Create: `docs/share/theory-notes.md`
- Create: `docs/share/tutorial-mcp.md`
- Create: `docs/share/tutorial-skill.md`
- Create: `docs/share/demo-script.md`

**Step 1: 写分享大纲**

**Step 2: 写理论说明**

**Step 3: 写 MCP 教程**

**Step 4: 写 skill 教程**

**Step 5: 写 demo 演讲脚本**

---

### Task 14: 编写 README

**Files:**
- Create: `README.md`

**Step 1: 写项目介绍**

**Step 2: 写安装与运行顺序**

**Step 3: 写演示说明**

---

### Task 15: 全链路联调与验收

**Files:**
- Modify: 根据联调结果更新相关文件

**Step 1: 启动 MCP 服务**

**Step 2: 导入样例数据**

**Step 3: 启动前端并验证展示**

**Step 4: 验证 skill 输出格式与 MCP 输入一致**

**Step 5: 记录剩余风险**

---

## 执行建议

推荐先执行的三项任务：

1. Task 1: 初始化项目目录骨架
2. Task 2: 初始化 monorepo 配置
3. Task 3: 定义共享数据模型与校验结构

原因：

- 先把工程组织稳定下来
- 再固定数据模型
- 后续 skill、MCP、前端都能并行推进

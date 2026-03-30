# Frontend Vue + Element Plus Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将 `apps/frontend` 从静态页面升级为基于 Vue 3、Vite、TypeScript、Vue Router、Pinia、Element Plus 的后台型前端项目，并接入现有 MCP API 完成总览、列表、详情三页展示。

**Architecture:** 保留现有 MCP API 作为数据源，前端改造成标准单页应用。使用 `layout + views + stores + services + components` 的分层结构，页面层只组织展示，状态由 Pinia 管理，接口访问统一收口到 API service。

**Tech Stack:** Vue 3、Vite、TypeScript、Vue Router、Pinia、Element Plus、CSS Variables

---

### Task 1: 替换前端基础工程为 Vite + Vue 3 + TypeScript

**Files:**
- Modify: `apps/frontend/package.json`
- Create: `apps/frontend/tsconfig.json`
- Create: `apps/frontend/tsconfig.node.json`
- Create: `apps/frontend/vite.config.ts`
- Modify: `apps/frontend/src/index.html`
- Create: `apps/frontend/src/main.ts`
- Create: `apps/frontend/src/App.vue`
- Delete/Stop using: `apps/frontend/src/main.js`
- Delete/Stop using: `apps/frontend/src/serve.js`
- Delete/Stop using: `apps/frontend/src/app.ts`

**Step 1: 写基础工程配置的失败验证目标**

记录本任务验收标准：

- `npm run dev --workspace @ai-share/frontend` 能启动 Vite
- 页面不再依赖 `serve.js`
- `main.ts` 能挂载 Vue 应用

**Step 2: 修改 `apps/frontend/package.json`**

添加依赖与脚本：

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

并加入：

- `vue`
- `vue-router`
- `pinia`
- `element-plus`
- `vite`
- `typescript`
- `@vitejs/plugin-vue`

**Step 3: 创建 `apps/frontend/tsconfig.json`**

至少包含：

- `target: "ES2022"`
- `module: "ESNext"`
- `moduleResolution: "Bundler"`
- `strict: true`
- `types: ["vite/client"]`

**Step 4: 创建 `apps/frontend/tsconfig.node.json`**

供 `vite.config.ts` 使用。

**Step 5: 创建 `apps/frontend/vite.config.ts`**

最小配置：

```ts
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  server: {
    host: "127.0.0.1",
    port: 4310
  }
});
```

**Step 6: 将 `apps/frontend/src/index.html` 改为 Vite 入口**

确保使用：

```html
<script type="module" src="./main.ts"></script>
```

**Step 7: 创建最小 `apps/frontend/src/App.vue` 与 `apps/frontend/src/main.ts`**

先只完成 Vue 挂载与 `router-view` 容器，不做业务逻辑。

**Step 8: 运行前端启动验证**

Run:

```powershell
npm run dev --workspace @ai-share/frontend
```

Expected:

- Vite 启动成功
- 打印本地访问地址

---

### Task 2: 建立路由与后台布局骨架

**Files:**
- Create: `apps/frontend/src/router/index.ts`
- Create: `apps/frontend/src/layouts/AdminLayout.vue`
- Create: `apps/frontend/src/components/AppSidebar.vue`
- Create: `apps/frontend/src/components/AppHeader.vue`
- Modify: `apps/frontend/src/App.vue`

**Step 1: 写路由骨架的失败验证目标**

记录本任务验收标准：

- 存在 `/dashboard`、`/products`、`/products/:productId`
- 首页默认跳转到 `/dashboard`
- 页面可被后台布局承载

**Step 2: 创建 `apps/frontend/src/router/index.ts`**

定义基础路由：

- `/`
- `/dashboard`
- `/products`
- `/products/:productId`

**Step 3: 创建 `apps/frontend/src/layouts/AdminLayout.vue`**

布局需包含：

- 左侧导航
- 顶部标题区
- 主内容区

**Step 4: 创建 `apps/frontend/src/components/AppSidebar.vue`**

使用 Element Plus 菜单组件实现左侧导航。

**Step 5: 创建 `apps/frontend/src/components/AppHeader.vue`**

显示系统标题、副标题、刷新入口占位。

**Step 6: 修改 `apps/frontend/src/App.vue`**

使其只负责承载路由。

**Step 7: 运行前端启动验证**

Run:

```powershell
npm run dev --workspace @ai-share/frontend
```

Expected:

- 路由切换正常
- 后台布局可见

---

### Task 3: 定义前端 API 类型与服务层

**Files:**
- Create: `apps/frontend/src/services/types.ts`
- Create: `apps/frontend/src/services/api.ts`

**Step 1: 写服务层的失败验证目标**

记录本任务验收标准：

- 页面不再直接使用裸 `fetch`
- 列表、详情、统计都通过 service 调用

**Step 2: 创建 `apps/frontend/src/services/types.ts`**

定义前端消费的类型：

- `ToyProductSummary`
- `ToyProductDetailResponse`
- `ToyDashboardStats`
- `ToyProductListResponse`

**Step 3: 创建 `apps/frontend/src/services/api.ts`**

统一封装：

- `getDashboardStats()`
- `getProducts(limit?: number)`
- `getProductDetail(productId: string)`

默认 API Base 使用：

```ts
const API_BASE = "http://127.0.0.1:3210/api";
```

**Step 4: 手工检查 service 输出结构**

确认字段与现有 MCP API 一致。

---

### Task 4: 建立 Pinia 状态管理

**Files:**
- Create: `apps/frontend/src/stores/toy-data.ts`
- Modify: `apps/frontend/src/main.ts`

**Step 1: 写 store 的失败验证目标**

记录本任务验收标准：

- store 可管理统计、列表、详情、加载状态、错误状态
- 页面通过 store 读取数据

**Step 2: 创建 `apps/frontend/src/stores/toy-data.ts`**

至少包括 state：

- `stats`
- `products`
- `selectedProduct`
- `isLoadingStats`
- `isLoadingProducts`
- `isLoadingDetail`
- `errorMessage`

至少包括 actions：

- `fetchStats()`
- `fetchProducts()`
- `fetchProductDetail(productId)`
- `refreshAll()`

**Step 3: 在 `apps/frontend/src/main.ts` 中挂载 Pinia**

**Step 4: 启动前端验证 store 能被应用使用**

Run:

```powershell
npm run dev --workspace @ai-share/frontend
```

Expected:

- 页面不报 Pinia 注入错误

---

### Task 5: 先做总览页组件与页面

**Files:**
- Create: `apps/frontend/src/views/DashboardView.vue`
- Create: `apps/frontend/src/components/StatCard.vue`
- Create: `apps/frontend/src/components/InsightPanel.vue`
- Create: `apps/frontend/src/components/ProductSummaryCard.vue`
- Create: `apps/frontend/src/components/PageSection.vue`
- Modify: `apps/frontend/src/router/index.ts`

**Step 1: 写总览页失败验证目标**

记录本任务验收标准：

- 总览页能展示统计卡片
- 能展示最近商品摘要
- 能展示正负观点聚合区域

**Step 2: 创建 `StatCard.vue`**

使用 Element Plus 卡片或自定义卡片结构渲染单个统计项。

**Step 3: 创建 `InsightPanel.vue`**

展示评论正负观点聚合内容。

**Step 4: 创建 `ProductSummaryCard.vue`**

展示最近抓取商品摘要信息。

**Step 5: 创建 `PageSection.vue`**

统一页面分区标题和说明文案。

**Step 6: 创建 `DashboardView.vue`**

在 `onMounted` 中触发：

- `fetchStats()`
- `fetchProducts()`

并展示：

- 总数
- 批次
- 均价
- 平台
- 最近商品
- 评论观察

**Step 7: 启动前端并验证总览页**

Expected:

- `/dashboard` 页面能读取真实 API
- 空状态和错误状态可见

---

### Task 6: 先做列表页测试性验收脚本，再实现列表页

**Files:**
- Create: `apps/frontend/src/views/ProductListView.vue`
- Create: `apps/frontend/src/components/ProductTable.vue`
- Create: `apps/frontend/src/components/EmptyState.vue`

**Step 1: 写列表页验收标准**

记录本任务验收标准：

- 商品列表以表格展示
- 支持关键词搜索
- 支持按热度标签筛选
- 点击行后跳转详情页

**Step 2: 创建 `ProductTable.vue`**

使用 Element Plus 表格组件，列至少包含：

- 标题
- 店铺
- 评论数
- 价格
- 热度标签
- 抓取时间

**Step 3: 创建 `EmptyState.vue`**

统一空状态和错误状态视觉。

**Step 4: 创建 `ProductListView.vue`**

实现：

- 顶部筛选栏
- 搜索输入框
- 标签筛选
- 刷新按钮
- 表格区域

**Step 5: 在 `ProductListView.vue` 中实现本地计算属性筛选**

使用关键词匹配标题、店铺、标签。

**Step 6: 实现点击行跳转详情**

使用 `router.push(`/products/${productId}`)`。

**Step 7: 启动前端并验证列表页**

Expected:

- `/products` 页面能展示真实数据
- 搜索与筛选有效
- 点击可跳到详情页

---

### Task 7: 先做详情页验收目标，再实现详情页

**Files:**
- Create: `apps/frontend/src/views/ProductDetailView.vue`
- Create: `apps/frontend/src/components/OpinionTags.vue`

**Step 1: 写详情页验收标准**

记录本任务验收标准：

- 能根据路由参数获取商品详情
- 能展示评论摘要、正负观点、商品链接
- 返回列表路径清晰

**Step 2: 创建 `OpinionTags.vue`**

封装正负观点标签展示。

**Step 3: 创建 `ProductDetailView.vue`**

实现：

- 从路由读取 `productId`
- 调用 `fetchProductDetail(productId)`
- 展示详情卡片
- 展示评论摘要
- 展示正负观点
- 展示外链按钮

**Step 4: 增加路由参数变化处理**

确保在详情页内切换商品 ID 时能重新加载数据。

**Step 5: 启动前端并验证详情页**

Expected:

- `/products/:productId` 页面能展示真实详情
- 返回按钮可工作

---

### Task 8: 实现全局样式与 Element Plus 主题覆盖

**Files:**
- Create: `apps/frontend/src/styles/index.css`
- Create: `apps/frontend/src/styles/element-theme.css`
- Modify: `apps/frontend/src/main.ts`
- Modify: `apps/frontend/src/layouts/AdminLayout.vue`
- Modify: `apps/frontend/src/views/DashboardView.vue`
- Modify: `apps/frontend/src/views/ProductListView.vue`
- Modify: `apps/frontend/src/views/ProductDetailView.vue`

**Step 1: 写样式验收目标**

记录本任务验收标准：

- 不是默认 Element Plus 风格
- 暖色主题统一
- 桌面与移动端都可读

**Step 2: 创建 `index.css`**

定义全局变量：

- 背景色
- 主色
- 强调色
- 边框色
- 阴影
- 排版基础

**Step 3: 创建 `element-theme.css`**

覆盖 Element Plus 主题变量，例如：

- `--el-color-primary`
- `--el-border-radius-base`
- `--el-bg-color`

**Step 4: 在 `main.ts` 中引入样式与 Element Plus CSS**

**Step 5: 调整布局与页面样式**

确保首页头部、卡片、表格、详情页有统一视觉语言。

**Step 6: 启动前端并进行桌面与窄屏检查**

Expected:

- 页面结构无明显挤压和溢出

---

### Task 9: 清理旧静态实现并更新文档

**Files:**
- Modify: `README.md`
- Modify: `docs/share/demo-script.md`
- Modify: `docs/share/outline.md`
- Delete/Stop using: `apps/frontend/src/main.js`
- Delete/Stop using: `apps/frontend/src/serve.js`
- Delete/Stop using: `apps/frontend/src/styles.css`

**Step 1: 清理旧前端启动说明**

将 README 中旧的静态服务描述改为 Vite 启动方式。

**Step 2: 更新分享文档中的前端话术**

把“静态 demo 页面”更新为“Vue 3 + Element Plus 后台项目”。

**Step 3: 确认不再引用旧入口文件**

检查 `index.html`、`package.json`、文档中是否还有：

- `main.js`
- `serve.js`
- 静态页描述

**Step 4: 用文本检索验证旧引用已清理**

Run:

```powershell
rg "serve.js|main.js|零依赖静态页面|静态页面版本" apps/frontend README.md docs
```

Expected:

- 只剩必要历史说明或无结果

---

### Task 10: 全链路验收

**Files:**
- Modify: 根据验收结果修正相关文件

**Step 1: 启动 MCP API**

Run:

```powershell
npm run dev --workspace @ai-share/mcp-server
```

**Step 2: 启动前端**

Run:

```powershell
npm run dev --workspace @ai-share/frontend
```

**Step 3: 验证三页路由**

手工访问并确认：

- `/dashboard`
- `/products`
- `/products/:productId`

**Step 4: 验证核心交互**

确认：

- 总览页能看到统计与最近商品
- 列表页搜索和筛选可用
- 详情页能正确展示评论分析

**Step 5: 构建验证**

Run:

```powershell
npm run build --workspace @ai-share/frontend
```

Expected:

- 构建通过

**Step 6: 记录剩余风险**

在最终说明中注明：

- 前端依赖安装是否成功
- 后端是否仍需要支持更多筛选
- 分享现场推荐的启动顺序

---

## 执行建议

推荐先执行的三项任务：

1. Task 1: 替换前端基础工程为 Vite + Vue 3 + TypeScript
2. Task 2: 建立路由与后台布局骨架
3. Task 3: 定义前端 API 类型与服务层

原因：

- 先把工程底座换成正确技术栈
- 再固定页面骨架
- 再把数据访问边界收口

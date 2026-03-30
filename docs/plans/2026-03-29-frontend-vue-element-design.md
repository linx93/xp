# Frontend Vue + Element Plus 设计文档

**主题：** 将当前静态前端升级为基于 Vue 3、Element Plus、TypeScript 的标准后台管理端

**日期：** 2026-03-29

---

## 1. 背景

当前前端位于 `apps/frontend`，实现方式是零依赖静态页面加本地 Node 静态服务。它已经可以完成基础展示，但不满足新的技术要求：

- 使用最新版 Vue
- 使用 Element UI 体系组件库
- 使用 TypeScript
- 采用更标准的前端工程化结构

考虑到 Vue 3 生态下的最新版 Element 组件库是 `Element Plus`，本次前端升级将采用：

- Vue 3
- Vite
- TypeScript
- Vue Router
- Pinia
- Element Plus

---

## 2. 本次改造目标

本轮前端改造目标不是单纯“把旧页面翻译成 Vue”，而是构建一套更适合技术分享、结构清晰、便于后续扩展的后台型前端项目。

需要达成的结果：

1. 将 `apps/frontend` 升级为标准 Vue 3 工程。
2. 使用 Element Plus 构建后台布局与页面组件。
3. 页面拆分为：
   - 总览页
   - 商品列表页
   - 商品详情页
4. 使用 TypeScript 管理 API 类型与页面逻辑。
5. 保持与现有 MCP API 兼容，不要求后端大改。
6. 保留“技术分享演示项目”的风格，避免退化成默认后台模板。

---

## 3. 方案对比

### 方案 A：保留静态单页，只做 Vue 组件化

优点：

- 改动最小
- 风险较低

缺点：

- 不适合展示 Vue Router、Pinia、后台布局能力
- 项目完成度和工程感不足

### 方案 B：标准后台三页结构

使用后台布局，拆分总览、列表、详情三页。

优点：

- 最符合 Vue 3 + Element Plus 的工程实践
- 最适合技术分享
- 后续可继续扩展筛选、批次管理、图表等能力

缺点：

- 改造范围比单页更大

### 方案 C：复杂运营分析台

引入更多页面、更复杂图表和批次管理。

优点：

- 视觉表现最强

缺点：

- 开发成本高
- 容易偏离本次分享主线

### 最终选择

采用 `方案 B：标准后台三页结构`。

---

## 4. 整体架构设计

前端将改为标准单页应用结构，核心分为四层：

1. `layout 层`
   - 后台框架、导航、页面容器
2. `view 层`
   - 总览页、列表页、详情页
3. `store 层`
   - 使用 Pinia 管理商品列表、统计、详情、加载状态
4. `service 层`
   - 统一封装对 MCP API 的访问

数据流如下：

1. 路由进入页面
2. 页面触发 store action
3. store 调用 API service
4. service 请求 MCP API
5. 返回数据后更新 store
6. 页面与组件消费 store 状态并渲染 Element Plus 组件

---

## 5. 页面设计

### 5.1 总览页

作用：作为技术分享时的默认落地页，直观展示系统价值。

展示内容：

- 商品总数
- 抓取批次
- 平均价格
- 热门观点概览
- 最近抓取商品摘要
- 当前系统说明

### 5.2 商品列表页

作用：展示结构化商品清单，是最核心的数据浏览入口。

展示内容：

- 商品表格
- 商品标题
- 店铺
- 评论数
- 价格
- 热度标签
- 抓取时间
- 搜索与筛选
- 刷新按钮

### 5.3 商品详情页

作用：展示单个商品的完整信息与评论分析结果。

展示内容：

- 标题
- 基础字段信息
- 评论摘要
- 正向观点
- 负向观点
- 原始商品链接
- 返回列表操作

---

## 6. 组件拆分设计

建议拆分以下核心组件：

- `AppShell`
- `AppSidebar`
- `AppHeader`
- `StatCard`
- `InsightPanel`
- `ProductTable`
- `ProductSummaryCard`
- `OpinionTags`
- `EmptyState`
- `PageSection`

拆分原则：

- 页面负责组装
- 组件负责展示
- store 负责状态
- service 负责接口

---

## 7. 文件结构设计

建议前端目录调整为：

```text
apps/frontend/
  index.html
  package.json
  tsconfig.json
  tsconfig.node.json
  vite.config.ts
  src/
    main.ts
    App.vue
    styles/
      index.css
      element-theme.css
    router/
      index.ts
    stores/
      toy-data.ts
    services/
      api.ts
      types.ts
    layouts/
      AdminLayout.vue
    views/
      DashboardView.vue
      ProductListView.vue
      ProductDetailView.vue
    components/
      AppSidebar.vue
      AppHeader.vue
      StatCard.vue
      InsightPanel.vue
      ProductTable.vue
      OpinionTags.vue
      ProductSummaryCard.vue
      EmptyState.vue
      PageSection.vue
```

旧文件 `src/main.js`、`src/styles.css`、`src/serve.js` 将被新的 Vite 结构替代或移除。

---

## 8. 样式与视觉方向

整体视觉方向：

- 标准后台信息架构
- 暖色分析看板气质
- 不是默认蓝白模板
- 兼顾桌面展示和移动端可读性

具体策略：

- 使用 Element Plus 组件保证稳定性
- 使用自定义 CSS 变量统一主题色
- 保留当前项目中的暖米色、焦糖色、深棕色气质
- 总览页加入更强的首页头图区分感
- 列表页和详情页保持清晰、克制、信息导向

---

## 9. 边界与不做项

本轮前端升级明确不做：

- 登录权限系统
- 后端分页改造
- 复杂图表库接入
- 多平台切换
- 批次管理独立页面
- SSR 或多端渲染

这样可以保证在当前分享目标下，优先完成：

- 工程升级
- 页面结构升级
- 演示体验升级

---

## 10. 风险与注意事项

### 10.1 依赖安装

本次改造需要新增前端依赖。若当前环境网络受限，安装阶段可能需要额外授权或改用用户本地已有镜像源。

### 10.2 API 结构兼容

当前 MCP API 能覆盖总览、列表、详情的主要需求，但如果前端后续增加复杂筛选，可能需要后端扩展接口。

### 10.3 Element UI 命名

用户提出“elementui”要求时，在 Vue 3 最新生态下应实际使用 `Element Plus`。这不是偏离要求，而是对应现代 Vue 版本的正确落地方式。

---

## 11. 验收标准

改造完成后，应满足：

1. `apps/frontend` 成功运行 Vue 3 + Vite + TypeScript 工程。
2. 页面可访问总览、列表、详情三个路由。
3. 页面可读取现有 MCP API 并正确展示数据。
4. 使用 Element Plus 组件构建主要界面。
5. 界面风格适合技术分享，不是默认脚手架空模板。
6. README 中的前端启动与演示步骤完成更新。

---

## 12. 结论

本次前端部分将采用 `Vue 3 + Vite + TypeScript + Vue Router + Pinia + Element Plus` 技术栈，落地为标准后台三页结构。该方案兼顾技术要求、演示价值与后续扩展性，是当前最合适的升级路径。

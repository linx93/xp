# MCP Tutorial

## 教程目标

用最少步骤实现一个可以把固定格式商品数据保存到 SQLite 的 MCP 能力层，并能提供列表、详情、统计查询。

## 本项目里的最小成果

- 输入：一组 `ToyProduct`
- 输出：写入 SQLite，并支持读取
- 对外能力：
  - `save_toy_products`
  - `list_toy_products`
  - `get_toy_product_detail`
  - `get_toy_dashboard_stats`

## 步骤 1：定义统一数据结构

文件：`packages/shared/src/types/toy-product.ts`

关键点：先统一结构，再做抓取和展示，否则后面每一层都要返工。

本项目核心字段包括：

- 商品基础信息：标题、链接、图片、价格、店铺
- 热度信息：榜单标签、评论数
- 评论分析：摘要、正向观点、负向观点
- 批次信息：抓取时间、批次号

## 步骤 2：定义校验规则

文件：`packages/shared/src/schemas/toy-product-schema.ts`

目的：保证进入 MCP 的数据结构一致，避免后面数据库和前端收到脏数据。

精简做法：

1. 为 `ToyProduct` 建 schema
2. 在写入前统一校验
3. 校验失败就直接拒绝写入

## 步骤 3：设计 SQLite 表结构

文件：`apps/mcp-server/src/db/client.ts`

本项目拆成三张表：

- `crawl_batches`：记录一次抓取任务
- `products`：记录商品基础信息
- `product_analysis`：记录评论摘要与观点

这样拆分的好处：

- 一次抓取可以对应多个商品
- 商品基础信息和分析信息职责更清晰
- 后面扩展评论明细、趋势分析更方便

## 步骤 4：实现数据库初始化

核心动作：

1. 创建数据库目录
2. 创建 SQLite 文件
3. 执行建表语句
4. 返回数据库实例

你可以把这一步理解为：先把“仓库货架”搭好，后面抓到的数据才有地方放。

## 步骤 5：实现写入能力 `save_toy_products`

文件：`apps/mcp-server/src/services/save-toy-products.ts`

处理流程：

1. 创建一个新的抓取批次
2. 批量写入商品基础信息
3. 批量写入评论分析信息
4. 返回 `batchId` 和成功写入数量

讲分享时可以强调：

- 这是最典型的 MCP Tool 思路
- Tool 不一定复杂，关键是输入输出稳定

## 步骤 6：实现读取能力

对应文件：

- `apps/mcp-server/src/services/list-toy-products.ts`
- `apps/mcp-server/src/services/get-toy-product-detail.ts`
- `apps/mcp-server/src/services/get-dashboard-stats.ts`

三个能力分别解决：

- 列表页看什么
- 详情页看什么
- 看板看什么

这一步的价值是让听众理解：MCP 不是只会写数据，也要能把结果取出来给其他系统消费。

## 步骤 7：组织成统一入口

文件：`apps/mcp-server/src/index.ts`

统一导出这些能力后，外部系统就可以按统一方式调用它们。当前项目同时提供两种消费方式：

- 代码层直接调用服务函数
- HTTP API 供前端访问

## 步骤 8：补测试

文件：`apps/mcp-server/tests/run-tests.ts`

本项目已经覆盖：

- 保存批次
- 列表查询
- 详情查询
- 统计查询
- 浏览器人工接管识别
- 浏览器字段映射与解析
- Windows 下 CLI 主入口判断

讲解时可以直接说：

“如果没有测试，MCP 只是看起来能用；有了测试，它才真的可以复用。”

## 步骤 9：运行命令

### 运行测试

```powershell
npm run test --workspace @ai-share/mcp-server
```

### 导入样例数据

```powershell
npm run seed --workspace @ai-share/mcp-server
```

### 启动 MCP API

```powershell
npm run dev --workspace @ai-share/mcp-server
```

## 一句话总结

实现 MCP 最重要的不是“名字像不像”，而是做到三点：

1. 能力边界清晰
2. 输入输出稳定
3. 能被其他 Agent 或前端重复消费

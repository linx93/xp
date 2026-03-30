# AI 分享项目设计文档

**主题：** MCP、OpenClaw Skills、浏览器抓取、SQLite 持久化与前端可视化的一体化演示项目

**日期：** 2026-03-29

---

## 1. 背景与目标

用户需要在 2026-03-30 做一场 `60 分钟以上` 的 AI 技术分享，分享风格为 `理论 + 实战各半`。分享不只需要解释概念，还需要配套一个完整、可运行、可展示的数据链路 demo。

本项目的总体目标是交付一套统一的 TypeScript 全栈演示工程，覆盖以下内容：

1. 解释 MCP 是什么，skills 是什么。
2. 给出 MCP 与 skill 的标准理论解释和生活化类比。
3. 给出 MCP 和 OpenClaw skill 的从 0 到 1 精简教程。
4. 实现一个 MCP 服务，将固定结构的抓取结果写入 SQLite。
5. 实现一个 OpenClaw skill，控制浏览器访问京东，抓取玩具分类的热门商品数据，并通过 MCP 持久化存储。
6. 实现一个美观的前端展示系统，用于查看抓取数据、详情和统计分析。
7. 提供一份 README，方便分享演示与后续工作复用。

---

## 2. 设计原则

### 2.1 一套技术栈贯通全链路

项目统一使用 TypeScript 作为主要语言。这样可以让：

- 分享中的实现教程风格统一。
- 数据模型可在 skill、MCP、前端之间共享。
- 降低现场讲解时在多语言间切换的成本。

### 2.2 演示优先，而非过度工程化

项目应足够清晰、稳定、可演示，但不追求一次性做成生产级平台。分享项目要优先满足：

- 概念清晰
- 流程完整
- demo 可运行
- 代码结构易讲解

### 2.3 真流程演示

京东抓取部分按真实流程设计，而不是纯模拟数据。这样能更好支撑“skill + MCP + 持久化 + 展示”的完整链路。

同时，项目需要明确风险边界：

- 真实页面结构可能变动。
- 真实抓取可能存在反爬限制。
- 分享现场应避免高频请求与大规模抓取。

### 2.4 文档先行

整个项目需要先有可讲述的结构，再实现代码。文档应既服务分享，也服务后续维护。

---

## 3. 方案对比

### 方案 A：单仓 TypeScript 全栈

一个仓库内包含文档、MCP 服务、OpenClaw skill、共享类型、前端项目。

优点：

- 分享时路径最清晰。
- 代码复用高。
- 结构统一，方便后续扩展。

缺点：

- 初期目录设计需要更明确。

### 最终选择

采用 `方案 A：单仓 TypeScript 全栈`。

---

## 4. 总体架构

项目采用单仓结构，拆为五个核心层次：

1. `docs`
2. `skills`
3. `apps/mcp-server`
4. `apps/frontend`
5. `packages/shared`

数据流如下：

1. OpenClaw skill 触发浏览器控制流程。
2. 浏览器访问京东玩具类目页面。
3. skill 抽取商品基础信息和简单评论摘要。
4. skill 将结构化结果提交给 MCP 服务。
5. MCP 服务验证数据并写入 SQLite。
6. 前端读取 MCP 暴露的数据接口并完成可视化展示。

---

## 5. 项目结构设计

建议目录结构如下：

```text
docs/
  plans/
  share/
    outline.md
    theory-notes.md
    tutorial-mcp.md
    tutorial-skill.md
    demo-script.md

apps/
  mcp-server/
  frontend/

skills/
  jd-toy-collector/
    SKILL.md
    templates/
    assets/

packages/
  shared/
    src/
      types/
      schemas/
      constants/

data/
  sqlite/
  samples/
```

---

## 6. 分享内容设计

理论部分需要覆盖：

- 什么是 MCP
- 什么是 skill
- 两者的边界与关系
- 为什么 AI 工作流需要这两层

建议类比方式：

- MCP 像标准化插座/接口协议，定义“怎么接、怎么说话”。
- skill 像“会做某件事的操作手册”，告诉 AI 在什么场景该怎么一步步完成任务。

实战部分按以下顺序展开：

1. 定义统一商品数据结构。
2. 实现一个 SQLite 持久化 MCP。
3. 实现一个可被 OpenClaw 使用的抓取 skill。
4. 演示抓取到的数据如何落库。
5. 演示前端如何展示结果。

---

## 7. 数据模型设计

为了让 skill、MCP 和前端共享同一套模型，商品数据建议统一为如下结构：

```ts
type ToyProduct = {
  productId: string;
  sourcePlatform: "jd";
  category: string;
  title: string;
  productUrl: string;
  imageUrl: string | null;
  priceText: string | null;
  priceValue: number | null;
  shopName: string | null;
  popularityLabel: string | null;
  commentCount: number | null;
  commentSummary: string | null;
  positivePoints: string[];
  negativePoints: string[];
  capturedAt: string;
  batchId: string;
};
```

SQLite 至少包含三张表：

- `crawl_batches`
- `products`
- `product_analysis`

---

## 8. MCP 服务设计

MCP 服务聚焦两个职责：

1. 持久化写入抓取数据
2. 为前端与查询提供读取能力

建议服务能力包括：

- `save_toy_products`
- `list_toy_products`
- `get_toy_product_detail`
- `get_toy_dashboard_stats`
- `list_batches`

---

## 9. OpenClaw skill 设计

skill 的核心职责：

- 打开京东首页
- 进入玩具类目
- 定位热门商品
- 抽取商品基础字段
- 提取评论相关可见信息
- 生成结构化数据
- 调用 MCP 服务持久化

---

## 10. 前端设计

前端建议页面包括：

- 列表页
- 详情页
- 统计分析页

展示维度至少包含：

- 商品卡片
- 图片、标题、价格、店铺、评论数
- 评论摘要与正负观点
- 抓取批次
- 统计总览

---

## 11. README 设计

README 需要覆盖：

- 项目结构
- 环境要求
- 安装步骤
- 启动顺序
- 演示顺序
- 常见问题
- 抓取风险说明
- 后续扩展建议

---

## 12. 风险与边界

- 京东页面结构可能调整
- 搜索结果与推荐位可能动态变化
- 评论可见内容可能受登录与反爬影响
- 现场网络不稳定可能影响 demo

第一阶段不做：

- 高并发抓取
- 复杂评论 NLP
- 分布式任务调度
- 多平台扩展

---

## 13. 最终交付清单

1. 分享大纲与理论文档
2. MCP 教程文档
3. OpenClaw skill 教程文档
4. SQLite 持久化 MCP 服务
5. 京东玩具抓取 OpenClaw skill
6. 前端展示项目
7. README

---

## 14. 推荐落地顺序

1. 建立 monorepo 与共享类型
2. 先实现 SQLite MCP 服务
3. 再实现 OpenClaw skill
4. 再实现前端页面
5. 同步补齐分享文档与 README

---

## 15. 结论

本项目将采用 `TypeScript 单仓全栈` 方案，围绕 `MCP + OpenClaw skill + 京东浏览器抓取 + SQLite + 前端可视化` 打造一条完整演示链路。

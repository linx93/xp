# JD Browser Skill Design

## 背景

当前 `jd-toy-collector` 虽然已经具备 Skill 文档、MCP 持久化能力和 SQLite 展示链路，但真实京东榜单页会频繁变化，基于静态 HTML 结构的抓取方式不稳定，无法满足“像人一样打开浏览器、进入京东玩具分类、查看热销商品并持久化存储”的目标。

用户已经明确新的要求：

1. 不再依赖原来的 HTML 解析抓取主链路
2. 必须通过可见浏览器像人一样操作京东页面
3. 优先从玩具榜单/热销榜抓取
4. 如果榜单不稳定，退回玩具分类列表热销排序
5. 抓取 5 个热销玩具商品
6. 遇到登录、验证码、风控时，暂停等待人工接管，处理完成后继续
7. 最终通过现有 MCP 持久化能力写入 SQLite

## 目标

将 `jd-toy-collector` 重构为“浏览器驱动型 skill”：

- 默认由可见 Playwright 浏览器执行真实页面操作
- 在真实页面中定位玩具热销商品
- 提取商品基础信息和评论摘要
- 调用现有 `save_toy_products` 能力完成持久化
- 为 OpenClaw 提供一条可重复、可演示、可人工接管的真实抓取链路

## 非目标

本轮不做以下内容：

- 不追求对京东所有页面模板的全面兼容
- 不保留旧 HTML 解析抓取作为主链路
- 不引入复杂 NLP 评论分析
- 不扩展到淘宝、天猫、拼多多等其他平台
- 不在本轮改动前端展示逻辑

## 方案选型

### 方案 A：继续强化 HTML / URL 抓取

优点：

- 代码改动小
- 对现有测试影响较少

缺点：

- 真实页面结构不稳定时仍然脆弱
- 与“像人一样操作浏览器”的目标不一致
- 无法优雅处理登录、验证码、人工接管

结论：不采用。

### 方案 B：新增独立的浏览器执行器，与旧链路并存

优点：

- 能快速补一条真实浏览器链路
- 保留旧逻辑作为回退

缺点：

- 项目内部会长期存在两套抓取主链路
- Skill 目标不够聚焦
- 后续维护成本会更高

结论：不采用。

### 方案 C：仅保留新的可见浏览器主链路

优点：

- 与用户要求完全一致
- 能处理人工接管场景
- 技术表达更统一，Skill 语义更清晰
- 浏览器行为更适合分享演示和后续手动运行

缺点：

- 需要补浏览器执行器、等待机制、字段提取逻辑
- 真实运行依赖浏览器环境和 Playwright

结论：采用。

## 架构设计

新的主链路如下：

1. OpenClaw 触发 `jd-toy-collector`
2. Skill 调用新的浏览器抓取命令
3. Playwright 以可见模式启动 Chromium
4. 浏览器进入京东首页
5. 优先定位玩具榜单 / 热销榜
6. 若榜单入口不稳定，则切到玩具分类页并选择热销排序
7. 收集前 5 个候选商品链接
8. 逐个进入商品详情页补齐字段
9. 提炼评论摘要、正向观点、负向观点
10. 映射成统一 `ToyProduct[]`
11. 直接调用现有 `save_toy_products`
12. 写入 SQLite 并返回执行摘要

## 浏览器执行流程

### 阶段 1：启动与导航

- 使用 Playwright 启动 Chromium
- 强制 `headless: false`
- 打开京东首页
- 等待页面达到可交互状态

### 阶段 2：入口选择

优先级：

1. 玩具榜单 / 排行榜 / 热销榜
2. 玩具分类页
3. 分类页中的热销排序

执行器不强依赖某个固定 URL，而是按页面可见文本和链接候选进行选择。

### 阶段 3：候选商品收集

- 收集前 5 个商品卡片
- 至少提取标题和商品详情链接
- 尽量提取列表页中的图片、价格、评论数、热度标签

### 阶段 4：详情页补采集

对每个候选商品：

- 打开详情页
- 提取最终标题、主图、价格、店铺名、评论数
- 从可见评论区提炼摘要和观点
- 回填成完整 `ToyProduct`

### 阶段 5：持久化

- 统一设置 `sourcePlatform = "jd"`
- 统一设置 `category = "toys"`
- 设置统一批次号和抓取时间
- 调用现有 `save_toy_products`
- 返回 `batchId`、`savedCount`、`productIds`

## 人工接管机制

### 触发条件

出现以下任一情况时暂停：

- 登录页
- 短信验证
- 验证码
- 风控弹窗
- 无法继续自动跳转的异常页

### 交互方式

执行器在终端打印：

`检测到人工验证，请在浏览器中处理，完成后回终端按 Enter 继续。`

之后：

- 进程暂停等待标准输入
- 用户在可见浏览器中手动完成验证
- 用户回终端按 Enter
- 执行器从当前页面继续

### 停止条件

若人工接管后仍无法恢复到可抓取页面，则终止本次抓取。

## 数据字段标准

每个商品统一映射到现有 `ToyProduct`：

- `productId`
- `sourcePlatform`
- `category`
- `title`
- `productUrl`
- `imageUrl`
- `priceText`
- `priceValue`
- `shopName`
- `popularityLabel`
- `commentCount`
- `commentSummary`
- `positivePoints`
- `negativePoints`
- `capturedAt`
- `batchId`

字段约定：

- `productId` 尽量从京东商品链接中提取
- `popularityLabel` 优先榜单名次，否则用 `热销候选`
- `commentSummary` 控制在一小段可读摘要
- `positivePoints` 取 1 到 3 条
- `negativePoints` 允许为空

## 文件设计

### 新增

- `apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts`
- `apps/mcp-server/src/integrations/jd/extract-jd-toy-products-from-browser.ts`
- `apps/mcp-server/src/integrations/jd/browser-manual-gate.ts`

### 修改

- `apps/mcp-server/package.json`
- `apps/mcp-server/src/index.ts`
- `apps/mcp-server/tests/run-tests.ts`
- `skills/jd-toy-collector/SKILL.md`
- 相关分享文档与 README

### 旧链路处理

旧的 HTML 抓取文件：

- `apps/mcp-server/src/integrations/jd/crawl-jd-toys.ts`
- `apps/mcp-server/src/integrations/jd/parse-jd-ranking.ts`

不再作为主链路使用，并会在实现阶段根据代码影响决定删除或降级为非主入口。

## 测试策略

### 单元测试

- 商品链接到 `productId` 的解析
- 评论摘要到观点数组的映射
- 字段归一化逻辑

### 集成测试

- 浏览器采集结果是否能形成 5 个 `ToyProduct`
- 是否成功调用 `save_toy_products`
- SQLite 中是否存在新增批次与商品记录

### 人工演示验证

- 可见浏览器确实打开
- 人工接管提示出现
- 用户处理后可恢复执行
- 最终能返回批次号与商品 ID

## 风险与应对

### 风险 1：京东页面频繁变化

应对：

- 采用“榜单优先，分类热销兜底”的双路径
- 尽量依赖页面可见文本和通用链接模式，而不是单一 CSS 类名

### 风险 2：风控导致自动化中断

应对：

- 可见浏览器
- 暂停等待人工接管
- 接管后继续

### 风险 3：评论区结构不统一

应对：

- 优先提取可见评论文本
- 只做规则化摘要，不做复杂模型分析

## 验收标准

满足以下条件即视为设计目标达成：

1. OpenClaw 可加载 `jd-toy-collector`
2. Skill 默认触发可见浏览器执行器
3. 浏览器可进入京东玩具热销路径
4. 至少成功抓取并入库 5 个商品
5. 遇到登录/验证码时可暂停等待人工处理后继续
6. SQLite 中能查询到新增批次与商品

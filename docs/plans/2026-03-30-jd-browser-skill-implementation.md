# JD Browser Skill Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将 `jd-toy-collector` 改造成基于可见 Playwright 浏览器的京东玩具热销抓取链路，并通过现有 MCP 服务持久化存储到 SQLite。

**Architecture:** 新增独立的浏览器执行器、页面字段提取模块和人工接管等待模块，只保留“可见浏览器 -> 商品提取 -> `save_toy_products` -> SQLite”这一条主链路。旧的 HTML 解析抓取不再作为主实现保留。

**Tech Stack:** TypeScript、Node.js、Playwright、SQLite、OpenClaw Skills

---

### Task 1: 为浏览器抓取引入 Playwright 依赖与命令入口

**Files:**
- Modify: `apps/mcp-server/package.json`

**Step 1: 写一个失败预期的计划内验证点**

记录目标命令：

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --help
```

当前预期：命令不存在或脚本缺失。

**Step 2: 在 `apps/mcp-server/package.json` 中加入浏览器抓取脚本**

新增脚本：

```json
"crawl:jd:browser": "node --experimental-strip-types ./src/integrations/jd/crawl-jd-toys-browser.ts"
```

并加入 `playwright` 依赖。

**Step 3: 运行命令验证仍然失败于实现缺失，而不是脚本缺失**

Run:

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --help
```

Expected: Node 能找到脚本路径，但脚本尚未创建或实现未完成。

---

### Task 2: 写浏览器人工接管等待模块

**Files:**
- Create: `apps/mcp-server/src/integrations/jd/browser-manual-gate.ts`
- Test: `apps/mcp-server/tests/run-tests.ts`

**Step 1: 写失败测试，覆盖人工暂停判断**

在 `apps/mcp-server/tests/run-tests.ts` 中新增一个最小测试，验证：

- 能识别登录/验证码相关提示文本
- 会生成明确的人工接管原因描述

**Step 2: 运行测试确认失败**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
```

Expected: 新增测试失败，提示函数未定义或返回值不符。

**Step 3: 实现最小等待模块**

模块至少导出：

- 文本检测函数
- 等待用户按 Enter 继续的函数

**Step 4: 运行测试确认通过**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
```

Expected: 新增测试通过，其余测试状态与改动一致。

---

### Task 3: 写浏览器字段提取模块

**Files:**
- Create: `apps/mcp-server/src/integrations/jd/extract-jd-toy-products-from-browser.ts`
- Test: `apps/mcp-server/tests/run-tests.ts`

**Step 1: 写失败测试，覆盖商品字段归一化**

在 `run-tests.ts` 中新增测试，验证：

- 能从商品链接提取 `productId`
- 能把页面字段归一化成 `ToyProduct`
- `popularityLabel` 在无榜单名次时默认 `热销候选`
- 评论摘要可以拆出正负观点

**Step 2: 运行测试确认失败**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
```

Expected: 新测试失败，提示提取/映射函数尚未实现。

**Step 3: 实现最小字段提取与映射函数**

至少导出：

- `extractJdProductIdFromUrl`
- `summarizeJdCommentText`
- `mapBrowserSnapshotToToyProduct`

**Step 4: 运行测试确认通过**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
```

Expected: 新测试通过。

---

### Task 4: 实现可见浏览器抓取执行器

**Files:**
- Create: `apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts`
- Modify: `apps/mcp-server/src/index.ts`

**Step 1: 先让浏览器执行器具备最小可运行骨架**

骨架能力包括：

- 解析 CLI 参数
- 启动可见 Chromium
- 创建 `McpServerContext`
- 输出调试信息

**Step 2: 运行命令验证骨架能启动**

Run:

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite
```

Expected: 浏览器打开，脚本进入最小流程。

**Step 3: 在 `src/index.ts` 导出浏览器执行器入口**

新增浏览器抓取函数导出，确保其他模块与后续文档可引用。

**Step 4: 再次运行命令确认入口完整**

Run:

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite
```

Expected: 浏览器正常打开，且日志显示抓取链路入口完整。

---

### Task 5: 实现“榜单优先，分类热销兜底”的导航流程

**Files:**
- Modify: `apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts`

**Step 1: 写一个针对导航判定的小型失败测试或验证函数**

至少验证：

- 能在候选入口文本中优先选择榜单
- 找不到榜单时退到分类热销

**Step 2: 运行测试确认失败**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
```

Expected: 导航选择逻辑测试失败。

**Step 3: 实现最小导航流程**

包括：

- 打开京东首页
- 搜索或进入玩具分类
- 优先点击榜单/热销榜
- 失败时切换到分类列表热销排序

**Step 4: 运行浏览器命令验证导航有效**

Run:

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite
```

Expected: 浏览器能进入可抓取商品的结果页。

---

### Task 6: 实现人工接管等待点

**Files:**
- Modify: `apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts`
- Modify: `apps/mcp-server/src/integrations/jd/browser-manual-gate.ts`

**Step 1: 在执行器中接入人工接管检测**

当页面出现登录、验证码、风控提示时：

- 输出明确提示
- 暂停等待回车
- 继续后重新检查页面状态

**Step 2: 运行一次浏览器抓取命令验证交互链路完整**

Run:

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite
```

Expected: 如触发验证，终端会停住等待；未触发时直接继续。

---

### Task 7: 实现前 5 个热销商品提取与详情补采集

**Files:**
- Modify: `apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts`
- Modify: `apps/mcp-server/src/integrations/jd/extract-jd-toy-products-from-browser.ts`
- Test: `apps/mcp-server/tests/run-tests.ts`

**Step 1: 写失败测试，覆盖最小快照到 `ToyProduct` 的批量映射**

确保测试验证：

- 能形成 5 条候选商品
- 缺失字段时仍能形成最小合法对象

**Step 2: 运行测试确认失败**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
```

Expected: 批量映射相关测试失败。

**Step 3: 实现列表页抓取**

提取：

- 标题
- 商品链接
- 图片
- 列表价格
- 评论数
- 热度标签

**Step 4: 实现详情页补抓取**

提取：

- 最终标题
- 店铺
- 详情价格
- 评论区摘要
- 正负观点

**Step 5: 运行浏览器抓取验证能得到 5 个商品**

Run:

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5
```

Expected: 输出包含 5 个商品或明确说明少于 5 个的原因。

---

### Task 8: 接入 MCP 持久化并验证 SQLite 写入

**Files:**
- Modify: `apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts`
- Modify: `apps/mcp-server/tests/run-tests.ts`

**Step 1: 写失败测试，覆盖浏览器抓取结果写库摘要**

至少验证：

- `save_toy_products` 返回 `batchId`
- `savedCount` 与传入商品数量一致

**Step 2: 运行测试确认失败**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
```

Expected: 写库摘要测试失败。

**Step 3: 接入 `saveToyProducts`**

将浏览器抓取结果统一写入：

- `crawl_batches`
- `products`
- `product_analysis`

**Step 4: 运行真实抓取命令验证写库**

Run:

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5
```

Expected: 输出 `batchId`、`savedCount`、`productIds`。

**Step 5: 通过 API 查询验证数据库中已有新增商品**

Run:

```powershell
Invoke-RestMethod "http://127.0.0.1:3210/api/products?limit=10"
```

Expected: 返回新增商品列表。

---

### Task 9: 更新 Skill 文档到新浏览器主链路

**Files:**
- Modify: `skills/jd-toy-collector/SKILL.md`
- Modify: `docs/share/tutorial-skill.md`
- Modify: `docs/share/demo-script.md`
- Modify: `README.md`

**Step 1: 修改 Skill 目标与依赖前置**

明确：

- 默认走可见浏览器
- 遇到验证暂停等待人工处理
- 最终通过 MCP 入库

**Step 2: 更新操作命令**

将文档主命令切换到：

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5
```

**Step 3: 更新分享话术**

强调：

- 浏览器像人一样操作
- Skill 负责编排页面流程
- MCP 负责结构化持久化

---

### Task 10: 清理旧链路引用并做最终验证

**Files:**
- Modify: `apps/mcp-server/src/index.ts`
- Modify: `apps/mcp-server/tests/run-tests.ts`
- Modify: 其他仍引用旧 `crawl-jd-toys.ts` / `parse-jd-ranking.ts` 的文档或代码

**Step 1: 搜索旧链路引用**

Run:

```powershell
rg -n "crawl:jd|parseJdRankingHtml|crawl-jd-toys.ts|parse-jd-ranking.ts" D:/code/go/xp
```

**Step 2: 将仍作为主链路的引用替换为浏览器链路**

确保 Skill、README、分享文档主入口都指向浏览器实现。

**Step 3: 运行测试**

Run:

```powershell
npm run test --workspace @ai-share/mcp-server
npm run test:shared
```

Expected: 测试通过或仅剩与人工浏览器相关的明确可解释限制。

**Step 4: 启动 API 并跑一次真实浏览器抓取**

Run:

```powershell
npm run dev --workspace @ai-share/mcp-server
```

另开终端运行：

```powershell
npm run crawl:jd:browser --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5
```

**Step 5: 验证结果**

Run:

```powershell
Invoke-RestMethod http://127.0.0.1:3210/api/stats
Invoke-RestMethod "http://127.0.0.1:3210/api/products?limit=10"
```

Expected: 能看到新增批次与商品。

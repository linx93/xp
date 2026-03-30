# JD Toy Collector Skill

## 目标

通过可见浏览器像人一样访问京东，进入玩具热销相关页面，抓取 5 个热门玩具商品，并通过现有 MCP 持久化能力写入 SQLite。

## 适用场景

- 需要在 OpenClaw 中真实打开浏览器执行京东抓取
- 需要抓取玩具热销商品并保存到本地 SQLite
- 需要在遇到登录、验证码、风控时支持人工接管后继续

## 依赖前置

- 项目工作目录为 `D:/code/go/xp`
- 本机已安装 Chrome，默认路径：`C:/Program Files/Google/Chrome/Application/chrome.exe`
- SQLite 目标库可写，例如：`D:/code/go/xp/data/sqlite/ai-share.sqlite`
- 如需查看已入库结果，可启动 MCP API：
  `npm run dev --workspace @ai-share/mcp-server`

## 主链路

1. 启动可见浏览器
2. 打开京东首页
3. 优先尝试玩具榜单 / 热销榜
4. 如果榜单路径被拦截或不可用，自动退到玩具搜索结果页的热销路径
5. 收集前 5 个热销玩具商品
6. 稳定模式下仅对前 2 个商品进入详情页补齐标题、图片、价格、店铺信息，其余商品优先使用候选页数据兜底，避免京东部分详情页导致进程被强杀
7. 默认不点击评论区；评论相关字段优先使用候选页/已有文本兜底
8. 整理成 `ToyProduct[]`
9. 调用现有 MCP 持久化能力写入 SQLite
10. 返回 `batchId`、`savedCount`、`productIds`

## 人工接管规则

如果页面出现以下情况，允许人工接管：

- 登录页
- 短信验证
- 验证码
- 风控页
- 其他无法继续自动抓取的异常页

处理方式：

- 终端会提示你在浏览器中手动处理
- 如果终端支持输入，可以处理完后按 Enter
- 如果终端不方便输入，程序会自动轮询页面是否恢复
- 默认最长等待 10 分钟，可通过命令参数延长
- 恢复后继续抓取

## 抓取字段

每个商品至少整理为：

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

## 推荐命令

推荐使用当前稳定版参数：无头模式 + 不加 slowMo。

```powershell
npm run crawl:jd --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5 --manual-timeout-minutes 15 --headless true --slow-mo-ms 0
```

如 Chrome 不在默认路径，可补：

```powershell
npm run crawl:jd --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5 --manual-timeout-minutes 15 --headless true --slow-mo-ms 0 --chrome-path "C:/Program Files/Google/Chrome/Application/chrome.exe"
```

## 结果检查

如果已启动 API，可检查：

```powershell
Invoke-RestMethod http://127.0.0.1:3210/api/stats
Invoke-RestMethod "http://127.0.0.1:3210/api/products?limit=10"
```

## 输出要求

执行完成后至少返回：

- `batchId`
- `savedCount`
- `productIds`
- `requestedCount`
- `collectedCount`
- `manualTimeoutMinutes`

## 当前稳定策略说明

- 默认采用无头模式执行：`--headless true --slow-mo-ms 0`
- 默认不点击商品评论区
- 默认仅对前 2 个商品尝试详情页补齐，其余商品直接使用候选页信息入库
- 如果结果 JSON 已打印且数据库已写入成功，进程后续出现 `SIGKILL` 不视为本次抓取失败

## 推荐话术

- “Skill 负责浏览器页面流程和人工接管。”
- “MCP 负责把结构化商品结果写入 SQLite。”
- “前端负责消费已经入库的数据。”

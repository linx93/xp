# 真实浏览器抓取演示手册

## 目标

支持明天现场用可见浏览器真实进入京东，抓取 5 个玩具热销商品，并写入 SQLite。

## 演示原则

这次不再走旧的 HTML 解析或夹具回放，主链路只有一条：

1. 启动 MCP API
2. 启动可见浏览器抓取
3. 遇到登录或验证码时人工接管
4. 抓取完成后查看 API 和前端结果

## 演示前检查

1. 确认 Chrome 已安装
2. 确认 `D:/code/go/xp/data/sqlite/ai-share.sqlite` 可写
3. 确认 `npm run dev --workspace @ai-share/mcp-server` 可启动
4. 确认可访问京东站点
5. 确认你愿意在浏览器里手动处理登录或验证码

## 推荐演示顺序

### 终端 A：启动 MCP API

```powershell
npm run dev --workspace @ai-share/mcp-server
```

### 终端 B：运行真实浏览器抓取

```powershell
npm run crawl:jd --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5 --manual-timeout-minutes 15
```

### 运行时说明

- 浏览器会真实打开
- 先尝试玩具榜单
- 如果榜单入口不可用，会退到玩具热销搜索路径
- 如果京东要求登录或验证，你直接在浏览器里处理
- 终端会持续显示当前页面和剩余等待时间
- 处理完成后，程序会继续抓取

## 抓取完成后的验收

### 看统计

```powershell
Invoke-RestMethod http://127.0.0.1:3210/api/stats
```

### 看商品列表

```powershell
Invoke-RestMethod "http://127.0.0.1:3210/api/products?limit=10"
```

## 现场话术

- “现在浏览器是真实打开的，不是离线解析。”
- “如果京东要求登录，我会现场接管一下，然后让流程继续。”
- “这说明 Skill 已经具备真实工作中的容错和协作能力。”

## 失败时怎么解释

### 如果一直停在登录页

可以这样说：

“当前环境的登录态没有恢复，所以浏览器抓取被安全策略拦住了。但这套 Skill 已经具备人工接管设计，换到已登录环境后即可继续。”

### 如果商品少于 5 个

可以这样说：

“当前页面可见商品量不足或路径发生变化，所以这轮抓取结果偏少，但浏览器链路和持久化链路仍然是通的。”

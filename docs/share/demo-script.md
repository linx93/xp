# Demo Script

## 开场

今天我不想只讲概念，我想直接带大家看一条真实链路：
AI 助手如何像人一样打开浏览器进入京东，抓取玩具热销商品，再通过 MCP 写入 SQLite，最后在 Vue 3 后台前端里展示出来。

## 第一段：先把两个概念讲清楚

### 话术

很多同学会把 MCP 和 Skill 混在一起。

我的建议是先记住一句话：

- MCP 管能力接入
- Skill 管任务方法

MCP 更像插座标准，Skill 更像 SOP 手册。

## 第二段：讲项目架构

### 话术

这次 Demo 我们拆成四层：

1. Skill 层：负责浏览器抓取流程和人工接管
2. MCP 层：负责结构化写入和读出
3. SQLite 层：负责存储批次、商品、评论分析
4. Frontend 层：负责在 Vue 3 + Element Plus 后台中展示结果

### 展示文件

- `skills/jd-toy-collector/SKILL.md`
- `apps/mcp-server/src/integrations/jd/crawl-jd-toys-browser.ts`
- `apps/mcp-server/src/integrations/jd/browser-manual-gate.ts`
- `apps/mcp-server/src/index.ts`
- `apps/frontend/src/main.ts`

## 第三段：现场演示抓取与入库

### 动作 1：运行测试

```powershell
npm run test --workspace @ai-share/mcp-server
npm run test:shared
```

### 动作 2：启动 MCP API

```powershell
npm run dev --workspace @ai-share/mcp-server
```

### 动作 3：启动可见浏览器抓取

```powershell
npm run crawl:jd --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5 --manual-timeout-minutes 15
```

### 话术

这一步最重要，因为现在不是离线解析 HTML，而是真实打开浏览器去跑。

如果京东弹登录或验证码，我就现场手动处理，然后让流程继续。这正好说明 Skill 已经不是脆弱脚本，而是支持人工接管的工作流。

## 第四段：解释数据是怎么流动的

### 话术

大家可以看这条链路：

- 浏览器真实打开京东页面
- Skill 决定先走榜单还是热销分类路径
- 浏览器提取商品字段与评论摘要
- MCP 持久化能力把 `ToyProduct` 写入 SQLite
- API 提供列表、详情和统计
- Vue 前端消费这些结构化结果

## 第五段：前端演示顺序

1. 总览页：看总商品量、批次和统计
2. 列表页：看商品列表和筛选
3. 详情页：看评论摘要、正负观点和链接

## 第六段：强调为什么这套设计可复用

如果明天不是抓京东玩具，而是抓其他品类，其实底层持久化和展示层都不用重写。

真正变化的主要是：

- Skill 的页面流程
- 浏览器字段提取逻辑

## 收尾总结

今天这套 Demo 想证明的不是“AI 会抓网页”，而是：

1. Skill 让 AI 的网页操作流程可复用
2. MCP 让结构化结果可稳定入库
3. 前端让这条链路变成真正可展示、可复盘、可继续扩展的系统

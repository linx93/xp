# Skill Tutorial

## 教程目标

实现一个适合 OpenClaw 使用的 Skill，让 AI 真实打开可见浏览器进入京东，抓取玩具热销商品，并通过现有 MCP 持久化能力写入 SQLite。

## 先讲一句最重要的话

Skill 不是“让 AI 更聪明”，而是“让 AI 在真实网页环境里更稳定地做同一件事”。

## 步骤 1：先明确 Skill 的工作边界

文件：`skills/jd-toy-collector/SKILL.md`

这次 Skill 的边界非常明确：

1. 真实打开浏览器
2. 进入京东玩具热销相关页面
3. 抓取 5 个商品
4. 遇到验证允许人工接管
5. 通过 MCP 持久化能力写入 SQLite

## 步骤 2：把“浏览器执行”写成标准流程

主流程建议固定为：

1. 启动可见 Chrome
2. 打开京东首页
3. 优先尝试玩具榜单或热销榜
4. 如果榜单不可用，退回玩具搜索结果页的热销路径
5. 收集前 5 个商品
6. 进入详情页补齐字段
7. 调用 MCP 持久化写库
8. 输出本次抓取摘要

## 步骤 3：把人工接管写进 Skill

真实网页抓取如果不处理登录和验证码，Skill 很容易在现场直接失效。

所以这次 Skill 必须明确：

- 遇到登录页可以暂停
- 遇到验证码可以暂停
- 处理完成后继续
- 如果长时间无法恢复，则本次抓取终止
- 可通过命令参数延长人工接管等待时间

这一步是让 Skill 从“脚本说明”变成“可落地工作流”的关键。

## 步骤 4：固定字段映射

抓到的页面信息最终还是要统一成 `ToyProduct`。

关键字段包括：

- `productId`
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

## 步骤 5：把 Skill 和 MCP 接起来

这一步是整个分享最值得演示的部分：

- Skill 负责编排浏览器页面流程
- MCP 负责把统一结构的数据写入 SQLite
- 前端负责读取 SQLite 中的结构化结果

一句最容易记住的话术：

“Skill 管流程，MCP 管能力。”

## 步骤 6：准备可见浏览器命令

```powershell
npm run crawl:jd --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5 --manual-timeout-minutes 15
```

如需显式指定 Chrome：

```powershell
npm run crawl:jd --workspace @ai-share/mcp-server -- --db-path D:/code/go/xp/data/sqlite/ai-share.sqlite --limit 5 --manual-timeout-minutes 15 --chrome-path "C:/Program Files/Google/Chrome/Application/chrome.exe"
```

## 步骤 7：演示时怎么解释人工接管

如果京东要求登录或验证，可以直接这样讲：

- “这不是脚本失败，而是真实业务页面的安全策略。”
- “Skill 现在支持人工接管，所以它不是一次性脚本，而是可协作工作流。”
- “验证完成后继续抓取，这才符合真实工作环境。”

## 一句话总结

这版 Skill 的目标不是离线解析网页，而是让 OpenClaw 真正像人一样打开浏览器、处理真实页面、抓取商品，并把结果稳定沉淀到 SQLite。

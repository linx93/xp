import fs from "node:fs";
import path from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import { ensureDatabase, type McpServerContext } from "../../db/client.ts";
import { saveToyProducts } from "../../services/save-toy-products.ts";
import { isMainModule } from "../../utils/is-main-module.ts";
import { detectManualGateMatch, waitForManualContinue } from "./browser-manual-gate.ts";
import { buildCanonicalJdProductUrl, mapBrowserSnapshotToToyProduct, type BrowserToyProductSnapshot } from "./extract-jd-toy-products-from-browser.ts";

const JD_HOME_URL = "https://www.jd.com/";
const JD_TOY_RANKING_URL = "https://www.jd.com/phb/key_6233bf7ad683f602485b.html";
const JD_TOY_SEARCH_URL = "https://search.jd.com/Search?keyword=%E5%84%BF%E7%AB%A5%E7%8E%A9%E5%85%B7";
const DEFAULT_DB_PATH = "D:/code/go/xp/data/sqlite/ai-share.sqlite";
const DEFAULT_CHROME_PATH = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const DEFAULT_STORAGE_STATE_PATH = "D:/code/go/xp/data/browser/jd-toy-collector-storage-state.json";
const DEFAULT_LIMIT = 5;
const DEFAULT_MANUAL_TIMEOUT_MS = 10 * 60 * 1000;
const SEARCH_HOT_LABEL = "\u641c\u7d22\u70ed\u9500";
const SUPPLEMENTAL_HOT_LABEL = "\u8865\u5145\u70ed\u9500";

const TOY_INCLUDE_KEYWORDS = ["玩具", "儿童", "益智", "积木", "拼图", "娃娃", "毛绒", "公仔", "手办", "盲盒", "遥控", "模型", "拼装", "磁力片", "过家家", "桌游", "棋类", "泡泡", "滑板车", "乐高", "宝宝"];
const TOY_EXCLUDE_KEYWORDS = ["游戏软件", "会声会影", "键盘", "鼠标", "显卡", "手机", "耳机", "卡带", "显示器", "路由器", "打印机", "办公", "摄像头", "SSD", "硬盘"];

type BrowserCrawlInput = {
  category?: string;
  chromePath?: string;
  storageStatePath?: string;
  limit?: number;
  manualTimeoutMs?: number;
  headless?: boolean;
  slowMoMs?: number;
};

type CandidateProduct = BrowserToyProductSnapshot & {
  productUrl: string;
};

function parseCliArgs(argv: string[]) {
  const parsed: Record<string, string> = {};

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token?.startsWith("--")) continue;

    const key = token.slice(2);
    const value = argv[index + 1];
    if (value && !value.startsWith("--")) {
      parsed[key] = value;
      index += 1;
    } else {
      parsed[key] = "true";
    }
  }

  return parsed;
}

function normalizeWhitespace(value: string | null | undefined) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function normalizeUrl(url: string) {
  if (url.startsWith("//")) {
    return `https:${url}`;
  }

  return url;
}


function isLikelyToyTitle(value: string | null | undefined) {
  const normalized = normalizeWhitespace(value).toLowerCase();
  if (!normalized) {
    return false;
  }

  if (TOY_EXCLUDE_KEYWORDS.some((keyword) => normalized.includes(keyword.toLowerCase()))) {
    return false;
  }

  return TOY_INCLUDE_KEYWORDS.some((keyword) => normalized.includes(keyword.toLowerCase()));
}

function filterToyCandidates(items: CandidateProduct[], sourceLabel: string) {
  const filtered = items.filter((item) => isLikelyToyTitle(item.title));
  console.log(`${sourceLabel} 原始候选 ${items.length} 个，玩具过滤后 ${filtered.length} 个。`);
  return filtered;
}


function dedupeCandidateProducts(items: CandidateProduct[]) {
  const seen = new Set<string>();
  const deduped: CandidateProduct[] = [];

  for (const item of items) {
    const canonicalUrl = buildCanonicalJdProductUrl(item.productUrl) || normalizeUrl(item.productUrl);
    const key = canonicalUrl || `${normalizeWhitespace(item.title)}|${normalizeWhitespace(item.priceText)}`;
    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    deduped.push({
      ...item,
      productUrl: canonicalUrl
    });
  }

  return deduped;
}

function resolveChromeExecutablePath(inputPath?: string) {
  const candidates = [inputPath, process.env.CHROME_PATH, process.env.GOOGLE_CHROME_PATH, DEFAULT_CHROME_PATH]
    .map((value) => normalizeWhitespace(value))
    .filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(`Unable to find a Chrome executable. Checked: ${candidates.join(", ")}`);
}

function resolveStorageStatePath(inputPath?: string) {
  const storageStatePath = path.resolve(normalizeWhitespace(inputPath) || DEFAULT_STORAGE_STATE_PATH);
  fs.mkdirSync(path.dirname(storageStatePath), { recursive: true });
  return storageStatePath;
}

export function parseManualTimeoutMs(input: string | number | null | undefined) {
  const fallback = DEFAULT_MANUAL_TIMEOUT_MS;
  const numeric = typeof input === "number" ? input : Number(String(input ?? "").trim());

  if (!Number.isFinite(numeric) || numeric <= 0) {
    return fallback;
  }

  return Math.round(numeric * 60 * 1000);
}

function parseBooleanFlag(input: string | boolean | null | undefined, fallback = false) {
  if (typeof input === "boolean") {
    return input;
  }

  const normalized = normalizeWhitespace(input).toLowerCase();
  if (!normalized) {
    return fallback;
  }

  if (["1", "true", "yes", "y", "on"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "n", "off"].includes(normalized)) {
    return false;
  }

  return fallback;
}

function parseOptionalNumber(input: string | number | null | undefined, fallback: number) {
  const numeric = typeof input === "number" ? input : Number(String(input ?? "").trim());
  if (!Number.isFinite(numeric) || numeric < 0) {
    return fallback;
  }

  return Math.round(numeric);
}

async function persistStorageState(context: BrowserContext, storageStatePath: string) {
  await context.storageState({ path: storageStatePath });
  console.log(`已更新浏览器登录态缓存：${storageStatePath}`);
}

async function waitForPageSettled(page: Page, delayMs = 1500) {
  await page.waitForLoadState("domcontentloaded", { timeout: 30000 }).catch(() => undefined);
  await page.waitForTimeout(delayMs);
}

async function getPageText(page: Page) {
  return await page.locator("body").innerText({ timeout: 3000 }).catch(() => "");
}

async function getManualBlockInfo(page: Page) {
  const url = page.url();
  const title = await page.title().catch(() => "");
  const urlReason = /passport\.jd\.com|captcha|verify|login|risk_handler|privatedomain\/risk_handler/i.test(url)
    ? {
        reason: /risk_handler|privatedomain\/risk_handler/i.test(url) ? "检测到风控或访问异常提示" : "检测到登录或验证页面，需要人工处理后继续",
        source: "url",
        matchedText: url,
        context: `title=${title}`
      }
    : null;
  const textMatch = detectManualGateMatch(await getPageText(page));

  if (urlReason) {
    return urlReason;
  }

  if (!textMatch) {
    return null;
  }

  return {
    reason: textMatch.reason,
    source: "text",
    matchedText: textMatch.matchedText,
    context: textMatch.context
  };
}

async function waitForManualBlockClear(page: Page, timeoutMs = DEFAULT_MANUAL_TIMEOUT_MS) {
  const startedAt = Date.now();
  let lastLogBucket = -1;

  while (Date.now() - startedAt < timeoutMs) {
    await waitForPageSettled(page, 2000);
    const info = await getManualBlockInfo(page);

    if (!info) {
      console.log("人工接管已完成，页面恢复正常，继续抓取。");
      return;
    }

    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    const currentBucket = Math.floor(elapsedSeconds / 15);
    if (currentBucket > lastLogBucket) {
      lastLogBucket = currentBucket;
      const remainingSeconds = Math.max(0, Math.ceil((timeoutMs - (Date.now() - startedAt)) / 1000));
      console.log(`仍在等待人工处理京东登录/验证，当前页面：${page.url()}，剩余约 ${remainingSeconds} 秒。`);
    }
  }

  throw new Error("人工接管等待超时，页面仍未恢复到可继续抓取的状态");
}

async function ensureNoManualBlock(
  page: Page,
  timeoutMs = DEFAULT_MANUAL_TIMEOUT_MS,
  onManualCleared?: () => Promise<void>
) {
  const info = await getManualBlockInfo(page);

  if (!info) {
    return false;
  }

  await page.bringToFront().catch(() => undefined);
  console.log(`检测到需要人工接管，当前页面：${page.url()}`);
  console.log(`命中依据：source=${info.source} matched=${info.matchedText}`);
  console.log(`命中上下文：${info.context}`);
  console.log(`人工接管最长等待约 ${Math.ceil(timeoutMs / 60000)} 分钟。`);
  await waitForManualContinue(
    `${info.reason}，请在浏览器中处理。处理完成后如果终端可输入就按 Enter；否则我会自动轮询等待页面恢复。`
  );
  await waitForManualBlockClear(page, timeoutMs);

  if (onManualCleared) {
    await onManualCleared();
  }

  return true;
}

async function clickFirstVisibleText(page: Page, texts: string[]) {
  for (const text of texts) {
    const locator = page.getByText(text, { exact: false }).first();
    const visible = await locator.isVisible().catch(() => false);
    if (!visible) {
      continue;
    }

    await locator.click({ timeout: 3000 }).catch(() => undefined);
    await waitForPageSettled(page, 1200);
    return true;
  }

  return false;
}

async function submitToySearch(page: Page) {
  const selectors = ["#key", "input[name='keyword']", "input[placeholder*='搜索']"];

  for (const selector of selectors) {
    const locator = page.locator(selector).first();
    const visible = await locator.isVisible().catch(() => false);
    if (!visible) {
      continue;
    }

    await locator.fill("儿童玩具");
    await locator.press("Enter");
    await waitForPageSettled(page, 1500);
    return true;
  }

  return false;
}

async function extractCandidateProducts(page: Page, limit: number, fallbackLabel: string) {
  await page.waitForTimeout(1200);
  for (let index = 0; index < 4; index += 1) {
    await page.mouse.wheel(0, 1800).catch(() => undefined);
    await page.waitForTimeout(500);
  }

  const items = await page.evaluate(({ maxCount, label }) => {
    const normalize = (value: string | null | undefined) => String(value ?? "").replace(/\s+/g, " ").trim();
    const toAbsolute = (value: string) => (value.startsWith("//") ? `https:${value}` : value);
    const decodeValue = (value: string) => {
      if (!value) return "";
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    };
    const readQueryParam = (href: string, key: string) => {
      try {
        return normalize(new URL(toAbsolute(href)).searchParams.get(key));
      } catch {
        return "";
      }
    };
    const decodeQueryParam = (href: string, key: string) => normalize(decodeValue(readQueryParam(href, key)));
    const pickText = (root: Element | null, selectors: string[]) => {
      if (!root) return null;
      for (const selector of selectors) {
        const element = root.querySelector(selector);
        const text = normalize(element?.textContent);
        if (text) return text;
      }
      return null;
    };
    const pickAttr = (root: Element | null, selectors: string[], attributes: string[]) => {
      if (!root) return null;
      for (const selector of selectors) {
        const element = root.querySelector(selector);
        if (!element) continue;
        for (const attribute of attributes) {
          const value = normalize(element.getAttribute(attribute));
          if (value) return value;
        }
      }
      return null;
    };
    const readHref = (element: Element | null) => {
      if (!element) return "";
      return normalize(
        (element as HTMLAnchorElement).href ||
          element.getAttribute("href") ||
          element.getAttribute("data-href") ||
          element.getAttribute("data-url")
      );
    };

    const seedNodes = new Set<Element>();
    const productSelectors = [
      "[data-sku]",
      "li[class*=\"gl-item\"]",
      "li[class*=\"item\"]",
      "div[class*=\"gl-i-wrap\"]",
      "div[class*=\"goods\"]",
      "div[class*=\"product\"]",
      "div[class*=\"card\"]",
      "article"
    ];

    for (const selector of productSelectors) {
      for (const node of Array.from(document.querySelectorAll(selector))) {
        seedNodes.add(node);
      }
    }

    for (const anchor of Array.from(document.querySelectorAll("a[href], a[data-href]"))) {
      const href = readHref(anchor);
      if (!href) continue;
      if (!/jd\.com|360buyimg|\/(\d{6,})\.html/i.test(href)) continue;
      seedNodes.add(anchor.closest("li, article, div") ?? anchor);
    }

    const seen = new Set<string>();
    const results: Array<{
      title: string;
      productUrl: string;
      imageUrl: string | null;
      priceText: string | null;
      shopName: string | null;
      popularityLabel: string | null;
      commentCountText: string | null;
      commentSummaryText: string | null;
    }> = [];

    for (const node of seedNodes) {
      const container = node.closest("li, article, div") ?? node;
      const primaryLink =
        container.querySelector("a[href*=\"item.jd.com/\"]") ??
        container.querySelector("a[data-href*=\"item.jd.com/\"]") ??
        container.querySelector("a[href*=\"jdcs.jd.com\"]") ??
        container.querySelector("a[href]") ??
        container.querySelector("a[data-href]");
      const rawHref = readHref(primaryLink as Element | null);
      const productUrl = rawHref ? toAbsolute(rawHref) : "";
      const textBlock = normalize(container.textContent);
      const queryTitle = decodeQueryParam(productUrl, "wname");
      const sellerFromUrl = decodeQueryParam(productUrl, "seller");
      const queryCommentCount = decodeQueryParam(productUrl, "commentNum");
      const evaluationRate = normalize(readQueryParam(productUrl, "evaluationRate"));
      const title =
        pickText(container, [
          "[class*=\"title\"]",
          "[class*=\"name\"]",
          "[class*=\"p-name\"]",
          "h3",
          "h4",
          "strong"
        ]) ||
        normalize((primaryLink as Element | null)?.textContent) ||
        normalize((primaryLink as Element | null)?.getAttribute("title")) ||
        queryTitle ||
        pickAttr(container, ["img"], ["alt", "title", "data-alt"]);

      const imageUrl =
        pickAttr(container, ["img"], ["src", "data-lazy-img", "data-src", "source-data-lazy-img", "data-img"]) ||
        null;
      const priceText =
        pickText(container, [".p-price", ".price", "[class*=\"price\"]"]) ||
        (textBlock.match(/\d+(?:\.\d+)?/)?.[0] ?? null);
      const commentCountText =
        pickText(container, ["[class*=\"comment\"]", "[class*=\"evaluate\"]"]) ||
        (queryCommentCount ? (/(?:\u8bc4\u8bba|\u597d\u8bc4)/.test(queryCommentCount) ? queryCommentCount : `${queryCommentCount}\u8bc4\u8bba`) : null) ||
        (textBlock.match(/(\d+(?:\.\d+)?\u4e07?\+?)\s*(?:\u8bc4\u8bba|\u597d\u8bc4)/)?.[0] ?? null);
      const popularityMatch = textBlock.match(/TOP\s*\d+|\u7b2c\s*\d+\s*\u540d|\u70ed\u9500|\u7206\u6b3e|\u4eba\u6c14|\u9500\u91cf/i);
      const popularityLabel = popularityMatch ? normalize(popularityMatch[0]) : label;
      const commentSummaryText = evaluationRate && queryCommentCount
        ? `\u8bc4\u4ef7\u7387${evaluationRate}%\uff0c\u8bc4\u8bba\u91cf${queryCommentCount}`
        : null;

      const score = [title, imageUrl, priceText, commentCountText, /\/\d{6,}\.html/i.test(productUrl) ? productUrl : ""].filter(Boolean).length;
      if (!title || title.length < 2 || score < 2) {
        continue;
      }

      const dedupeKey = productUrl || `${title}|${priceText ?? ""}`;
      if (seen.has(dedupeKey)) {
        continue;
      }

      results.push({
        title,
        productUrl,
        imageUrl,
        priceText,
        shopName: sellerFromUrl || null,
        popularityLabel,
        commentCountText,
        commentSummaryText
      });
      seen.add(dedupeKey);

      if (results.length >= maxCount) {
        break;
      }
    }

    return results;
  }, { maxCount: limit, label: fallbackLabel });

  console.log(`??????? ${items.length} ???????????${page.url()}`);

  return dedupeCandidateProducts(
    items
      .filter((item) => Boolean(item.productUrl))
      .map((item) => ({
        ...item,
        productUrl: buildCanonicalJdProductUrl(normalizeUrl(item.productUrl)) || normalizeUrl(item.productUrl)
      }))
  ) satisfies CandidateProduct[];
}

async function extractDetailSnapshot(page: Page, fallback: CandidateProduct) {
  const snapshot = await page.evaluate((input) => {
    const normalize = (value: string | null | undefined) => String(value ?? "").replace(/\s+/g, " ").trim();
    const pickText = (selectors: string[]) => {
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        const text = normalize(element?.textContent);
        if (text) return text;
      }
      return null;
    };
    const pickAttr = (selectors: string[], attributes: string[]) => {
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (!element) continue;
        for (const attribute of attributes) {
          const value = normalize(element.getAttribute(attribute));
          if (value) return value;
        }
      }
      return null;
    };

    const commentNodes = Array.from(
      document.querySelectorAll(
        ".comment-con, .comment-content, .comment-item p, .comment-item .comment-item-content, [class*=\"comment\"] p, [data-hook=\"comment\"] p"
      )
    )
      .map((node) => normalize(node.textContent))
      .filter((text) => text.length >= 6 && !/全部评价|好评度|晒图|问答/.test(text));

    const commentSummaryText = commentNodes.slice(0, 3).join("，") || input.commentSummaryText || null;

    const title =
      pickText(["div.sku-name", ".sku-name", ".itemInfo-wrap .sku-name", "h1"]) ??
      input.title;

    const priceText =
      pickText([".p-price .price", ".price", "[class*=\"price\"]"]) ??
      input.priceText ??
      null;

    const shopName =
      pickText(["#crumb-wrap ~ div .name a", ".shopName", "#shop-name", "[class*=\"shop\"] a"]) ??
      input.shopName ??
      null;

    const commentCountText =
      pickText(["#comment-count", "#comment-count a", "[class*=\"comment-count\"]", "[class*=\"commentCount\"]"]) ??
      input.commentCountText ??
      null;

    const imageUrl =
      pickAttr(["#spec-img", "#spec-n1 img", ".jqzoom img", "img[src*=\"360buyimg\"]"], ["src", "data-origin", "data-lazy-img"]) ??
      input.imageUrl ??
      null;

    return {
      title,
      productUrl: window.location.href,
      imageUrl,
      priceText,
      shopName,
      popularityLabel: input.popularityLabel,
      commentCountText,
      commentSummaryText
    };
  }, fallback);

  return {
    ...snapshot,
    title: isLikelyToyTitle(snapshot.title) ? snapshot.title : fallback.title,
    productUrl: buildCanonicalJdProductUrl(snapshot.productUrl) || fallback.productUrl,
    imageUrl: snapshot.imageUrl || fallback.imageUrl || null,
    priceText: snapshot.priceText || fallback.priceText || null,
    shopName: snapshot.shopName || fallback.shopName || null,
    commentCountText: snapshot.commentCountText || fallback.commentCountText || null,
    commentSummaryText: snapshot.commentSummaryText || fallback.commentSummaryText || null
  };
}

async function enrichProductFromDetail(
  context: BrowserContext,
  storageStatePath: string,
  candidate: CandidateProduct,
  manualTimeoutMs: number
) {
  const page = await context.newPage();

  try {
    const detailUrl = buildCanonicalJdProductUrl(candidate.productUrl) || candidate.productUrl;
    console.log(`[detail] open ${detailUrl}`);
    await page.goto(detailUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    console.log(`[detail] loaded ${detailUrl}`);
    await waitForPageSettled(page, 1800);
    await ensureNoManualBlock(page, manualTimeoutMs, async () => persistStorageState(context, storageStatePath));
    console.log(`[detail] extract snapshot without comment click ${detailUrl}`);
    return await extractDetailSnapshot(page, { ...candidate, productUrl: detailUrl });
  } finally {
    console.log(`[detail] close page ${candidate.productUrl}`);
    await page.close().catch(() => undefined);
  }
}

async function tryRankingPath(page: Page, limit: number) {
  console.log("开始尝试玩具榜单入口。");
  await page.goto(JD_TOY_RANKING_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  await waitForPageSettled(page, 1800);

  const blockInfo = await getManualBlockInfo(page);
  if (blockInfo) {
    throw new Error(`${blockInfo.reason} | source=${blockInfo.source} | matched=${blockInfo.matchedText} | context=${blockInfo.context}`);
  }

  const candidates = await extractCandidateProducts(page, limit, "热销榜单");
  return filterToyCandidates(candidates, "榜单入口");
}

async function trySearchHotSalePath(
  page: Page,
  context: BrowserContext,
  storageStatePath: string,
  limit: number,
  manualTimeoutMs: number
) {
  console.log("?????????????");
  await page.goto(JD_HOME_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  await waitForPageSettled(page, 1500);
  await ensureNoManualBlock(page, manualTimeoutMs, async () => persistStorageState(context, storageStatePath));

  try {
    console.log("??????????????????");
    const retriedRankingCandidates = await tryRankingPath(page, limit);
    if (retriedRankingCandidates.length > 0) {
      return retriedRankingCandidates.slice(0, limit);
    }
  } catch (error) {
    console.warn(`Ranking retry after manual login still unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }

  const searched = await submitToySearch(page);
  if (!searched) {
    await page.goto(JD_TOY_SEARCH_URL, { waitUntil: "domcontentloaded", timeout: 60000 });
    await waitForPageSettled(page, 1500);
  }

  await ensureNoManualBlock(page, manualTimeoutMs, async () => persistStorageState(context, storageStatePath));
  await clickFirstVisibleText(page, ["????", "??", "????"]);
  await clickFirstVisibleText(page, ["??", "??", "??"]);
  await waitForPageSettled(page, 1500);
  await ensureNoManualBlock(page, manualTimeoutMs, async () => persistStorageState(context, storageStatePath));

  let mergedCandidates = filterToyCandidates(
    await extractCandidateProducts(page, Math.max(limit * 4, 16), SEARCH_HOT_LABEL),
    SEARCH_HOT_LABEL
  );

  const supplementalSearchUrls = [
    "https://search.jd.com/Search?keyword=%E7%8E%A9%E5%85%B7",
    "https://search.jd.com/Search?keyword=%E5%84%BF%E7%AB%A5%E7%8E%A9%E5%85%B7%20%E7%A4%BC%E7%89%A9",
    "https://search.jd.com/Search?keyword=%E7%9B%8A%E6%99%BA%E7%8E%A9%E5%85%B7"
  ];

  for (const supplementalUrl of supplementalSearchUrls) {
    if (mergedCandidates.length >= limit) {
      break;
    }

    await page.goto(supplementalUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    await waitForPageSettled(page, 1500);
    await ensureNoManualBlock(page, manualTimeoutMs, async () => persistStorageState(context, storageStatePath));
    await clickFirstVisibleText(page, ["??", "??", "??"]);
    await waitForPageSettled(page, 1200);

    const supplementalCandidates = filterToyCandidates(
      await extractCandidateProducts(page, Math.max(limit * 3, 12), SUPPLEMENTAL_HOT_LABEL),
      SUPPLEMENTAL_HOT_LABEL
    );

    mergedCandidates = dedupeCandidateProducts([...mergedCandidates, ...supplementalCandidates]);
  }

  return mergedCandidates.slice(0, limit);
}

async function collectTopToyCandidates(
  page: Page,
  context: BrowserContext,
  storageStatePath: string,
  limit: number,
  manualTimeoutMs: number
) {
  let rankingCandidates: CandidateProduct[] = [];

  try {
    rankingCandidates = await tryRankingPath(page, limit);
  } catch (error) {
    console.warn(`Ranking path unavailable, falling back to toy search hot-sale flow: ${error instanceof Error ? error.message : String(error)}`);
  }

  if (rankingCandidates.length >= Math.min(limit, 3)) {
    return rankingCandidates.slice(0, limit).map((item, index) => ({
      ...item,
      popularityLabel: item.popularityLabel ?? `TOP ${index + 1}`
    }));
  }

  const searchCandidates = await trySearchHotSalePath(page, context, storageStatePath, limit, manualTimeoutMs);
  if (searchCandidates.length > 0) {
    return searchCandidates.slice(0, limit);
  }

  return rankingCandidates.slice(0, limit);
}

export async function crawlJdToyProductsWithBrowser(
  server: McpServerContext,
  input?: BrowserCrawlInput
) {
  const chromePath = resolveChromeExecutablePath(input?.chromePath);
  const storageStatePath = resolveStorageStatePath(input?.storageStatePath);
  const limit = Number.isFinite(input?.limit) ? Number(input?.limit) : DEFAULT_LIMIT;
  const manualTimeoutMs =
    typeof input?.manualTimeoutMs === "number" && Number.isFinite(input.manualTimeoutMs) && input.manualTimeoutMs > 0
      ? input.manualTimeoutMs
      : DEFAULT_MANUAL_TIMEOUT_MS;
  const capturedAt = new Date().toISOString();
  const batchId = `jd-browser-${Date.now()}`;
  const headless = input?.headless ?? false;
  const slowMoMs = input?.slowMoMs ?? 150;
  console.log(
    `准备启动${headless ? "无头" : "可见"}浏览器抓取，目标商品数 ${limit}，人工接管等待 ${Math.ceil(manualTimeoutMs / 60000)} 分钟，登录态缓存 ${storageStatePath}，slowMo=${slowMoMs}ms。`
  );

  const browser: Browser = await chromium.launch({
    executablePath: chromePath,
    headless,
    slowMo: slowMoMs
  });

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 960 },
      locale: "zh-CN",
      storageState: fs.existsSync(storageStatePath) ? storageStatePath : undefined
    });
    const page = await context.newPage();
    const candidates = await collectTopToyCandidates(page, context, storageStatePath, limit, manualTimeoutMs);

    if (candidates.length === 0) {
      throw new Error("未能在京东页面中识别到可用的玩具商品候选项");
    }

    console.log(`已识别 ${candidates.length} 个候选商品，开始进入详情页补齐字段。`);
    const detailSnapshots: BrowserToyProductSnapshot[] = [];
    const detailEnrichLimit = Math.min(2, limit);
    for (const [index, candidate] of candidates.slice(0, limit).entries()) {
      console.log(`正在补齐商品详情 [${index + 1}/${Math.min(candidates.length, limit)}]：${candidate.title}`);

      if (index >= detailEnrichLimit) {
        console.log(`跳过详情页深抓，直接使用候选页信息入库：${candidate.title}`);
        detailSnapshots.push(candidate);
        continue;
      }

      try {
        const detailPromise = enrichProductFromDetail(context, storageStatePath, candidate, manualTimeoutMs);
        const detail = await Promise.race([
          detailPromise,
          new Promise<BrowserToyProductSnapshot>((_, reject) =>
            setTimeout(() => reject(new Error(`detail timeout after 45000ms: ${candidate.title}`)), 45000)
          )
        ]);
        detailSnapshots.push(detail);
        console.log(`商品详情补齐完成：${detail.title}`);
      } catch (error) {
        console.warn(`商品详情补齐失败，回退使用候选页信息：${candidate.title} | ${error instanceof Error ? error.message : String(error)}`);
        detailSnapshots.push(candidate);
      }
    }

    if (detailSnapshots.length === 0) {
      throw new Error("未能成功补齐任何商品详情，无法入库");
    }

    const products = detailSnapshots.map((snapshot) =>
      mapBrowserSnapshotToToyProduct(snapshot, {
        batchId,
        capturedAt,
        category: input?.category ?? "toys"
      })
    );

    console.log(`准备入库商品 ${products.length} 个。`);
    const saveResult = saveToyProducts(server, {
      sourcePlatform: "jd",
      category: input?.category ?? "toys",
      products
    });

    await persistStorageState(context, storageStatePath);

    return {
      ...saveResult,
      requestedCount: limit,
      collectedCount: products.length,
      productIds: products.map((product) => product.productId),
      chromePath,
      storageStatePath,
      manualTimeoutMinutes: Math.ceil(manualTimeoutMs / 60000)
    };
  } finally {
    await browser.close().catch(() => undefined);
  }
}

const isMain = isMainModule(import.meta.url);
if (isMain) {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.help === "true") {
    console.log(
      "Usage: npm run crawl:jd --workspace @ai-share/mcp-server -- --db-path <sqlite> --limit 5 --chrome-path <chrome.exe> --storage-state-path <state.json> --manual-timeout-minutes 10 [--headless true|false] [--slow-mo-ms 150]"
    );
    process.exit(0);
  }

  const dbPath = path.resolve(args["db-path"] ?? DEFAULT_DB_PATH);
  const server: McpServerContext = {
    dbPath,
    db: ensureDatabase(dbPath)
  };

  const result = await crawlJdToyProductsWithBrowser(server, {
    category: args.category ?? "toys",
    chromePath: args["chrome-path"],
    storageStatePath: args["storage-state-path"],
    limit: Number(args.limit ?? DEFAULT_LIMIT),
    manualTimeoutMs: parseManualTimeoutMs(args["manual-timeout-minutes"]),
    headless: parseBooleanFlag(args["headless"], false),
    slowMoMs: parseOptionalNumber(args["slow-mo-ms"], 150)
  });

  console.log(JSON.stringify(result, null, 2));
}















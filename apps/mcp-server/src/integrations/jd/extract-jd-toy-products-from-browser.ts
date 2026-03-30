import type { ToyProduct } from "../../../../packages/shared/src/index.ts";

export type BrowserToyProductSnapshot = {
  title: string;
  productUrl: string;
  imageUrl?: string | null;
  priceText?: string | null;
  shopName?: string | null;
  popularityLabel?: string | null;
  commentCountText?: string | null;
  commentSummaryText?: string | null;
};

const PLACEHOLDER_TITLE_PATTERNS = [
  /^(?:在线客服|联系客服|咨询客服)$/i,
  /^(?:京东客服|客服中心)$/i
];

const INVALID_POPULARITY_LABEL_PATTERN = /^[?？\uFFFD]+$/;

function normalizeWhitespace(value: string | null | undefined) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

export function normalizePopularityLabel(raw: string | null | undefined, fallback = "热销候选") {
  const normalized = normalizeWhitespace(raw);
  if (!normalized) {
    return fallback;
  }

  const compact = normalized.replace(/\s+/g, "");
  if (INVALID_POPULARITY_LABEL_PATTERN.test(compact)) {
    return fallback;
  }

  return normalized;
}

function safeDecodeURIComponent(value: string | null | undefined) {
  const normalized = normalizeWhitespace(value);
  if (!normalized) {
    return "";
  }

  try {
    return decodeURIComponent(normalized);
  } catch {
    return normalized;
  }
}

function extractSearchParam(url: string, key: string) {
  const normalizedUrl = normalizeWhitespace(url);
  if (!normalizedUrl) {
    return "";
  }

  try {
    return normalizeWhitespace(new URL(normalizedUrl).searchParams.get(key));
  } catch {
    return "";
  }
}

function decodeWanNumber(raw: string) {
  const normalized = raw.replace(/[,，]/g, "").trim();
  const wanMatch = normalized.match(/(\d+(?:\.\d+)?)\s*万/);
  if (wanMatch) {
    return Math.round(Number(wanMatch[1]) * 10000);
  }

  const numericMatch = normalized.match(/(\d+(?:\.\d+)?)/);
  return numericMatch ? Math.round(Number(numericMatch[1])) : null;
}

function isPlaceholderTitle(value: string | null | undefined) {
  const normalized = normalizeWhitespace(value);
  if (!normalized) {
    return true;
  }

  return PLACEHOLDER_TITLE_PATTERNS.some((pattern) => pattern.test(normalized));
}

function deriveTitleFromUrl(url: string) {
  const rawWname = extractSearchParam(url, "wname");
  const decodedWname = safeDecodeURIComponent(rawWname);
  return normalizeWhitespace(decodedWname);
}

function deriveShopNameFromUrl(url: string) {
  const rawSeller = extractSearchParam(url, "seller");
  const decodedSeller = safeDecodeURIComponent(rawSeller);
  return normalizeWhitespace(decodedSeller);
}

function deriveImageUrlFromUrl(url: string) {
  const rawImage = safeDecodeURIComponent(extractSearchParam(url, "imgUrl"));
  if (!rawImage) {
    return null;
  }

  if (rawImage.startsWith("//")) {
    return `https:${rawImage}`;
  }

  if (/^https?:\/\//i.test(rawImage)) {
    return rawImage;
  }

  return `https://${rawImage.replace(/^\/+/, "")}`;
}

function deriveCommentCountTextFromUrl(url: string) {
  const rawCommentNum = safeDecodeURIComponent(extractSearchParam(url, "commentNum"));
  if (!rawCommentNum) {
    return null;
  }

  const normalized = normalizeWhitespace(rawCommentNum);
  if (/评论|好评/.test(normalized)) {
    return normalized;
  }

  return `${normalized}评论`;
}

export function buildCanonicalJdProductUrl(url: string) {
  const normalizedUrl = normalizeWhitespace(url);
  if (!normalizedUrl) {
    return "";
  }

  const productId = extractJdProductIdFromUrl(normalizedUrl);
  if (/^\d+$/.test(productId)) {
    return `https://item.jd.com/${productId}.html`;
  }

  return normalizedUrl;
}

export function extractJdProductIdFromUrl(url: string, fallbackText = "") {
  const normalizedUrl = normalizeWhitespace(url);
  const directMatch = normalizedUrl.match(/\/(\d+)\.html/i);
  if (directMatch) {
    return directMatch[1];
  }

  const looseMatch = normalizedUrl.match(/(\d{6,})/);
  if (looseMatch) {
    return looseMatch[1];
  }

  const seed = normalizeWhitespace(`${normalizedUrl}|${fallbackText}`) || "jd-toy";
  const slug = seed.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `jd-${slug.slice(0, 32) || "toy"}`;
}

export function parseCommentCountText(raw: string | null | undefined) {
  const normalized = normalizeWhitespace(raw);
  if (!normalized) {
    return null;
  }

  return decodeWanNumber(normalized);
}

export function parsePriceValue(raw: string | null | undefined) {
  const normalized = normalizeWhitespace(raw).replace(/^Â¥\s*/i, "").replace(/^¥\s*/i, "");
  if (!normalized) {
    return null;
  }

  const match = normalized.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

export function summarizeJdCommentText(raw: string | null | undefined) {
  const normalized = normalizeWhitespace(raw);
  if (!normalized) {
    return {
      commentSummary: null,
      positivePoints: [] as string[],
      negativePoints: [] as string[]
    };
  }

  const segments = normalized
    .split(/[。；;！!？?，,]/)
    .map((segment) => normalizeWhitespace(segment))
    .filter(Boolean);

  const negativeCuePattern = /差|不好|不足|问题|一般|偏贵|偏小|偏大|复杂|困难|瑕疵|失望|味道大|掉色|噪音|不过|但是|缺点/;
  const positivePoints: string[] = [];
  const negativePoints: string[] = [];

  for (const segment of segments) {
    if (negativeCuePattern.test(segment)) {
      if (!negativePoints.includes(segment)) {
        negativePoints.push(segment);
      }
      continue;
    }

    if (!positivePoints.includes(segment)) {
      positivePoints.push(segment);
    }
  }

  return {
    commentSummary: segments.slice(0, 3).join("，") || null,
    positivePoints: positivePoints.slice(0, 3),
    negativePoints: negativePoints.slice(0, 2)
  };
}

export function mapBrowserSnapshotToToyProduct(
  snapshot: BrowserToyProductSnapshot,
  options: { batchId: string; capturedAt: string; category?: string }
): ToyProduct {
  const canonicalProductUrl = buildCanonicalJdProductUrl(snapshot.productUrl);
  const fallbackTitleFromUrl = deriveTitleFromUrl(snapshot.productUrl);
  const title = isPlaceholderTitle(snapshot.title)
    ? fallbackTitleFromUrl || "京东玩具商品"
    : normalizeWhitespace(snapshot.title) || fallbackTitleFromUrl || "京东玩具商品";
  const imageUrl =
    normalizeWhitespace(snapshot.imageUrl ?? "") ||
    deriveImageUrlFromUrl(snapshot.productUrl) ||
    null;
  const priceText = normalizeWhitespace(snapshot.priceText ?? "") || null;
  const shopName = normalizeWhitespace(snapshot.shopName ?? "") || deriveShopNameFromUrl(snapshot.productUrl) || null;
  const popularityLabel = normalizePopularityLabel(snapshot.popularityLabel);
  const commentCountText = normalizeWhitespace(snapshot.commentCountText ?? "") || deriveCommentCountTextFromUrl(snapshot.productUrl) || null;
  const commentSummarySeed = normalizeWhitespace(snapshot.commentSummaryText ?? "") || null;
  const { commentSummary, positivePoints, negativePoints } = summarizeJdCommentText(commentSummarySeed);

  return {
    productId: extractJdProductIdFromUrl(canonicalProductUrl, title),
    sourcePlatform: "jd",
    category: options.category ?? "toys",
    title,
    productUrl: canonicalProductUrl,
    imageUrl,
    priceText,
    priceValue: parsePriceValue(priceText),
    shopName,
    popularityLabel,
    commentCount: parseCommentCountText(commentCountText),
    commentSummary,
    positivePoints,
    negativePoints,
    capturedAt: options.capturedAt,
    batchId: options.batchId
  } satisfies ToyProduct;
}

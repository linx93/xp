import assert from "node:assert/strict";
import { validateToyProduct, type ToyProduct } from "../src/index.ts";

function run(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
}

run("validateToyProduct accepts a complete product", () => {
  const product: ToyProduct = {
    productId: "jd-001",
    sourcePlatform: "jd",
    category: "toys",
    title: "Building Blocks Set",
    productUrl: "https://item.jd.com/1.html",
    imageUrl: "https://img.jd.com/1.jpg",
    priceText: "99.00",
    priceValue: 99,
    shopName: "JD Toys",
    popularityLabel: "最受欢迎",
    commentCount: 1234,
    commentSummary: "Users like the quality and giftability.",
    positivePoints: ["quality", "gift"],
    negativePoints: ["price"],
    capturedAt: "2026-03-29T22:00:00.000Z",
    batchId: "batch-001"
  };

  const result = validateToyProduct(product);

  assert.equal(result.ok, true);
});

run("validateToyProduct rejects a product without title", () => {
  const result = validateToyProduct({
    productId: "jd-002",
    sourcePlatform: "jd",
    category: "toys",
    title: "",
    productUrl: "https://item.jd.com/2.html",
    imageUrl: null,
    priceText: null,
    priceValue: null,
    shopName: null,
    popularityLabel: null,
    commentCount: null,
    commentSummary: null,
    positivePoints: [],
    negativePoints: [],
    capturedAt: "2026-03-29T22:00:00.000Z",
    batchId: "batch-001"
  });

  assert.equal(result.ok, false);
  assert.match(result.errors.join(" "), /title/i);
});

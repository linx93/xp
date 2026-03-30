import type { ToyProduct, ValidationResult } from "../types/toy-product.ts";

export function validateToyProduct(input: ToyProduct): ValidationResult {
  const errors: string[] = [];

  if (!input.productId?.trim()) errors.push("productId is required");
  if (!input.category?.trim()) errors.push("category is required");
  if (!input.title?.trim()) errors.push("title is required");
  if (!input.productUrl?.trim()) errors.push("productUrl is required");
  if (!input.capturedAt?.trim()) errors.push("capturedAt is required");
  if (!input.batchId?.trim()) errors.push("batchId is required");
  if (!Array.isArray(input.positivePoints)) errors.push("positivePoints must be an array");
  if (!Array.isArray(input.negativePoints)) errors.push("negativePoints must be an array");

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, value: input };
}

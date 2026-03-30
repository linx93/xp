<template>
  <article class="product-card">
    <div class="product-header">
      <h3>{{ product.title }}</h3>
      <el-tag size="small" effect="light">{{ product.popularityLabel ?? "跟踪中" }}</el-tag>
    </div>
    <p class="product-meta">
      <span>{{ product.shopName ?? "未知店铺" }}</span>
      <span>{{ product.commentCount ?? 0 }} 条评论</span>
    </p>
    <p class="product-price">{{ priceText }}</p>
    <a class="product-link" :href="product.productUrl" target="_blank" rel="noreferrer">查看商品</a>
  </article>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { ToyProductSummary } from "../services/types";

const props = defineProps<{
  product: ToyProductSummary;
}>();

const priceText = computed(() =>
  props.product.priceValue == null ? "价格待补充" : `￥${props.product.priceValue.toFixed(2)}`
);
</script>

<style scoped>
.product-card {
  padding: 20px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(92, 74, 58, 0.08);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.product-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.product-header h3 {
  margin: 0;
  font-size: 18px;
  line-height: 1.5;
  color: #2f241d;
}

.product-meta {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  color: #7b6555;
  font-size: 13px;
}

.product-price {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: #b6542b;
}

.product-link {
  color: #9e431b;
  text-decoration: none;
  font-weight: 600;
}
</style>

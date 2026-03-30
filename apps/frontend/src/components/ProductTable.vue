<template>
  <el-table
    :data="products"
    row-key="productId"
    class="product-table"
    @row-click="handleRowClick"
  >
    <el-table-column prop="title" label="商品标题" min-width="260" show-overflow-tooltip />
    <el-table-column prop="shopName" label="店铺" min-width="180">
      <template #default="{ row }">
        {{ row.shopName || "未知店铺" }}
      </template>
    </el-table-column>
    <el-table-column prop="commentCount" label="评论数" width="120" align="center">
      <template #default="{ row }">
        {{ row.commentCount ?? 0 }}
      </template>
    </el-table-column>
    <el-table-column prop="priceValue" label="价格" width="120" align="center">
      <template #default="{ row }">
        {{ formatCurrency(row.priceValue) }}
      </template>
    </el-table-column>
    <el-table-column prop="popularityLabel" label="热度标签" min-width="140" align="center">
      <template #default="{ row }">
        <el-tag v-if="row.popularityLabel" type="warning" effect="light">
          {{ row.popularityLabel }}
        </el-tag>
        <span v-else class="fallback-text">暂无标签</span>
      </template>
    </el-table-column>
    <el-table-column prop="capturedAt" label="抓取时间" min-width="180">
      <template #default="{ row }">
        {{ formatCapturedAt(row.capturedAt) }}
      </template>
    </el-table-column>
  </el-table>
</template>

<script setup lang="ts">
import type { ToyProductSummary } from "../services/types";

defineProps<{
  products: ToyProductSummary[];
}>();

const emit = defineEmits<{
  (event: "row-click", productId: string): void;
}>();

function formatCurrency(value: number | null) {
  return value == null ? "-" : `￥${value.toFixed(2)}`;
}

function formatCapturedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("zh-CN", {
    hour12: false
  });
}

function handleRowClick(row: ToyProductSummary) {
  emit("row-click", row.productId);
}
</script>

<style scoped>
.product-table {
  width: 100%;
}

.fallback-text {
  color: #8c7965;
}
</style>

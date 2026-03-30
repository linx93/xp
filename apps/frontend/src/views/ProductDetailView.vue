<template>
  <section class="product-detail-view">
    <PageSection
      title="商品详情"
      description="查看商品档案、评论摘要、观点分析以及商品跳转链接。"
    >
      <div class="page-actions">
        <el-button plain @click="goBackToList">返回列表</el-button>
        <el-button
          v-if="visibleDetail?.product.productUrl"
          type="primary"
          tag="a"
          :href="visibleDetail.product.productUrl"
          target="_blank"
          rel="noreferrer"
        >
          打开商品链接
        </el-button>
      </div>

      <el-alert
        v-if="detailError"
        class="section-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="detailError"
      />

      <el-skeleton v-if="showSkeleton" :rows="8" animated />

      <div v-else-if="visibleDetail" class="detail-layout">
        <el-card shadow="never" class="detail-card detail-hero">
          <template #header>
            <div class="card-header">
              <div>
                <p class="card-eyebrow">{{ visibleDetail.product.category }}</p>
                <h2>{{ visibleDetail.product.title }}</h2>
              </div>
              <el-tag v-if="visibleDetail.product.popularityLabel" type="warning" effect="light">
                {{ visibleDetail.product.popularityLabel }}
              </el-tag>
            </div>
          </template>

          <div class="meta-grid">
            <div class="meta-item">
              <span class="meta-label">平台</span>
              <strong>{{ formatPlatform(visibleDetail.product.sourcePlatform) }}</strong>
            </div>
            <div class="meta-item">
              <span class="meta-label">店铺</span>
              <strong>{{ visibleDetail.product.shopName || "未知店铺" }}</strong>
            </div>
            <div class="meta-item">
              <span class="meta-label">价格</span>
              <strong>{{ formatCurrency(visibleDetail.product.priceValue, visibleDetail.product.priceText) }}</strong>
            </div>
            <div class="meta-item">
              <span class="meta-label">评论数</span>
              <strong>{{ visibleDetail.product.commentCount ?? 0 }}</strong>
            </div>
            <div class="meta-item">
              <span class="meta-label">抓取时间</span>
              <strong>{{ formatDate(visibleDetail.product.capturedAt) }}</strong>
            </div>
            <div class="meta-item">
              <span class="meta-label">批次编号</span>
              <strong class="batch-id">{{ visibleDetail.product.batchId }}</strong>
            </div>
          </div>
        </el-card>

        <el-card shadow="never" class="detail-card summary-card">
          <template #header>
            <span class="section-heading">评论摘要</span>
          </template>
          <p class="summary-copy">
            {{ visibleDetail.analysis.commentSummary || "当前商品暂未生成评论摘要。" }}
          </p>
        </el-card>

        <div class="opinion-grid">
          <el-card shadow="never" class="detail-card">
            <OpinionTags
              title="正向信号"
              description="这些标签来自当前商品分析中的正向观点。"
              :tags="visibleDetail.analysis.positivePoints"
              tone="positive"
              empty-text="暂未提取到正向观点。"
            />
          </el-card>

          <el-card shadow="never" class="detail-card">
            <OpinionTags
              title="风险信号"
              description="这些标签表示当前商品分析中的风险点或改进点。"
              :tags="visibleDetail.analysis.negativePoints"
              tone="negative"
              empty-text="暂未提取到明显的风险观点。"
            />
          </el-card>
        </div>
      </div>

      <EmptyState
        v-else
        description="没有找到对应的商品详情，请返回列表重新选择商品。"
      >
        <el-button type="primary" @click="goBackToList">返回商品列表</el-button>
      </EmptyState>
    </PageSection>
  </section>
</template>

<script setup lang="ts">
import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import EmptyState from "../components/EmptyState.vue";
import OpinionTags from "../components/OpinionTags.vue";
import PageSection from "../components/PageSection.vue";
import { useToyDataStore } from "../stores/toy-data";

const route = useRoute();
const router = useRouter();
const store = useToyDataStore();
const { selectedProduct } = storeToRefs(store);

const requestedProductId = computed(() => {
  const value = route.params.productId;
  return typeof value === "string" ? value : "";
});

const visibleDetail = computed(() => {
  const detail = selectedProduct.value;
  if (!detail) {
    return null;
  }

  return detail.product.productId === requestedProductId.value ? detail : null;
});

const detailError = computed(() =>
  store.lastErrorSource === "detail" ? store.errorMessage : null
);

const showSkeleton = computed(
  () => store.isLoadingDetail && !visibleDetail.value && !!requestedProductId.value
);

watch(
  requestedProductId,
  (productId) => {
    store.selectedProduct = null;

    if (productId) {
      void store.fetchProductDetail(productId);
    }
  },
  { immediate: true }
);

function goBackToList() {
  void router.push("/products");
}

function formatPlatform(value: string) {
  return value === "jd" ? "京东" : value;
}

function formatCurrency(value: number | null, text?: string | null) {
  if (value != null) {
    return `￥${value.toFixed(2)}`;
  }

  return text || "-";
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("zh-CN", { hour12: false });
}
</script>

<style scoped>
.product-detail-view {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.page-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.section-alert {
  margin-bottom: 4px;
}

.detail-layout {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.detail-card {
  border-radius: var(--app-radius-lg);
}

.detail-hero {
  background: linear-gradient(180deg, rgba(255, 250, 243, 0.96), rgba(247, 239, 229, 0.82));
}

.summary-card {
  background: rgba(255, 252, 246, 0.9);
}

.card-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
}

.card-eyebrow {
  margin: 0 0 6px;
  color: var(--app-primary);
  font-size: 12px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.card-header h2 {
  margin: 0;
  font-size: 28px;
  color: var(--app-text);
}

.section-heading {
  font-size: 18px;
  font-weight: 700;
  color: var(--app-text);
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px;
  border-radius: 18px;
  background: var(--app-surface-muted);
  border: 1px solid rgba(103, 74, 52, 0.08);
}

.meta-label {
  color: var(--app-text-soft);
  font-size: 13px;
}

.meta-item strong {
  color: var(--app-text);
  font-size: 15px;
}

.batch-id {
  word-break: break-all;
}

.summary-copy {
  margin: 0;
  color: var(--app-text-muted);
  line-height: 1.85;
}

.opinion-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

@media (max-width: 980px) {
  .meta-grid,
  .opinion-grid {
    grid-template-columns: 1fr;
  }

  .card-header {
    flex-direction: column;
  }
}
</style>

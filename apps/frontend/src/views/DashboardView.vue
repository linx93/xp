<template>
  <section class="dashboard-view">
    <PageSection
      title="总览"
      description="展示玩具商品的实时统计数据和关键洞察，方便演示时快速讲解。"
    >
      <div class="stat-grid">
        <StatCard
          v-for="card in statCards"
          :key="card.label"
          :label="card.label"
          :value="card.value"
          :sub-label="card.subLabel"
        />
      </div>
    </PageSection>

    <PageSection
      title="最新商品"
      description="优先展示最近抓取到的玩具商品，便于现场演示说明。"
    >
      <div v-if="store.isLoadingProducts && !featuredProducts.length" class="empty-state">
        正在加载商品卡片...
      </div>
      <div v-else-if="featuredProducts.length" class="product-grid">
        <ProductSummaryCard
          v-for="product in featuredProducts"
          :key="product.productId"
          :product="product"
        />
      </div>
      <div v-else class="empty-state">
        暂无商品数据，请先执行抓取或导入样例数据。
      </div>
    </PageSection>

    <PageSection
      title="评论洞察"
      description="汇总商品详情中的正向与风险观点，方便快速解读。"
    >
      <el-alert
        v-if="store.errorMessage"
        class="section-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="store.errorMessage"
      />
      <InsightPanel :items="insightItems" />
    </PageSection>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import PageSection from "../components/PageSection.vue";
import ProductSummaryCard from "../components/ProductSummaryCard.vue";
import InsightPanel from "../components/InsightPanel.vue";
import StatCard from "../components/StatCard.vue";
import { useToyDataStore } from "../stores/toy-data";
import { getProductDetail } from "../services/api";
import type { ToyProductDetailResponse } from "../services/types";

const store = useToyDataStore();
const { products, stats } = storeToRefs(store);
const detailSamples = ref<ToyProductDetailResponse[]>([]);

onMounted(() => {
  void store.refreshAll();
});

const featuredProducts = computed(() => products.value.slice(0, 3));

watch(
  () => featuredProducts.value.map((product) => product.productId),
  async (productIds) => {
    if (!productIds.length) {
      detailSamples.value = [];
      return;
    }

    const results = await Promise.all(
      productIds.map(async (productId) => {
        try {
          return await getProductDetail(productId);
        } catch {
          return null;
        }
      })
    );

    detailSamples.value = results.filter((item): item is ToyProductDetailResponse => item !== null);
  },
  { immediate: true }
);

const statCards = computed(() => [
  {
    label: "商品总数",
    value: stats.value?.totalProducts ?? "--",
    subLabel: "已通过 MCP 持久化入库"
  },
  {
    label: "抓取批次",
    value: stats.value?.totalBatches ?? "--",
    subLabel: "累计完成的抓取轮次"
  },
  {
    label: "平均价格",
    value: stats.value ? `￥${stats.value.averagePrice.toFixed(2)}` : "--",
    subLabel: "基于已存储价格自动计算"
  },
  {
    label: "数据来源",
    value: "京东玩具",
    subLabel: "当前演示使用的数据源"
  }
]);

const insightItems = computed(() => {
  const aggregatePoints = (points: string[]) => {
    const counter = new Map<string, number>();

    for (const point of points) {
      const normalized = point.trim();
      if (!normalized) continue;
      counter.set(normalized, (counter.get(normalized) ?? 0) + 1);
    }

    return [...counter.entries()]
      .sort((left, right) => right[1] - left[1])
      .slice(0, 3)
      .map(([label, count]) => (count > 1 ? `${label} (${count})` : label));
  };

  const positiveHighlights = aggregatePoints(
    detailSamples.value.flatMap((detail) => detail.analysis.positivePoints)
  );
  const negativeHighlights = aggregatePoints(
    detailSamples.value.flatMap((detail) => detail.analysis.negativePoints)
  );
  const summaries = detailSamples.value
    .map((detail) => detail.analysis.commentSummary)
    .filter((summary): summary is string => Boolean(summary))
    .slice(0, 2);

  return [
    {
      title: "正向信号",
      detail: positiveHighlights.length
        ? positiveHighlights.join(" / ")
        : "商品详情加载完成后，这里会展示正向评价观点。",
      tone: positiveHighlights.length ? "positive" : "neutral"
    },
    {
      title: "风险信号",
      detail: negativeHighlights.length
        ? negativeHighlights.join(" / ")
        : "当前样本中暂未发现明显的负向观点。",
      tone: negativeHighlights.length ? "negative" : "neutral"
    },
    {
      title: "评论样本",
      detail: summaries.length
        ? summaries.join(" | ")
        : "商品详情补齐后，这里会展示评论摘要样本。",
      tone: "neutral"
    }
  ];
});
</script>

<style scoped>
.dashboard-view {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.empty-state {
  padding: 28px;
  border-radius: var(--app-radius-lg);
  border: 1px dashed var(--app-border-strong);
  background: linear-gradient(180deg, rgba(188, 100, 56, 0.08), rgba(255, 251, 245, 0.75));
  color: var(--app-primary-strong);
  text-align: center;
  font-weight: 600;
}

.section-alert {
  margin-bottom: 4px;
}

@media (max-width: 1180px) {
  .stat-grid,
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 760px) {
  .stat-grid,
  .product-grid {
    grid-template-columns: 1fr;
  }
}
</style>

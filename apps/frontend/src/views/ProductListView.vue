<template>
  <section class="product-list-view">
    <PageSection
      title="商品列表"
      description="按关键词和热度标签查看当前已入库的京东玩具商品。"
    >
      <div class="toolbar-card">
        <div class="toolbar">
          <el-input
            v-model="keyword"
            clearable
            placeholder="搜索商品标题、店铺或标签"
            class="toolbar-control"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>

          <el-select
            v-model="selectedLabel"
            clearable
            placeholder="筛选热度标签"
            class="toolbar-control"
          >
            <el-option
              v-for="label in popularityOptions"
              :key="label"
              :label="label"
              :value="label"
            />
          </el-select>

          <el-button type="primary" :loading="store.isLoadingProducts" @click="refreshProducts">
            刷新列表
          </el-button>
        </div>

        <div class="summary-row">
          <span>当前展示 {{ filteredProducts.length }} / {{ store.products.length }} 个商品</span>
          <span v-if="keyword || selectedLabel">已应用筛选</span>
        </div>
      </div>

      <el-alert
        v-if="productListError"
        class="section-alert"
        type="warning"
        :closable="false"
        show-icon
        :title="productListError"
      />

      <EmptyState
        v-if="!store.isLoadingProducts && !filteredProducts.length"
        description="当前没有符合条件的商品，请调整筛选条件或先导入数据。"
      >
        <el-button type="primary" @click="refreshProducts">重新加载</el-button>
      </EmptyState>

      <div v-else>
        <el-skeleton v-if="store.isLoadingProducts && !store.products.length" :rows="6" animated />
        <ProductTable
          v-else
          :products="filteredProducts"
          @row-click="goToDetail"
        />
      </div>
    </PageSection>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { Search } from "@element-plus/icons-vue";
import PageSection from "../components/PageSection.vue";
import ProductTable from "../components/ProductTable.vue";
import EmptyState from "../components/EmptyState.vue";
import { useToyDataStore } from "../stores/toy-data";

const router = useRouter();
const store = useToyDataStore();

const keyword = ref("");
const selectedLabel = ref<string | undefined>();

onMounted(() => {
  if (!store.products.length) {
    void store.fetchProducts();
  }
});

const popularityOptions = computed(() =>
  [...new Set(store.products.map((product) => product.popularityLabel).filter(Boolean))]
);

const productListError = computed(() =>
  store.lastErrorSource === "products" ? store.errorMessage : null
);

const filteredProducts = computed(() => {
  const normalizedKeyword = keyword.value.trim().toLowerCase();

  return store.products.filter((product) => {
    const matchesKeyword =
      !normalizedKeyword ||
      product.title.toLowerCase().includes(normalizedKeyword) ||
      (product.shopName ?? "").toLowerCase().includes(normalizedKeyword) ||
      (product.popularityLabel ?? "").toLowerCase().includes(normalizedKeyword);

    const matchesLabel = !selectedLabel.value || product.popularityLabel === selectedLabel.value;

    return matchesKeyword && matchesLabel;
  });
});

function refreshProducts() {
  void store.fetchProducts();
}

function goToDetail(productId: string) {
  void router.push(`/products/${productId}`);
}
</script>

<style scoped>
.product-list-view {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.toolbar-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  border-radius: var(--app-radius-lg);
  background: linear-gradient(180deg, rgba(247, 239, 229, 0.88), rgba(255, 251, 245, 0.82));
  border: 1px solid var(--app-border);
}

.toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(220px, 0.7fr) auto;
  gap: 16px;
  align-items: center;
}

.toolbar-control {
  width: 100%;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  color: var(--app-text-muted);
  font-size: 14px;
}

.section-alert {
  margin-bottom: 4px;
}

@media (max-width: 960px) {
  .toolbar {
    grid-template-columns: 1fr;
  }

  .summary-row {
    flex-direction: column;
  }
}
</style>

import { defineStore } from "pinia";
import type { ToyDashboardStats, ToyProductDetailResponse, ToyProductSummary } from "../services/types";
import { getDashboardStats, getProductDetail, getProducts } from "../services/api";

type ToyDataState = {
  stats: ToyDashboardStats | null;
  products: ToyProductSummary[];
  selectedProduct: ToyProductDetailResponse | null;
  isLoadingStats: boolean;
  isLoadingProducts: boolean;
  isLoadingDetail: boolean;
  errorMessage: string | null;
  lastErrorSource: "stats" | "products" | "detail" | null;
};

export const useToyDataStore = defineStore("toy-data", {
  state: (): ToyDataState => ({
    stats: null,
    products: [],
    selectedProduct: null,
    isLoadingStats: false,
    isLoadingProducts: false,
    isLoadingDetail: false,
    errorMessage: null,
    lastErrorSource: null
  }),

  actions: {
    async fetchStats() {
      this.isLoadingStats = true;
      try {
        this.stats = await getDashboardStats();
        if (this.lastErrorSource === "stats") {
          this.errorMessage = null;
          this.lastErrorSource = null;
        }
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : String(error);
        this.lastErrorSource = "stats";
      } finally {
        this.isLoadingStats = false;
      }
    },

    async fetchProducts(limit?: number) {
      this.isLoadingProducts = true;
      try {
        const response = await getProducts(limit);
        this.products = response.items;
        if (this.lastErrorSource === "products") {
          this.errorMessage = null;
          this.lastErrorSource = null;
        }
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : String(error);
        this.lastErrorSource = "products";
      } finally {
        this.isLoadingProducts = false;
      }
    },

    async fetchProductDetail(productId: string) {
      this.isLoadingDetail = true;
      try {
        this.selectedProduct = await getProductDetail(productId);
        if (this.lastErrorSource === "detail") {
          this.errorMessage = null;
          this.lastErrorSource = null;
        }
      } catch (error) {
        this.errorMessage = error instanceof Error ? error.message : String(error);
        this.lastErrorSource = "detail";
        this.selectedProduct = null;
      } finally {
        this.isLoadingDetail = false;
      }
    },

    async refreshAll() {
      await Promise.all([this.fetchStats(), this.fetchProducts()]);
    }
  }
});

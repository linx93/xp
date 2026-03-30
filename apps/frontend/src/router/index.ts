import { createRouter, createWebHistory } from "vue-router";
import AdminLayout from "../layouts/AdminLayout.vue";
import DashboardView from "../views/DashboardView.vue";
import ProductDetailView from "../views/ProductDetailView.vue";
import ProductListView from "../views/ProductListView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      component: AdminLayout,
      children: [
        { path: "", redirect: "/dashboard" },
        { path: "dashboard", component: DashboardView },
        { path: "products", component: ProductListView },
        { path: "products/:productId", component: ProductDetailView }
      ]
    }
  ]
});
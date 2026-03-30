<template>
  <el-menu :default-active="active" class="menu" router>
    <el-menu-item index="/dashboard">总览</el-menu-item>
    <el-menu-item index="/products">商品列表</el-menu-item>
  </el-menu>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useRoute } from "vue-router";

export default defineComponent({
  name: "AppSidebar",
  setup() {
    const route = useRoute();
    const active = computed(() => (route.path.startsWith("/products") ? "/products" : "/dashboard"));
    return { active };
  }
});
</script>

<style scoped>
.menu {
  border: none;
  background: transparent;
}
</style>

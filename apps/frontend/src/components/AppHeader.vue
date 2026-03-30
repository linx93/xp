<template>
  <header class="app-header">
    <div>
      <p class="eyebrow">分享演示</p>
      <h1>玩具之家</h1>
      <p class="subtitle">MCP 与技能全链路演示</p>
    </div>
    <el-button type="primary" size="small">刷新</el-button>
  </header>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "AppHeader"
});
</script>

<style scoped>
.app-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
}
.eyebrow {
  letter-spacing: 0.4em;
  font-size: 0.75rem;
  text-transform: uppercase;
  color: #c65d2e;
  margin: 0;
}
h1 {
  margin: 0;
  font-size: 1.9rem;
}
.subtitle {
  margin: 0;
  color: #5c4a3a;
}
</style>

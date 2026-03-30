<template>
  <div class="empty-state">
    <el-empty :description="description">
      <slot />
    </el-empty>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  description: string;
}>();
</script>

<style scoped>
.empty-state {
  padding: 12px 0;
  border-radius: 20px;
  background: rgba(255, 252, 246, 0.88);
  border: 1px dashed rgba(102, 73, 50, 0.2);
}
</style>

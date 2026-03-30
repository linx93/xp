<template>
  <article class="stat-card">
    <p class="stat-label">{{ label }}</p>
    <div class="stat-value">{{ value }}</div>
    <p v-if="subLabel" class="stat-sub-label">{{ subLabel }}</p>
  </article>
</template>

<script setup lang="ts">
defineProps<{
  label: string;
  value: string | number;
  subLabel?: string;
}>();
</script>

<style scoped>
.stat-card {
  padding: 20px;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98) 0%, rgba(248, 240, 229, 0.96) 100%);
  border: 1px solid rgba(92, 74, 58, 0.08);
  box-shadow: 0 18px 40px rgba(74, 49, 31, 0.08);
}

.stat-label {
  margin: 0;
  font-size: 13px;
  color: #7b6555;
  letter-spacing: 0.08em;
}

.stat-value {
  margin-top: 10px;
  font-size: 32px;
  font-weight: 700;
  color: #2f241d;
}

.stat-sub-label {
  margin: 10px 0 0;
  font-size: 13px;
  color: #9a7f6a;
}
</style>
<template>
  <div class="insight-grid">
    <article v-for="item in items" :key="item.title" class="insight-card" :data-tone="item.tone ?? 'neutral'">
      <p class="insight-title">{{ item.title }}</p>
      <p class="insight-detail">{{ item.detail }}</p>
    </article>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  items: Array<{
    title: string;
    detail: string;
    tone?: "positive" | "neutral" | "negative";
  }>;
}>();
</script>

<style scoped>
.insight-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.insight-card {
  padding: 18px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(92, 74, 58, 0.08);
}

.insight-card[data-tone="positive"] {
  box-shadow: inset 0 0 0 1px rgba(66, 151, 103, 0.18);
}

.insight-card[data-tone="negative"] {
  box-shadow: inset 0 0 0 1px rgba(198, 93, 46, 0.18);
}

.insight-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #3a2d24;
}

.insight-detail {
  margin: 10px 0 0;
  color: #6f5a4a;
  line-height: 1.6;
}

@media (max-width: 900px) {
  .insight-grid {
    grid-template-columns: 1fr;
  }
}
</style>
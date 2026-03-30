<template>
  <section class="page-section">
    <header class="section-header">
      <div>
        <p class="section-eyebrow">玩具之家</p>
        <h2>{{ title }}</h2>
      </div>
      <p v-if="description" class="section-description">{{ description }}</p>
    </header>
    <div class="section-body">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
}>();
</script>

<style scoped>
.page-section {
  padding: 24px;
  border-radius: 24px;
  background: rgba(255, 252, 246, 0.86);
  border: 1px solid rgba(102, 73, 50, 0.1);
  box-shadow: 0 22px 60px rgba(74, 49, 31, 0.06);
}

.section-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 18px;
}

.section-eyebrow {
  margin: 0 0 8px;
  font-size: 12px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #b35a2e;
}

.section-header h2 {
  margin: 0;
  font-size: 28px;
  color: #2f241d;
}

.section-description {
  margin: 0;
  max-width: 360px;
  color: #6f5a4a;
  line-height: 1.6;
}

.section-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

@media (max-width: 900px) {
  .section-header {
    flex-direction: column;
  }

  .section-description {
    max-width: none;
  }
}
</style>

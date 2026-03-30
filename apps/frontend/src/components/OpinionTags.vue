<template>
  <section class="opinion-tags">
    <div class="section-head">
      <p class="section-title">{{ title }}</p>
      <p v-if="description" class="section-description">{{ description }}</p>
    </div>

    <div v-if="tags.length" class="tag-list">
      <el-tag
        v-for="tag in tags"
        :key="tag"
        :type="tagType"
        :effect="tagEffect"
        round
      >
        {{ tag }}
      </el-tag>
    </div>

    <div v-else class="empty-copy">
      {{ emptyText }}
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    title: string;
    tags: string[];
    tone?: "positive" | "negative";
    description?: string;
    emptyText?: string;
  }>(),
  {
    tone: "positive",
    description: "",
    emptyText: "暂无观点"
  }
);

const tagType = computed(() => (props.tone === "negative" ? "danger" : "success"));
const tagEffect = computed(() => (props.tone === "negative" ? "light" : "plain"));
</script>

<style scoped>
.opinion-tags {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #2f241d;
}

.section-description {
  margin: 0;
  color: #7b6552;
  font-size: 14px;
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.empty-copy {
  color: #8c7965;
  font-size: 14px;
}
</style>

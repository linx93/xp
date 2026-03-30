<template>
  <div class="admin-layout">
    <aside class="sidebar-shell">
      <div class="sidebar-panel">
        <AppSidebar />
      </div>
    </aside>
    <div class="main-shell">
      <AppHeader />
      <section class="content-shell">
        <router-view />
      </section>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import AppSidebar from "../components/AppSidebar.vue";
import AppHeader from "../components/AppHeader.vue";

export default defineComponent({
  name: "AdminLayout",
  components: { AppSidebar, AppHeader }
});
</script>

<style scoped>
.admin-layout {
  max-width: var(--app-max-width);
  margin: 0 auto;
  min-height: 100vh;
  display: grid;
  grid-template-columns: 260px 1fr;
  gap: 24px;
  padding: 24px;
}

.sidebar-shell {
  position: sticky;
  top: 0;
  align-self: start;
  min-height: calc(100vh - 48px);
}

.sidebar-panel {
  height: 100%;
  padding: 24px 18px;
  border-radius: var(--app-radius-xl);
  background:
    linear-gradient(180deg, rgba(255, 248, 239, 0.92) 0%, rgba(243, 231, 216, 0.94) 100%);
  border: 1px solid var(--app-border);
  box-shadow: var(--app-shadow);
  backdrop-filter: blur(14px);
}

.main-shell {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 8px 0 24px;
}

.content-shell {
  min-height: calc(100vh - 160px);
  padding: 8px 0 0;
}

@media (max-width: 1100px) {
  .admin-layout {
    grid-template-columns: 1fr;
  }

  .sidebar-shell {
    position: static;
    min-height: auto;
  }
}

@media (max-width: 720px) {
  .admin-layout {
    padding: 16px;
    gap: 16px;
  }

  .sidebar-panel {
    padding: 16px 12px;
  }
}
</style>

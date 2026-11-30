<template>
  <div v-if="isAuthenticated" class="app-shell">
    <aside class="app-sidebar" aria-label="Navegación principal">
      <button
        class="sidebar-brand"
        type="button"
        @click="router.push('/collection')"
        ><span class="brand-mark" aria-hidden="true"></span
        ><span
          ><strong>DISCORA</strong><small>AUDIOPHILE VAULT</small></span
        ></button
      >
      <div class="sidebar-section">BIBLIOTECA</div>
      <nav class="sidebar-primary"
        ><button
          type="button"
          :class="{ active: isCollection, contextual: isArtistPage }"
          :aria-current="isCollection ? 'page' : undefined"
          @click="selectAllCollection"
          ><span class="sidebar-icon"><q-icon name="album" size="19px" /></span
          >Mi colección</button
        ><button
          type="button"
          :class="{ active: isStatistics }"
          :aria-current="isStatistics ? 'page' : undefined"
          @click="
            router.push({ path: '/collection', query: { panel: 'statistics' } })
          "
          ><span class="sidebar-icon"
            ><q-icon name="query_stats" size="19px" /></span
          >Estadísticas</button
        ></nav
      >
      <div class="sidebar-footer"
        ><span class="profile-avatar">JR</span
        ><span><strong>Mi cuenta</strong><small>Coleccionista</small></span
        ><button type="button" aria-label="Cerrar sesión" @click="logout"
          >↪</button
        ></div
      >
    </aside>
    <main class="app-content"
      ><router-view /><div
        v-if="isCollection"
        class="mobile-bottom-nav"
        aria-label="Navegación móvil"
        ><q-btn
          flat
          icon="album"
          label="Colección"
          @click="router.push('/collection')" /><q-btn
          flat
          :icon="isLight ? 'dark_mode' : 'light_mode'"
          :label="isLight ? 'Oscuro' : 'Claro'"
          @click="toggleTheme" /></div
    ></main>
  </div>
  <router-view v-else />
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Dark, Notify } from "quasar";
import { useAuthStore } from "./store/auth";
import { httpClient } from "./services/Api/HttpClient";
import { clearCollectionSelection } from "./modules/home/Collection/collectionNavigation";
import "./css/app/mobile-nav.scss";
const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const isAuthenticated = computed(() => Boolean(auth.userId));
const isCollection = computed(
  () => route.path === "/collection" && route.query.panel !== "statistics"
);
const isArtistPage = computed(() =>
  route.path.startsWith("/collection/artist/")
);
const isStatistics = computed(
  () => route.path === "/collection" && route.query.panel === "statistics"
);
const isLight = ref(localStorage.getItem("discora_theme") === "light");
Dark.set(!isLight.value);
const selectAllCollection = () => {
  clearCollectionSelection();
  void router.push("/collection");
};
const toggleTheme = () => {
  isLight.value = !isLight.value;
  Dark.set(!isLight.value);
  localStorage.setItem("discora_theme", isLight.value ? "light" : "dark");
};
const logout = async () => {
  try {
    await httpClient.post("/discogs/logout");
  } catch {
    Notify.create({
      type: "negative",
      message: "No se pudo cerrar la sesión. Inténtalo de nuevo."
    });
    return;
  }
  auth.clear();
  await router.replace("/login");
};
</script>

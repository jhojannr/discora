<template>
  <aside class="collection-summary-panel" aria-label="Resumen de colección">
    <section class="collection-summary-card">
      <h2><q-icon name="equalizer" /> Distribución de formatos</h2>
      <div
        v-if="formatDistribution.length"
        class="collection-format-bar"
        role="img"
        :aria-label="
          formatDistribution
            .map(format => `${format.count} ${format.name}`)
            .join(', ')
        "
      >
        <span
          v-for="format in formatDistribution"
          :key="format.name"
          :style="{ flexGrow: format.count }"
          :class="formatClass(format.name)"
        />
      </div>
      <div v-if="formatDistribution.length" class="collection-format-legend">
        <span v-for="format in formatDistribution" :key="format.name"
          ><i :class="formatClass(format.name)" />{{ format.count }}
          {{ format.name }}</span
        >
      </div>
      <p v-else class="collection-summary-empty"
        >Aún no hay formatos registrados.</p
      >
      <div class="collection-summary-divider" />
      <div v-if="recentAdditions.length" class="collection-summary-recent">
        <div class="collection-summary-section-title"
          ><span>Últimas incorporaciones</span
          ><small>{{ relativeDate(recentAdditions[0]?.createdAt) }}</small></div
        >
        <div
          v-for="item in recentAdditions"
          :key="item.id"
          class="collection-summary-recent-item"
        >
          <strong>{{ item.title }}</strong>
          <small
            >{{ item.format
            }}<template v-if="item.country"> · {{ item.country }}</template
            ><template v-if="item.year"> · {{ item.year }}</template></small
          >
          <small class="collection-summary-location">{{
            item.location || "Ubicación sin asignar"
          }}</small>
        </div>
      </div>
      <p v-else class="collection-summary-empty"
        >Tus incorporaciones aparecerán aquí.</p
      >
    </section>

    <section class="collection-summary-card">
      <h2><q-icon name="public" /> Distribución geográfica</h2>
      <p class="collection-summary-caption"
        >Países de edición en tu colección</p
      >
      <div
        v-if="countryDistribution.length"
        class="collection-summary-countries"
      >
        <div
          v-for="country in countryDistribution.slice(0, 6)"
          :key="country.name"
          ><span>{{ country.name }}</span
          ><strong
            >{{ country.count }}
            {{ country.count === 1 ? "copia" : "copias" }}</strong
          ></div
        >
      </div>
      <p v-else class="collection-summary-empty"
        >Discogs no ha informado el país de estas ediciones.</p
      >
    </section>
  </aside>
</template>

<script setup lang="ts">
defineProps<{
  formatDistribution: Array<{ name: string; count: number }>;
  countryDistribution: Array<{ name: string; count: number }>;
  recentAdditions: Array<{
    id: string;
    title: string;
    format: string;
    country: string | null;
    year: number | null;
    createdAt: string;
    location: string | null;
  }>;
}>();

const formatClass = (name: string) =>
  `format-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
const relativeDate = (value?: string) => {
  if (!value) return "Fecha no disponible";
  const days = Math.floor(
    (Date.now() - new Date(value).getTime()) / 86_400_000
  );
  if (!Number.isFinite(days)) return "Fecha no disponible";
  if (days <= 0) return "Hoy";
  if (days === 1) return "Hace 1 día";
  if (days < 30) return `Hace ${days} días`;
  const months = Math.floor(days / 30);
  if (months < 12) return `Hace ${months} ${months === 1 ? "mes" : "meses"}`;
  const years = Math.floor(months / 12);
  return `Hace ${years} ${years === 1 ? "año" : "años"}`;
};
</script>

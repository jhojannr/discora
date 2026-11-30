<template>
  <section class="collection-statistics" aria-labelledby="statistics-title">
    <header class="statistics-heading">
      <div>
        <span class="eyebrow">TU ARCHIVO MUSICAL</span>
        <h2 id="statistics-title">Valor de la colección</h2>
        <p
          >Una lectura clara de tu valoración Discogs y de lo que has
          invertido.</p
        >
      </div>
      <span
        class="statistics-source"
        :class="{ 'statistics-source--official': officialValuation }"
      >
        <i />{{
          officialValuation
            ? "Valoración oficial de Discogs"
            : "Estimación local disponible"
        }}
      </span>
    </header>

    <div class="statistics-counts" aria-label="Tamaño de la colección">
      <article
        ><span>Copias físicas</span
        ><strong>{{ totalCopies.toLocaleString("es-CO") }}</strong></article
      >
      <article
        ><span>Ediciones</span
        ><strong>{{ editionCount.toLocaleString("es-CO") }}</strong></article
      >
      <article
        ><span>Artistas</span
        ><strong>{{ artistCount.toLocaleString("es-CO") }}</strong></article
      >
      <article
        ><span>Formatos</span
        ><strong>{{ formatCount.toLocaleString("es-CO") }}</strong></article
      >
    </div>

    <section
      class="statistics-valuation"
      aria-label="Rango oficial de valoración"
    >
      <div class="statistics-section-heading">
        <div><q-icon name="query_stats" /><h3>Valoración de Discogs</h3></div>
        <small>{{
          officialValuation
            ? `Moneda de tu cuenta · ${currency}`
            : "Conecta Discogs para consultar el valor oficial"
        }}</small>
      </div>
      <div class="statistics-value-grid">
        <article
          ><span>Bajo</span><strong>{{ money(minimum) }}</strong></article
        >
        <article class="statistics-value-featured"
          ><span>Mediana</span><strong>{{ money(median) }}</strong
          ><small>Referencia central de Discogs</small></article
        >
        <article
          ><span>Alto</span><strong>{{ money(maximum) }}</strong></article
        >
      </div>
      <p v-if="checkedAt" class="statistics-updated"
        >Consultado {{ new Date(checkedAt).toLocaleString("es-CO") }}</p
      >
    </section>

    <CollectionValuationChart
      :history="valuationHistory"
      :currency="currency"
    />

    <section class="statistics-investment" aria-label="Inversión registrada">
      <div class="statistics-section-heading">
        <div><q-icon name="payments" /><h3>Inversión registrada</h3></div>
        <small>Costos de adquisición guardados en tus copias</small>
      </div>
      <div
        v-if="investmentByCurrency.length"
        class="statistics-investment-list"
      >
        <article v-for="entry in investmentByCurrency" :key="entry.currency">
          <span>{{ entry.currency }}</span
          ><strong>{{ money(entry.amount, entry.currency) }}</strong>
        </article>
      </div>
      <p v-else class="statistics-empty"
        >Aún no has registrado costos de adquisición.</p
      >
      <p class="statistics-footnote"
        >Cada moneda se presenta por separado; no se mezclan importes ni se
        convierten con tasas estimadas.</p
      >
    </section>
  </section>
</template>

<script setup lang="ts">
import CollectionValuationChart from "./CollectionValuationChart.vue";

interface ValuationHistoryPoint {
  minimum: number | null;
  median: number | null;
  maximum: number | null;
  currency: string | null;
  recordedAt: string;
}

defineProps<{
  totalCopies: number;
  editionCount: number;
  artistCount: number;
  formatCount: number;
  minimum: number | null;
  median: number | null;
  maximum: number | null;
  currency: string;
  officialValuation: boolean;
  checkedAt: string | null;
  investmentByCurrency: Array<{ currency: string; amount: number }>;
  valuationHistory: ValuationHistoryPoint[];
}>();

const money = (value: number | null, currency = "USD") => {
  if (value == null) return "—";
  const safeCurrency = /^[A-Z]{3}$/.test(currency) ? currency : "COP";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: safeCurrency,
    maximumFractionDigits: 0
  }).format(value);
};
</script>

<style lang="scss" src="./CollectionStatisticsStyle.scss"></style>

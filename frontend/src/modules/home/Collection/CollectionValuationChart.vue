<template>
  <section class="valuation-chart" aria-labelledby="valuation-chart-title">
    <header class="valuation-chart-heading">
      <div>
        <span class="eyebrow">EVOLUCIÓN DE MERCADO</span>
        <h3 id="valuation-chart-title">Historial de valoración</h3>
        <p>Valores oficiales de Discogs · {{ currency }}</p>
      </div>
      <div class="valuation-periods" aria-label="Rango del gráfico">
        <button
          v-for="option in periods"
          :key="option.days"
          type="button"
          :class="{ selected: period === option.days }"
          @click="period = option.days"
          >{{ option.label }}</button
        >
      </div>
    </header>

    <div v-if="visiblePoints.length" class="valuation-chart-body">
      <div class="valuation-legend">
        <span><i class="legend-low" />Bajo</span>
        <span><i class="legend-median" />Mediana</span>
        <span><i class="legend-high" />Alto</span>
      </div>
      <svg
        class="valuation-svg"
        viewBox="0 0 900 320"
        role="img"
        :aria-label="`Historial de valor de colección en ${currency}`"
        preserveAspectRatio="none"
      >
        <g v-for="tick in ticks" :key="tick.label">
          <line
            x1="82"
            :y1="tick.y"
            x2="882"
            :y2="tick.y"
            class="valuation-grid-line"
          />
          <text
            x="72"
            :y="tick.y + 4"
            text-anchor="end"
            class="valuation-axis-label"
          >
            {{ tick.label }}
          </text>
        </g>
        <polyline
          v-if="lines.minimum"
          :points="lines.minimum"
          class="valuation-line valuation-line--low"
        />
        <polyline
          v-if="lines.maximum"
          :points="lines.maximum"
          class="valuation-line valuation-line--high"
        />
        <polyline
          v-if="lines.median"
          :points="lines.median"
          class="valuation-line valuation-line--median"
        />
        <g
          v-for="point in visiblePoints"
          :key="point.recordedAt"
          class="valuation-point-group"
        >
          <circle
            v-if="point.minimum !== null"
            :cx="point.x"
            :cy="yFor(point.minimum)"
            r="3"
            class="valuation-point valuation-point--low"
          >
            <title>
              {{ dateLabel(point.recordedAt) }} · Bajo
              {{ money(point.minimum) }}
            </title>
          </circle>
          <circle
            v-if="point.maximum !== null"
            :cx="point.x"
            :cy="yFor(point.maximum)"
            r="3"
            class="valuation-point valuation-point--high"
          >
            <title>
              {{ dateLabel(point.recordedAt) }} · Alto
              {{ money(point.maximum) }}
            </title>
          </circle>
          <circle
            v-if="point.median !== null"
            :cx="point.x"
            :cy="yFor(point.median)"
            r="4.5"
            class="valuation-point valuation-point--median"
          >
            <title>
              {{ dateLabel(point.recordedAt) }} · Mediana
              {{ money(point.median) }}
            </title>
          </circle>
        </g>
        <text x="82" y="309" class="valuation-axis-label">
          {{ visiblePoints[0] ? dateLabel(visiblePoints[0].recordedAt) : "" }}
        </text>
        <text x="882" y="309" text-anchor="end" class="valuation-axis-label">
          {{
            visiblePoints.length > 1
              ? dateLabel(visiblePoints[visiblePoints.length - 1]!.recordedAt)
              : ""
          }}
        </text>
      </svg>
      <p v-if="visiblePoints.length === 1" class="valuation-single-point-note"
        >Primera valoración guardada el
        {{ dateLabel(visiblePoints[0]!.recordedAt) }}. La tendencia se formará
        con las próximas consultas oficiales.</p
      >
    </div>
    <div v-else class="valuation-chart-empty" role="status">
      <q-icon name="show_chart" size="28px" />
      <div
        ><strong>{{
          history.length
            ? "No hay puntos en este periodo"
            : "Aún no hay historial"
        }}</strong
        ><p>{{
          history.length
            ? "Amplía el rango para consultar valoraciones anteriores."
            : "La primera valoración oficial se registrará al consultar Discogs. Las siguientes consultas irán formando la tendencia."
        }}</p></div
      >
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";

interface ValuationHistoryPoint {
  minimum: number | null;
  median: number | null;
  maximum: number | null;
  currency: string | null;
  recordedAt: string;
}

const props = defineProps<{
  history: ValuationHistoryPoint[];
  currency: string;
}>();
const periods = [
  { label: "30 días", days: 30 },
  { label: "90 días", days: 90 },
  { label: "1 año", days: 365 },
  { label: "Todo", days: 0 }
];
const period = ref(90);
const matchingHistory = computed(() =>
  props.history.filter(
    point => !point.currency || point.currency === props.currency
  )
);
const visiblePoints = computed(() => {
  const cutoff = period.value
    ? Date.now() - period.value * 24 * 60 * 60 * 1000
    : 0;
  const values = matchingHistory.value.filter(
    point => new Date(point.recordedAt).getTime() >= cutoff
  );
  const minimumDate =
    values.length > 1 ? new Date(values[0]!.recordedAt).getTime() : 0;
  const maximumDate =
    values.length > 1
      ? new Date(values[values.length - 1]!.recordedAt).getTime()
      : 0;
  const width = 800;
  return values.map((point, index) => ({
    ...point,
    x:
      values.length < 2
        ? 482
        : 82 +
          ((new Date(point.recordedAt).getTime() - minimumDate) /
            Math.max(1, maximumDate - minimumDate)) *
            width
  }));
});
const numericValues = computed(() =>
  visiblePoints.value
    .flatMap(point => [point.minimum, point.median, point.maximum])
    .filter(
      (value): value is number => value !== null && Number.isFinite(value)
    )
);
const valueBounds = computed(() => {
  if (!numericValues.value.length) return { min: 0, max: 1 };
  let min = Math.min(...numericValues.value);
  let max = Math.max(...numericValues.value);
  if (min === max) {
    const padding = Math.max(1, Math.abs(min) * 0.05);
    min -= padding;
    max += padding;
  }
  return { min, max };
});
const yFor = (value: number) =>
  276 -
  ((value - valueBounds.value.min) /
    (valueBounds.value.max - valueBounds.value.min)) *
    250;
const ticks = computed(() =>
  Array.from({ length: 5 }, (_, index) => {
    const value =
      valueBounds.value.max -
      ((valueBounds.value.max - valueBounds.value.min) * index) / 4;
    return { y: 26 + index * 62.5, label: money(value) };
  })
);
const makeLine = (key: "minimum" | "median" | "maximum") =>
  visiblePoints.value
    .filter(point => point[key] !== null)
    .map(point => `${point.x},${yFor(point[key]!)}`)
    .join(" ");
const lines = computed(() => ({
  minimum: makeLine("minimum"),
  median: makeLine("median"),
  maximum: makeLine("maximum")
}));
const safeCurrency = computed(() =>
  /^[A-Z]{3}$/.test(props.currency) ? props.currency : "COP"
);
const money = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: safeCurrency.value,
    maximumFractionDigits: 0
  }).format(value);
const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "2-digit"
  }).format(new Date(value));
</script>

<style lang="scss" src="./CollectionValuationChartStyle.scss"></style>

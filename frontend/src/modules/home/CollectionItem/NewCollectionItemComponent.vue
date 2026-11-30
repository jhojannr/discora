<template>
  <q-layout view="lHh Lpr lFf" class="new-item-shell"
    ><q-page-container
      ><q-page class="new-item-page"
        ><div class="item-toolbar"
          ><q-btn flat round icon="arrow_back" @click="goBack" /><span
            >Mi Colección / Nuevo Ejemplar</span
          ></div
        ><div class="new-item-heading"
          ><div class="eyebrow">INCORPORAR COPIA FÍSICA</div
          ><h1>Nuevo ejemplar</h1
          ><p
            >Selecciona la edición y registra los datos propios de tu copia.</p
          ></div
        ><q-banner v-if="error" class="item-error q-mb-md">{{ error }}</q-banner
        ><q-card class="new-item-card"
          ><q-card-section
            ><div class="section-title">1. Seleccionar Release</div
            ><q-input
              v-model="search"
              dark
              outlined
              label="Buscar por título, país o catálogo"
              clearable
              ><template #prepend><q-icon name="search" /></template></q-input
            ><div v-if="loading" class="item-state"
              ><q-spinner-dots color="amber-8" /></div
            ><q-list v-else class="release-options"
              ><q-item
                v-for="release in filteredReleases"
                :key="release.id"
                clickable
                :active="form.releaseId === release.id"
                active-class="release-selected"
                @click="form.releaseId = release.id"
                ><q-item-section avatar
                  ><q-icon name="album" color="amber-8" /></q-item-section
                ><q-item-section
                  ><q-item-label>{{ release.title }}</q-item-label
                  ><q-item-label caption
                    >{{ release.format }} ·
                    {{ release.country || "País desconocido" }} ·
                    {{ release.year || "—" }} ·
                    {{ release.catalogNumber || "Sin catálogo" }}</q-item-label
                  ></q-item-section
                ><q-item-section side
                  ><q-icon
                    v-if="form.releaseId === release.id"
                    name="check_circle"
                    color="positive" /></q-item-section></q-item></q-list></q-card-section
          ><q-separator dark /><q-card-section
            ><div class="section-title">2. Datos de mi copia</div
            ><div class="new-form"
              ><q-select
                v-model="form.mediaCondition"
                :options="[
                  'MINT',
                  'NM',
                  'VG+',
                  'VG',
                  'G+',
                  'G',
                  'FAIR',
                  'POOR'
                ]"
                label="Estado del medio"
                dark
                outlined /><q-select
                v-model="form.sleeveCondition"
                :options="[
                  'MINT',
                  'NM',
                  'VG+',
                  'VG',
                  'G+',
                  'G',
                  'FAIR',
                  'POOR'
                ]"
                label="Estado de portada"
                dark
                outlined /><q-input
                v-model="form.purchasePrice"
                type="number"
                label="Precio pagado"
                dark
                outlined /><q-input
                v-model="form.purchaseCurrency"
                maxlength="3"
                label="Moneda"
                dark
                outlined /><q-input
                v-model="form.purchaseDate"
                type="date"
                label="Fecha de compra"
                dark
                outlined /><q-input
                v-model="form.purchaseLocation"
                label="Lugar / procedencia"
                dark
                outlined /><q-select
                v-model="form.status"
                :options="['OWNED', 'FOR_SALE', 'FOR_TRADE']"
                label="Estado"
                dark
                outlined /><q-input
                v-model="form.notes"
                type="textarea"
                label="Notas personales"
                dark
                outlined
                class="full-field" /></div></q-card-section
          ><q-card-actions align="right"
            ><q-btn flat label="Cancelar" @click="goBack" /><q-btn
              color="amber-8"
              text-color="black"
              label="Guardar copia"
              :loading="saving"
              @click="
                save
              " /></q-card-actions></q-card></q-page></q-page-container
  ></q-layout>
</template>
<script setup lang="ts">
import { onMounted } from "vue";
import NewCollectionItemController from "./NewCollectionItemController";
import "./NewCollectionItemStyle.scss";
const {
  filteredReleases,
  loading,
  saving,
  error,
  search,
  form,
  loadReleases,
  save,
  goBack
} = NewCollectionItemController();
onMounted(loadReleases);
</script>

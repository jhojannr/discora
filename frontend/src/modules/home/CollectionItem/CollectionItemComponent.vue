<template>
  <q-layout view="lHh Lpr lFf" class="item-shell"
    ><q-page-container
      ><q-page class="item-page">
        <div class="item-toolbar"
          ><q-btn flat round icon="arrow_back" @click="goBack" /><span
            >Mi Colección / Ficha de Copia</span
          ></div
        >
        <div v-if="loading" class="item-state"
          ><q-spinner-dots color="amber-8" size="40px" /> Cargando ficha...</div
        >
        <q-banner v-else-if="error" class="item-error">{{ error }}</q-banner>
        <template v-else-if="item">
          <section class="item-heading"
            ><div class="item-cover"
              ><img
                v-if="item.release.imageUrl"
                :src="item.release.imageUrl"
                :alt="item.release.title" /><q-icon
                v-else
                name="album"
                size="54px"
                color="amber-8" /></div
            ><div
              ><div class="eyebrow"
                >COPIA FÍSICA #{{ item.discogsInstanceId || "LOCAL" }}</div
              ><h1>{{ item.release.title }}</h1
              ><p
                >{{ item.release.format }} ·
                {{ item.release.country || "País no registrado" }} ·
                {{ item.release.year || "Año no registrado" }}</p
              ></div
            ><q-space /><q-btn
              color="amber-8"
              text-color="black"
              no-caps
              icon="edit"
              label="Editar copia"
              @click="openEditor" /><q-btn
              flat
              color="negative"
              no-caps
              icon="delete"
              label="Eliminar"
              :loading="deleting"
              @click="deleteItem"
          /></section>
          <div class="item-tabs"
            ><q-btn flat no-caps label="Resumen" class="tab-active" /><q-btn
              flat
              no-caps
              label="Estado físico" /><q-btn
              flat
              no-caps
              label="Fotografías" /><q-btn flat no-caps label="Compra" /><q-btn
              flat
              no-caps
              label="Historial"
          /></div>
          <div class="item-grid"
            ><q-card class="item-card"
              ><q-card-section
                ><div class="section-title"
                  >Datos de la edición
                  <q-badge color="grey-8">RELEASE</q-badge></div
                ><dl
                  ><dt>Sello</dt><dd>{{ item.release.label || "—" }}</dd
                  ><dt>Número de catálogo</dt
                  ><dd>{{ item.release.catalogNumber || "—" }}</dd
                  ><dt>Discogs Release ID</dt
                  ><dd>{{ item.release.discogsId }}</dd></dl
                ></q-card-section
              ></q-card
            ><q-card class="item-card"
              ><q-card-section
                ><div class="section-title"
                  >Datos de mi copia
                  <q-badge color="amber-8" text-color="black"
                    >PERSONAL</q-badge
                  ></div
                ><div class="condition-grid"
                  ><div
                    ><span>Media condition</span
                    ><strong>{{ item.mediaCondition }}</strong></div
                  ><div
                    ><span>Sleeve condition</span
                    ><strong>{{ item.sleeveCondition }}</strong></div
                  ></div
                ><dl
                  ><dt>Estado</dt><dd>{{ item.status }}</dd><dt>Costo total</dt
                  ><dd
                    >{{ totalAcquisition.toLocaleString() }}
                    {{ item.purchaseCurrency }}</dd
                  ><dt>Valor actual</dt
                  ><dd
                    >{{ item.currentValue || "—" }}
                    {{ item.valueCurrency || item.purchaseCurrency }}</dd
                  ><dt>Variación estimada</dt
                  ><dd
                    :class="estimatedVariation >= 0 ? 'positive' : 'negative'"
                    >{{ estimatedVariation.toFixed(1) }}%</dd
                  ><dt>Fecha de compra</dt
                  ><dd>{{ item.purchaseDate || "—" }}</dd><dt>Ubicación</dt
                  ><dd>{{ item.purchaseLocation || "Sin asignar" }}</dd></dl
                ></q-card-section
              ></q-card
            ><q-card class="item-card notes-card"
              ><q-card-section
                ><div class="section-title">Notas personales</div
                ><p>{{
                  item.notes || "Todavía no hay notas para esta copia."
                }}</p></q-card-section
              ></q-card
            ></div
          >
        </template>
        <q-dialog v-model="editing"
          ><q-card class="edit-card"
            ><q-card-section class="row items-center"
              ><div class="text-h6">Editar copia física</div><q-space /><q-btn
                flat
                round
                icon="close"
                v-close-popup /></q-card-section
            ><q-card-section class="edit-form"
              ><q-select
                v-model="form.mediaCondition"
                :options="grades"
                label="Estado del medio"
                dark
                outlined /><q-select
                v-model="form.sleeveCondition"
                :options="grades"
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
                label="Moneda de compra"
                dark
                outlined /><q-input
                v-model="form.shippingCost"
                type="number"
                label="Envío"
                dark
                outlined /><q-input
                v-model="form.taxes"
                type="number"
                label="Impuestos"
                dark
                outlined /><q-input
                v-model="form.customsFees"
                type="number"
                label="Aduana"
                dark
                outlined /><q-input
                v-model="form.additionalCosts"
                type="number"
                label="Otros costos"
                dark
                outlined /><q-input
                v-model="form.currentValue"
                type="number"
                label="Valor actual"
                dark
                outlined /><q-input
                v-model="form.valueCurrency"
                maxlength="3"
                label="Moneda de valor"
                dark
                outlined /><q-input
                v-model="form.purchaseDate"
                type="date"
                label="Fecha de compra"
                dark
                outlined /><q-input
                v-model="form.purchaseLocation"
                label="Ubicación / procedencia"
                dark
                outlined /><q-select
                v-model="form.status"
                :options="statuses"
                label="Estado de la copia"
                dark
                outlined /><q-input
                v-model="form.notes"
                type="textarea"
                label="Notas personales"
                dark
                outlined
                class="edit-notes" /></q-card-section
            ><q-card-actions align="right"
              ><q-btn flat label="Cancelar" v-close-popup /><q-btn
                color="amber-8"
                text-color="black"
                label="Guardar cambios"
                :loading="saving"
                @click="saveItem" /></q-card-actions></q-card
        ></q-dialog> </q-page></q-page-container
  ></q-layout>
</template>
<script setup lang="ts">
import { onMounted } from "vue";
import CollectionItemController from "./CollectionItemController";
import "./CollectionItemStyle.scss";
import "./CollectionItemMedia.scss";
const {
  item,
  loading,
  error,
  editing,
  saving,
  deleting,
  form,
  grades,
  statuses,
  totalAcquisition,
  estimatedVariation,
  loadItem,
  openEditor,
  saveItem,
  deleteItem,
  goBack
} = CollectionItemController();
onMounted(loadItem);
</script>

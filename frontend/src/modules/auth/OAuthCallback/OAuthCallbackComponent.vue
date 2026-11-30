<template>
  <q-layout view="lHh Lpr lFf" class="oauth-callback-layout">
    <q-page-container>
      <q-page class="oauth-callback-page flex flex-center">
        <q-card class="q-pa-lg text-center">
          <q-spinner v-if="!error" color="amber-8" size="3em" />
          <q-icon v-else name="error_outline" color="negative" size="3em" />
          <div class="text-h6 q-mt-md">{{
            error || "Conectando con Discogs…"
          }}</div>
          <q-btn
            v-if="error"
            class="q-mt-md"
            color="amber-8"
            text-color="black"
            label="Volver al login"
            no-caps
            to="/login"
          />
        </q-card>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { Notify } from "quasar";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../../../store/auth";
import { httpClient } from "../../../services/Api/HttpClient";
import "./OAuthCallbackStyle.scss";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const error = ref("");

onMounted(async () => {
  const oauthError =
    typeof route.query.error === "string" ? route.query.error : "";
  if (oauthError) {
    error.value = oauthError;
    return;
  }
  try {
    if (!(await auth.verifySession(true)))
      throw new Error("No se pudo verificar la sesión de Discogs.");
  } catch {
    error.value = "No se pudo verificar la sesión de Discogs.";
    return;
  }
  try {
    await httpClient.post("/discogs/me/import");
  } catch (cause) {
    const message = (cause as { response?: { data?: { message?: string } } })
      .response?.data?.message;
    Notify.create({
      type: "warning",
      message:
        "Discogs quedó conectado, pero no se pudo importar la colección.",
      caption:
        message || "Puedes reintentar la sincronización desde Mi colección.",
      position: "top-right",
      timeout: 7000
    });
  }
  await router.replace("/collection");
});
</script>

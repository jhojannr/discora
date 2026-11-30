<template>
  <q-layout view="lHh Lpr lFf" class="login-layout">
    <q-page-container>
      <q-page class="login-page">
        <div class="login-card">
          <div class="brand-mark">DISCORA</div
          ><div class="eyebrow">PHYSICAL MUSIC MANAGER</div>
          <h1>Tu colección,<br /><span>bajo control.</span></h1>
          <p>Conecta Discogs para importar y administrar tu archivo físico.</p>
          <q-btn
            class="login-button"
            unelevated
            no-caps
            :loading="loading"
            label="INICIAR CON DISCOGS"
            @click="login"
          />
          <div v-if="error" class="error-message">{{ error }}</div
          ><small>OAuth seguro · Discogs conserva tus credenciales</small>
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>
<script setup lang="ts">
import LoginController from "./LoginController";
import "./LoginStyle.scss";
const { loading, error, login } = LoginController();
</script>

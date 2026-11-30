<template>
  <CollectionItemComponent v-if="route.query.copy" /><NewCollectionItemComponent
    v-else-if="route.query.mode === 'new'"
  /><q-layout v-else view="lHh Lpr lFf" class="collection-shell"
    ><q-drawer
      v-model="drawer"
      show-if-above
      :width="232"
      class="collection-drawer"
      ><div class="drawer-brand"
        ><img src="/discora-logo.svg" alt="Discora" /><div
          ><strong>DISCORA</strong><span>AUDIOPHILE VAULT</span></div
        ></div
      ><div class="drawer-section">CURATION &amp; LIBRARY</div
      ><q-list class="drawer-nav"
        ><q-item
          v-for="link in navLinks"
          :key="link.label"
          clickable
          :active="
            link.section === 'statistics' ? isStatisticsView : !isStatisticsView
          "
          active-class="nav-active"
          @click="openCollectionSection(link.section)"
          ><q-item-section avatar><q-icon :name="link.icon" /></q-item-section
          ><q-item-section>{{ link.label }}</q-item-section></q-item
        ></q-list
      ><div class="drawer-user"
        ><q-avatar size="38px" color="amber-8" text-color="black">JR</q-avatar
        ><div><strong>Mi cuenta</strong><span>Coleccionista</span></div
        ><q-btn
          flat
          round
          dense
          icon="logout"
          aria-label="Cerrar sesión"
          @click="logout" /></div></q-drawer
    ><q-page-container
      ><q-page
        class="collection-page"
        :class="{
          'list-mode': viewMode === 'list',
          'artist-page': Boolean(route.params.artist),
          'collection-home-page': !route.params.artist
        }"
        ><header v-if="route.params.artist" class="topbar"
          ><div class="mobile-brand"
            ><img src="/discora-logo.svg" alt="Discora" /> DISCORA</div
          ><q-input
            v-model="search"
            dense
            dark
            borderless
            class="search-box"
            placeholder="Buscar en mi colección..."
            ><template #prepend><q-icon name="search" /></template></q-input
          ><div class="top-stat"
            >INVERSIÓN<br /><strong
              >{{ metrics.totalInvested.toLocaleString() }} COP</strong
            ></div
          ><div class="sync-status"
            ><span /> {{ metrics.totalCopies }} COPIAS<small
              >{{ metrics.formats.length }} formatos ·
              {{ metrics.countries.length }} países</small
            ></div
          ><q-btn
            outline
            color="amber-8"
            no-caps
            icon="sync"
            label="Sincronizar con Discogs"
            :loading="importing"
            :disable="importing"
            @click="importCollection" /><q-btn
            color="amber-8"
            text-color="black"
            no-caps
            icon="add"
            label="Nuevo Ejemplar"
            @click="navigate('/collection/new')" /><q-btn
            flat
            round
            icon="menu"
            class="mobile-only"
            aria-label="Abrir menú"
            @click="drawer = !drawer" /></header
        ><div
          v-if="route.params.artist || importing || syncMessage"
          class="sync-feedback"
          :class="{ 'sync-feedback--active': importing || syncMessage }"
          ><div class="sync-feedback__row"
            ><span>{{
              importing
                ? syncMessage
                : lastSyncAt
                  ? `Última sincronización: ${new Date(lastSyncAt).toLocaleString()}`
                  : "Discogs aún no se ha sincronizado"
            }}</span
            ><strong v-if="importing">{{ syncProgress }}%</strong></div
          ><q-linear-progress
            v-if="importing"
            :value="syncProgress / 100"
            color="amber-8"
            track-color="grey-9"
            rounded /></div
        ><section
          v-if="!route.params.artist && !isStatisticsView"
          class="collection-home-heading"
          ><div class="collection-home-breadcrumb"
            ><span>Biblioteca</span
            ><q-icon name="chevron_right" size="14px" /><strong
              >Mi colección</strong
            ><span
              class="collection-discogs-status"
              :class="{ connected: lastSyncAt }"
              ><i />{{
                lastSyncAt ? "Discogs conectado" : "Discogs sin sincronizar"
              }}</span
            ></div
          ><div class="collection-home-title-row"
            ><div
              ><h1>Mi colección</h1
              ><p>Cada disco tiene una historia. Esta es la tuya.</p></div
            ><div class="collection-home-actions"
              ><q-btn
                flat
                round
                dense
                icon="refresh"
                aria-label="Sincronizar con Discogs"
                :loading="importing"
                :disable="importing"
                @click="importCollection" /><q-btn
                color="amber-8"
                text-color="black"
                no-caps
                icon="add"
                label="Agregar pieza"
                @click="navigate('/collection/new')" /></div></div></section
        ><section v-if="isStatisticsView" class="statistics-page-heading"
          ><div class="collection-home-breadcrumb"
            ><span>Biblioteca</span
            ><q-icon name="chevron_right" size="14px" /><strong
              >Estadísticas</strong
            ></div
          ><div class="collection-home-title-row"
            ><div
              ><h1>Estadísticas</h1
              ><p
                >La valoración de Discogs y la inversión de tu archivo, en un
                mismo lugar.</p
              ></div
            ><q-btn
              flat
              dense
              no-caps
              icon="arrow_back"
              label="Volver a Mi colección"
              @click="navigate('/collection')" /></div></section
        ><section
          v-if="!route.params.artist && !isStatisticsView"
          class="collection-overview-metrics"
          aria-label="Resumen de mi colección"
          ><article
            ><span>Copias físicas</span
            ><strong>{{ metrics.totalCopies.toLocaleString("es-CO") }}</strong
            ><small>Piezas en tu colección</small></article
          ><article
            ><span>Ediciones únicas</span
            ><strong>{{ insightEditionCount.toLocaleString("es-CO") }}</strong
            ><small>Releases diferentes</small></article
          ><article
            ><span>Artistas</span
            ><strong>{{ artistGroups.length.toLocaleString("es-CO") }}</strong
            ><small>En tu biblioteca</small></article
          ><article
            ><span>Formatos</span
            ><strong>{{
              metrics.formats.length.toLocaleString("es-CO")
            }}</strong
            ><small>Medios físicos</small></article
          ></section
        ><section
          v-if="!selectedTreeArtist && !isStatisticsView"
          class="collection-value-summary"
          aria-label="Valor estimado de mi colección"
          ><div class="collection-value-heading"
            ><span class="eyebrow">VALOR DE MI COLECCIÓN</span
            ><small>Moneda configurada en Discogs · datos oficiales</small></div
          ><div class="collection-value-grid"
            ><div class="collection-value-card"
              ><span>Bajo</span
              ><strong>{{
                formatCollectionValue(metrics.minValue)
              }}</strong></div
            ><div class="collection-value-card collection-value-card--featured"
              ><span>Mediana</span
              ><strong>{{
                formatCollectionValue(metrics.averageValue)
              }}</strong></div
            ><div class="collection-value-card"
              ><span>Alto</span
              ><strong>{{
                formatCollectionValue(metrics.maxValue)
              }}</strong></div
            ></div
          ></section
        ><section class="collection-workspace"
          ><div v-if="!isStatisticsView" class="collection-workspace-main"
            ><nav
              v-if="!route.params.artist"
              class="collection-home-tabs"
              aria-label="Vistas de colección"
              ><button
                v-for="tab in collectionTabs"
                :key="tab.value"
                type="button"
                :class="{ selected: collectionTab === tab.value }"
                @click="selectCollectionTab(tab.value)"
                >{{ tab.label }}</button
              ></nav
            ><section
              v-if="route.params.artist && selectedTreeArtist"
              class="artist-detail-header"
              aria-label="Pantalla del artista seleccionado"
              :style="artistBannerStyle"
              ><div class="artist-banner-top"
                ><div class="artist-breadcrumb"
                  >MI COLECCIÓN <span>›</span> ARTISTAS <span>›</span> <strong
                    >{{ selectedTreeArtist.toUpperCase() }}</strong
                  ><span class="vault-verified"
                    >COLECCIÓN CONECTADA A DISCOGS</span
                  ></div
                ><div class="artist-banner-actions"
                  ><q-btn
                    flat
                    dense
                    no-caps
                    icon="headphones"
                    label="Inspeccionar colección" /><q-btn
                    color="amber-8"
                    text-color="black"
                    dense
                    no-caps
                    icon="add"
                    label="Agregar copia"
                    @click="navigate('/collection/new')" /></div></div
              ><div class="artist-banner-content"
                ><q-avatar
                  rounded
                  size="94px"
                  class="artist-banner-avatar"
                  color="grey-9"
                  ><img
                    v-if="
                      artistGroups.find(
                        artist => artist.name === selectedTreeArtist
                      )?.imageUrl
                    "
                    :src="
                      artistGroups.find(
                        artist => artist.name === selectedTreeArtist
                      )?.imageUrl || ''
                    "
                    :alt="selectedTreeArtist" /><q-icon
                    v-else
                    name="person"
                    color="amber-8"
                    size="36px" /></q-avatar
                ><div class="artist-banner-info"
                  ><div class="artist-banner-tags"
                    ><span>ARTISTA DE TU COLECCIÓN</span
                    ><small v-if="artistDiscogsId"
                      >DISCOGS #{{ artistDiscogsId }}</small
                    ></div
                  ><div class="artist-banner-verified"
                    >● {{ artistTotalCopies }} copias físicas registradas</div
                  ><h1>{{ selectedTreeArtist }}</h1
                  ><p class="artist-banner-subtitle"
                    >Tu archivo personal de {{ artistReleaseCount }} ediciones
                    en {{ artistFormatCount }} formatos.</p
                  ><div class="artist-banner-facts"
                    ><span><strong>{{ artistTotalCopies }}</strong> copias</span
                    ><span
                      ><strong>{{ artistReleaseCount }}</strong> ediciones</span
                    ><span
                      ><strong>{{ artistCountryCount }}</strong> países de
                      edición</span
                    ></div
                  ></div
                ><div class="artist-metric-panel"
                  ><div
                    ><small>INVERSIÓN REGISTRADA</small
                    ><strong>{{
                      formatArtistMoney(
                        artistInvestment,
                        artistInvestmentCurrency
                      )
                    }}</strong
                    ><span
                      >{{ artistInvestmentCurrency }} · costo de
                      adquisición</span
                    ></div
                  ><div
                    ><small>VALOR ESTIMADO DISCOGS</small
                    ><strong>{{
                      artistMarketValue === null
                        ? "Sin datos"
                        : formatArtistMoney(
                            artistMarketValue,
                            artistMarketCurrency || "USD"
                          )
                    }}</strong
                    ><span>{{ artistMarketChange }}</span></div
                  ><div
                    ><small>FORMATOS DE DISCOGS</small
                    ><strong>{{ artistFormatCount }}</strong
                    ><span>{{
                      Object.entries(artistFormatCounts)
                        .filter(([, count]) => Number(count) > 0)
                        .map(([format, count]) => `${format} ${count}`)
                        .join(" · ") || "Sin formato"
                    }}</span></div
                  ></div
                ></div
              ></section
            ><section
              v-if="route.params.artist && selectedTreeArtist"
              class="artist-format-strip"
              aria-label="Filtrar formatos del artista"
              ><span>FORMATO</span
              ><button
                type="button"
                :class="{ selected: !selectedTreeFormat }"
                @click="selectTreeFormat(selectedTreeArtist, '')"
                >Todos <small>{{ artistTotalCopies }}</small></button
              ><button
                v-for="format in artistGroups.find(
                  artist => artist.name === selectedTreeArtist
                )?.formats || []"
                :key="format"
                type="button"
                :class="{ selected: selectedTreeFormat === format }"
                @click="selectTreeFormat(selectedTreeArtist, format)"
                >{{ format }}
                <small>{{ artistFormatCounts[format] || 0 }}</small></button
              ><q-space /><span class="artist-strip-caption"
                >Formatos del catálogo Discogs</span
              ></section
            ><div class="breadcrumbs"
              ><q-input
                v-if="!route.params.artist"
                v-model="search"
                dense
                dark
                outlined
                class="collection-toolbar-search"
                placeholder="Buscar artista, álbum, catálogo..."
                ><template #prepend><q-icon name="search" /></template></q-input
              ><q-space v-else /><q-select
                v-model="sort"
                dense
                dark
                borderless
                class="toolbar-sort"
                popup-content-class="collection-sort-menu"
                :options="
                  collectionTab === 'artists' ? artistSortOptions : sortOptions
                "
                emit-value
                map-options
                :label="
                  collectionTab === 'artists' ? 'Ordenar artistas' : 'Ordenar'
                " /><q-btn
                flat
                dense
                no-caps
                class="toolbar-filter-btn"
                icon="tune"
                label="Filtros"
                @click="filtersDialog = true" /><q-btn
                flat
                dense
                no-caps
                icon="grid_view"
                aria-label="Portadas"
                :class="[
                  'toolbar-view-btn',
                  { 'view-toggle-active': viewMode === 'covers' }
                ]"
                @click="viewMode = 'covers'" /><q-btn
                flat
                dense
                no-caps
                icon="view_stream"
                aria-label="Lista"
                :class="[
                  'toolbar-view-btn',
                  { 'view-toggle-active': viewMode === 'list' }
                ]"
                @click="viewMode = 'list'" /><q-btn
                flat
                dense
                no-caps
                icon="table_rows"
                aria-label="Tabla"
                :class="[
                  'toolbar-view-btn',
                  { 'view-toggle-active': viewMode === 'table' }
                ]"
                @click="viewMode = 'table'" /><q-btn
                v-if="showClearFilters"
                flat
                dense
                no-caps
                label="Limpiar filtros"
                @click="clearCollectionFilters" /></div
            ><q-dialog v-model="filtersDialog"
              ><q-card class="filter-dialog"
                ><q-card-section
                  ><div class="text-h6">Filtros avanzados</div
                  ><div class="text-caption"
                    >Agrega solo los criterios que necesites.</div
                  ></q-card-section
                ><q-card-section class="filter-dialog-fields"
                  ><q-select
                    v-model="filterSelection"
                    label="Agregar filtro"
                    outlined
                    emit-value
                    map-options
                    :options="
                      filterOptions.filter(
                        item => !activeFilterKeys.includes(item.value)
                      )
                    "
                    @update:model-value="addFilter" /><q-select
                    v-if="activeFilterKeys.includes('format')"
                    v-model="selectedFormat"
                    outlined
                    :options="formats.map(item => item.name)"
                    label="Formato" /><q-input
                    v-if="activeFilterKeys.includes('country')"
                    v-model="country"
                    outlined
                    label="País" /><q-input
                    v-if="activeFilterKeys.includes('year')"
                    v-model="year"
                    outlined
                    type="number"
                    label="Año de edición" /><q-select
                    v-if="activeFilterKeys.includes('decade')"
                    v-model="decade"
                    outlined
                    :options="decadeOptions"
                    label="Década" /><q-input
                    v-if="activeFilterKeys.includes('label')"
                    v-model="label"
                    outlined
                    label="Sello discográfico" /><q-select
                    v-if="activeFilterKeys.includes('condition')"
                    v-model="condition"
                    outlined
                    clearable
                    emit-value
                    map-options
                    :options="gradeOptions"
                    label="Condición del medio" /><q-select
                    v-if="activeFilterKeys.includes('status')"
                    v-model="status"
                    outlined
                    clearable
                    :options="statuses"
                    label="Estado" /><q-input
                    v-if="activeFilterKeys.includes('location')"
                    v-model="location"
                    outlined
                    label="Ubicación física" /><q-input
                    v-if="activeFilterKeys.includes('purchaseDateFrom')"
                    v-model="purchaseDateFrom"
                    outlined
                    type="date"
                    label="Compra desde" /><q-input
                    v-if="activeFilterKeys.includes('purchaseDateTo')"
                    v-model="purchaseDateTo"
                    outlined
                    type="date"
                    label="Compra hasta" /><q-select
                    v-if="activeFilterKeys.includes('sealed')"
                    v-model="sealed"
                    outlined
                    clearable
                    :options="sealedOptions"
                    label="Sellado" /><q-input
                    v-if="activeFilterKeys.includes('minPrice')"
                    v-model="minPrice"
                    outlined
                    type="number"
                    label="Precio mínimo" /><q-input
                    v-if="activeFilterKeys.includes('maxPrice')"
                    v-model="maxPrice"
                    outlined
                    type="number"
                    label="Precio máximo" /><q-toggle
                    v-if="activeFilterKeys.includes('favorite')"
                    v-model="favorite"
                    color="amber-8"
                    label="Solo favoritos" /></q-card-section
                ><q-card-actions align="right"
                  ><q-btn flat label="Cerrar" v-close-popup /><q-btn
                    flat
                    color="amber-8"
                    label="Limpiar"
                    @click="
                      clearCollectionFilters();
                      activeFilterKeys = [];
                    " /></q-card-actions></q-card></q-dialog
            ><section v-if="hasActiveFilters" class="filters-panel"
              ><div class="active-chips"
                ><q-chip v-if="search" removable @remove="search = ''"
                  >Búsqueda: {{ search }}</q-chip
                ><q-chip
                  v-if="selectedFormat !== 'Todos'"
                  removable
                  @remove="selectedFormat = 'Todos'"
                  >Formato: {{ formatDisplay(selectedFormat) }}</q-chip
                ><q-chip
                  v-if="country"
                  removable
                  @remove="removeFilter('country')"
                  >País: {{ country }}</q-chip
                ><q-chip v-if="year" removable @remove="removeFilter('year')"
                  >Año: {{ year }}</q-chip
                ><q-chip
                  v-if="decade"
                  removable
                  @remove="removeFilter('decade')"
                  >Década: {{ decade }}s</q-chip
                ><q-chip v-if="label" removable @remove="removeFilter('label')"
                  >Sello: {{ label }}</q-chip
                ><q-chip
                  v-if="condition"
                  removable
                  @remove="removeFilter('condition')"
                  >Condición: {{ conditionLabel(condition) }}</q-chip
                ><q-chip
                  v-if="status"
                  removable
                  @remove="removeFilter('status')"
                  >Estado: {{ status }}</q-chip
                ><q-chip
                  v-if="sealed"
                  removable
                  @remove="removeFilter('sealed')"
                  >Sellado: {{ sealed }}</q-chip
                ><q-chip
                  v-if="location"
                  removable
                  @remove="removeFilter('location')"
                  >Ubicación: {{ location }}</q-chip
                ><q-chip
                  v-if="purchaseDateFrom"
                  removable
                  @remove="removeFilter('purchaseDateFrom')"
                  >Compra desde: {{ purchaseDateFrom }}</q-chip
                ><q-chip
                  v-if="purchaseDateTo"
                  removable
                  @remove="removeFilter('purchaseDateTo')"
                  >Compra hasta: {{ purchaseDateTo }}</q-chip
                ><q-chip
                  v-if="minPrice"
                  removable
                  @remove="removeFilter('minPrice')"
                  >Precio mín.: {{ minPrice }}</q-chip
                ><q-chip
                  v-if="maxPrice"
                  removable
                  @remove="removeFilter('maxPrice')"
                  >Precio máx.: {{ maxPrice }}</q-chip
                ><q-chip v-if="favorite" removable @remove="removeFavoriteChip"
                  >Favoritos</q-chip
                ></div
              ></section
            ><q-banner v-if="error" class="error-banner" icon="error_outline"
              >{{ error
              }}<template #action
                ><q-btn
                  flat
                  label="Reintentar"
                  @click="() => loadCollection(true)" /></template></q-banner
            ><div v-if="loading" class="skeleton-grid"
              ><q-skeleton
                v-for="n in 6"
                :key="n"
                type="rect"
                height="300px"
                dark /></div
            ><div
              v-else-if="
                !visibleItems.length &&
                (route.params.artist ||
                  collectionTab === 'all' ||
                  collectionTab === 'favorites')
              "
              class="collection-empty-state"
              role="status"
              ><div class="collection-empty-icon"
                ><q-icon name="album" size="38px" color="amber-8" /></div
              ><div class="collection-empty-copy"
                ><span class="eyebrow"
                  >{{ selectedTreeArtist || "MI COLECCIÓN"
                  }}<template v-if="selectedTreeFormat">
                    · {{ formatDisplay(selectedTreeFormat) }}</template
                  ></span
                ><h2>{{ emptyStateTitle }}</h2
                ><p>{{ emptyStateMessage }}</p></div
              ><div class="collection-empty-actions"
                ><q-btn
                  v-if="selectedTreeArtist"
                  color="amber-8"
                  text-color="black"
                  icon="grid_view"
                  label="Ver todas las piezas del artista"
                  no-caps
                  @click="clearCollectionFilters" /><q-btn
                  v-else-if="showClearFilters"
                  color="amber-8"
                  text-color="black"
                  icon="filter_alt_off"
                  label="Limpiar filtros"
                  no-caps
                  @click="clearCollectionFilters" /><q-btn
                  v-else-if="collectionTab === 'favorites'"
                  color="amber-8"
                  text-color="black"
                  icon="grid_view"
                  label="Ver todas las piezas"
                  no-caps
                  @click="selectCollectionTab('all')" /><q-btn
                  v-if="selectedTreeArtist"
                  flat
                  color="grey-4"
                  label="Ver toda la colección"
                  no-caps
                  @click="
                    clearTreeSelection();
                    clearCollectionFilters();
                  " /></div></div
            ><section
              v-else-if="
                route.params.artist &&
                selectedTreeArtist &&
                viewMode !== 'table'
              "
              class="artist-detail-layout"
              :class="{
                'artist-list-mode': viewMode === 'list',
                'artist-covers-mode': viewMode === 'covers'
              }"
              ><div class="artist-edition-column">
                <section
                  v-for="dateGroup in artistDateGroups"
                  :key="dateGroup.key"
                  class="artist-format-group artist-date-group"
                >
                  <header
                    ><h2>{{ dateGroup.label }}</h2
                    ><span>{{ dateGroup.items.length }} piezas</span></header
                  >
                  <div class="artist-release-grid">
                    <q-card
                      v-for="item in dateGroup.items"
                      :key="item.id"
                      class="release-card"
                      clickable
                      @click="
                        selectedItem = item;
                        previewOpen = true;
                      "
                    >
                      <div class="cover-art"
                        ><img
                          v-if="item.release?.imageUrl"
                          class="cover-image"
                          :src="item.release.imageUrl"
                          :alt="
                            item.release.title || 'Portada del release'
                          " /><div v-else class="cover-disc">◉</div
                        ><span class="country">{{
                          item.release?.country || "—"
                        }}</span
                        ><span class="artist-copy-index">{{
                          item.discogsInstanceId
                            ? `#${item.discogsInstanceId}`
                            : "COPIA"
                        }}</span
                        ><q-btn
                          round
                          dense
                          flat
                          class="favorite-toggle"
                          :icon="
                            item.isFavorite ? 'favorite' : 'favorite_border'
                          "
                          :color="item.isFavorite ? 'amber-7' : 'white'"
                          :aria-label="
                            item.isFavorite
                              ? 'Quitar de favoritos'
                              : 'Agregar a favoritos'
                          "
                          @click.stop="toggleFavoriteFor(item)"
                      /></div>
                      <q-card-section>
                        <div class="card-title"
                          >{{ item.release?.title || "Sin título"
                          }}<small>{{ item.release?.year || "—" }}</small></div
                        >
                        <span class="release-format-pill">{{
                          formatDisplay(item.release?.format)
                        }}</span>
                        <div class="card-meta"
                          >{{ item.release?.label || "Sello no registrado"
                          }}<br />{{
                            item.release?.catalogNumber || "Sin catálogo"
                          }}</div
                        >
                        <div class="card-condition"
                          >Portada: {{ conditionLabel(item.sleeveCondition)
                          }}<br />Medio:
                          {{ conditionLabel(item.mediaCondition) }}</div
                        >
                        <div class="artist-card-footer"
                          ><span>{{
                            item.purchaseLocation || "Ubicación sin asignar"
                          }}</span
                          ><strong>{{
                            item.purchasePrice
                              ? `${item.purchasePrice} ${item.purchaseCurrency || ""}`
                              : "Precio no registrado"
                          }}</strong></div
                        >
                      </q-card-section>
                    </q-card>
                  </div>
                </section> </div
              ><aside class="artist-insight-column"
                ><section class="artist-insight-card"
                  ><header
                    ><q-icon name="flag" color="amber-8" /> Panorama de
                    colección</header
                  ><div class="artist-format-summary"
                    ><span>Formatos <b>{{ artistFormatCount }}</b></span
                    ><span>Ediciones <b>{{ artistReleaseCount }}</b></span
                    ><span>Copias <b>{{ artistTotalCopies }}</b></span></div
                  ></section
                ><section class="artist-insight-card"
                  ><header
                    ><q-icon name="history" color="teal-4" /> Incorporaciones
                    recientes</header
                  ><div
                    v-for="item in artistItems.slice(0, 4)"
                    :key="item.id"
                    class="artist-recent-item"
                    ><strong>{{ item.release?.title }}</strong
                    ><small
                      >{{ formatDisplay(item.release?.format) }} ·
                      {{ formatAddedDate(item.createdAt) }}</small
                    ></div
                  ></section
                ><section class="artist-insight-card"
                  ><header
                    ><q-icon name="public" color="amber-8" /> Países de
                    edición</header
                  ><div
                    v-for="country in artistCountrySummary"
                    :key="country.name"
                    class="artist-country-row"
                    ><span>{{ country.name }}</span
                    ><strong>{{ country.count }} copias</strong></div
                  ><p
                    v-if="!artistCountrySummary.length"
                    class="artist-insight-empty"
                    >Discogs no ha informado el país de estas ediciones.</p
                  ></section
                ></aside
              ></section
            ><section
              v-else-if="
                viewMode !== 'table' &&
                !route.params.artist &&
                (collectionTab === 'all' || collectionTab === 'favorites')
              "
              class="collection-content-layout"
              ><div class="collection-overview-main"
                ><section class="release-grid"
                  ><template
                    v-for="(item, index) in visibleItems"
                    :key="item.id"
                    ><div
                      v-if="isNewAddedMonth(item, index)"
                      class="added-month-heading"
                      >{{ addedMonth(item) }}</div
                    ><q-card
                      class="release-card"
                      clickable
                      @click="
                        selectedItem = item;
                        previewOpen = true;
                      "
                      ><div class="cover-art"
                        ><img
                          v-if="item.release?.imageUrl"
                          class="cover-image"
                          :src="item.release.imageUrl"
                          :alt="
                            item.release.title || 'Portada del release'
                          " /><div v-else class="cover-disc">◉</div
                        ><span class="country">{{
                          item.release?.country || "—"
                        }}</span
                        ><q-btn
                          round
                          dense
                          flat
                          class="favorite-toggle"
                          :icon="
                            item.isFavorite ? 'favorite' : 'favorite_border'
                          "
                          :color="item.isFavorite ? 'amber-7' : 'white'"
                          :aria-label="
                            item.isFavorite
                              ? 'Quitar de favoritos'
                              : 'Agregar a favoritos'
                          "
                          @click.stop="toggleFavoriteFor(item)" /></div
                      ><q-card-section
                        ><div class="card-title"
                          >{{ item.release?.title || "Sin título" }}
                          <small>{{ item.release?.year || "—" }}</small></div
                        ><div class="card-meta"
                          >{{
                            item.release?.format
                              ? formatDisplay(item.release.format)
                              : "—"
                          }}
                          · {{ item.release?.label || "Sello no registrado"
                          }}<br />{{
                            item.release?.catalogNumber || "Sin catálogo"
                          }}</div
                        ><div class="card-condition"
                          >Portada: {{ conditionLabel(item.sleeveCondition)
                          }}<br />
                          Medio: {{ conditionLabel(item.mediaCondition) }}</div
                        ></q-card-section
                      ></q-card
                    ></template
                  ></section
                ></div
              ></section
            ><section
              v-else-if="!route.params.artist && collectionTab === 'artists'"
              class="collection-content-layout collection-directory-layout"
              ><div class="collection-overview-main"
                ><section
                  class="artist-directory"
                  aria-label="Artistas de mi colección"
                  ><header class="artist-directory-heading"
                    ><h2>Tus artistas</h2
                    ><span
                      >{{ displayedArtistGroups.length }} artistas</span
                    ></header
                  ><div class="artist-directory-grid"
                    ><button
                      v-for="artist in displayedArtistGroups"
                      :key="artist.name"
                      type="button"
                      class="artist-directory-card"
                      @click="
                        navigate(
                          `/collection/artist/${encodeURIComponent(artist.name)}`
                        )
                      "
                      ><span class="artist-directory-image"
                        ><img
                          v-if="artist.imageUrl"
                          :src="artist.imageUrl"
                          :alt="`Imagen de ${artist.name}`" /><div
                          v-else
                          class="collection-record-placeholder"
                          ><span /></div></span
                      ><span class="artist-directory-copy"
                        ><strong>{{ artist.name }}</strong
                        ><small
                          >{{ artist.releasesCount || 0 }} ediciones
                          diferentes</small
                        ><small class="artist-directory-formats">{{
                          artist.formats.join(" · ")
                        }}</small></span
                      ><span class="artist-directory-count">{{
                        artist.copiesCount
                      }}</span></button
                    ></div
                  ></section
                ></div
              ></section
            ><section
              v-else-if="!route.params.artist && collectionTab === 'formats'"
              class="collection-content-layout collection-directory-layout"
              ><div class="collection-overview-main"
                ><section
                  class="format-directory"
                  aria-label="Formatos de mi colección"
                  ><header
                    ><h2>Tus formatos</h2
                    ><span
                      >{{ formatSummaryCards.length }} formatos</span
                    ></header
                  ><div class="format-directory-grid"
                    ><button
                      v-for="format in formatSummaryCards"
                      :key="format.name"
                      type="button"
                      class="format-directory-card"
                      @click="selectFormatTab(format.name)"
                      ><q-icon
                        :name="formatIcon(format.name)"
                        size="22px"
                        aria-hidden="true" /><span class="format-directory-copy"
                        ><strong>{{ format.name }}</strong
                        ><small>{{ format.count }} piezas</small></span
                      ><q-icon
                        name="chevron_right"
                        size="18px"
                        class="format-directory-arrow"
                        aria-hidden="true" /></button></div></section></div></section
            ><section
              v-if="
                (collectionTab === 'all' || collectionTab === 'favorites') &&
                viewMode === 'table' &&
                (!route.params.artist || selectedTreeArtist)
              "
              class="collection-content-layout collection-table-layout"
              :class="{
                'collection-table-layout--artist': Boolean(route.params.artist)
              }"
              ><div class="collection-overview-main"
                ><q-markup-table flat dark class="collection-table"
                  ><thead
                    ><tr
                      ><th>TÍTULO</th><th>FORMATO</th><th>PAÍS</th
                      ><th>CONDICIÓN</th><th>ESTADO</th><th>FAVORITO</th></tr
                    ></thead
                  ><tbody
                    ><tr
                      v-for="item in visibleItems"
                      :key="item.id"
                      @click="
                        selectedItem = item;
                        previewOpen = true;
                      "
                      ><td>{{ item.release?.title }}</td
                      ><td>{{ formatDisplay(item.release?.format) }}</td
                      ><td>{{ item.release?.country || "—" }}</td
                      ><td
                        >{{ item.mediaCondition }} /
                        {{ item.sleeveCondition }}</td
                      ><td>{{ item.status }}</td
                      ><td
                        ><q-btn
                          flat
                          round
                          dense
                          :icon="
                            item.isFavorite ? 'favorite' : 'favorite_border'
                          "
                          :color="item.isFavorite ? 'amber-7' : 'grey-6'"
                          :aria-label="
                            item.isFavorite
                              ? 'Quitar de favoritos'
                              : 'Agregar a favoritos'
                          "
                          @click.stop="
                            toggleFavoriteFor(item)
                          " /></td></tr></tbody></q-markup-table></div
              ><aside
                v-if="route.params.artist"
                class="artist-insight-column collection-insight-column"
                ><section class="artist-insight-card"
                  ><header
                    ><q-icon name="flag" color="amber-8" /> Panorama de
                    colección</header
                  ><div class="artist-format-summary"
                    ><span>Formatos <b>{{ insightFormatCount }}</b></span
                    ><span>Ediciones <b>{{ insightEditionCount }}</b></span
                    ><span>Copias <b>{{ insightCopyCount }}</b></span></div
                  ></section
                ><section class="artist-insight-card"
                  ><header
                    ><q-icon name="history" color="teal-4" /> Incorporaciones
                    recientes</header
                  ><div
                    v-for="item in insightRecentItems"
                    :key="item.id"
                    class="artist-recent-item"
                    ><strong>{{ item.release?.title }}</strong
                    ><small
                      >{{ formatDisplay(item.release?.format) }} ·
                      {{ formatAddedDate(item.createdAt) }}</small
                    ></div
                  ></section
                ><section class="artist-insight-card"
                  ><header
                    ><q-icon name="public" color="amber-8" /> Países de
                    edición</header
                  ><div
                    v-for="country in insightCountries"
                    :key="country.name"
                    class="artist-country-row"
                    ><span>{{ country.name }}</span
                    ><strong>{{
                      country.count === null
                        ? "En colección"
                        : `${country.count} copias`
                    }}</strong></div
                  ><p
                    v-if="!insightCountries.length"
                    class="artist-insight-empty"
                    >Discogs no ha informado países para estas ediciones.</p
                  ></section
                ></aside
              ></section
            ><div
              v-if="
                total > 24 &&
                (route.params.artist ||
                  collectionTab === 'all' ||
                  collectionTab === 'favorites')
              "
              class="collection-pagination"
              ><q-pagination
                v-model="page"
                :max="Math.max(1, Math.ceil(total / 24))"
                color="amber-8"
                direction-links
                boundary-links /></div></div
          ><section
            v-if="isStatisticsView"
            class="collection-workspace-main statistics-workspace"
            ><CollectionStatisticsComponent
              :total-copies="metrics.totalCopies"
              :edition-count="insightEditionCount"
              :artist-count="artistGroups.length"
              :format-count="metrics.formats.length"
              :minimum="metrics.minValue"
              :median="metrics.averageValue"
              :maximum="metrics.maxValue"
              :currency="metrics.valueCurrency"
              :official-valuation="metrics.officialValuation"
              :checked-at="metrics.valuationCheckedAt"
              :investment-by-currency="metrics.investmentByCurrency"
              :valuation-history="valuationHistory" /></section
          ><CollectionSummaryPanel
            v-if="!route.params.artist"
            :format-distribution="metrics.formatDistribution"
            :country-distribution="metrics.countryDistribution"
            :recent-additions="metrics.recentAdditions" /></section
        ><q-drawer
          v-model="previewOpen"
          side="right"
          overlay
          bordered
          class="preview-drawer"
          ><div v-if="selectedItem" class="preview-content"
            ><q-btn
              flat
              round
              icon="close"
              aria-label="Cerrar vista rápida"
              @click="previewOpen = false" /><div class="preview-cover"
              ><img
                v-if="selectedItem.release?.imageUrl"
                :src="selectedItem.release.imageUrl"
                :alt="
                  selectedItem.release.title || 'Portada del release'
                " /><q-icon
                v-else
                name="album"
                size="58px"
                color="amber-8" /><q-btn
                flat
                round
                :icon="selectedItem.isFavorite ? 'favorite' : 'favorite_border'"
                :color="selectedItem.isFavorite ? 'amber-7' : 'white'"
                :aria-label="
                  selectedItem.isFavorite
                    ? 'Quitar de favoritos'
                    : 'Agregar a favoritos'
                "
                @click="toggleFavoriteFor(selectedItem)" /></div
            ><div class="eyebrow">VISTA RÁPIDA DE COPIA</div
            ><h2>{{ selectedItem.release?.title }}</h2
            ><p
              >{{ formatDisplay(selectedItem.release?.format) }} ·
              {{ selectedItem.release?.country || "—" }} ·
              {{ selectedItem.release?.year || "—" }}</p
            ><dl
              ><dt>Medio</dt><dd>{{ selectedItem.mediaCondition || "—" }}</dd
              ><dt>Portada</dt><dd>{{ selectedItem.sleeveCondition || "—" }}</dd
              ><dt>Estado</dt><dd>{{ selectedItem.status || "—" }}</dd
              ><dt>Ubicación</dt
              ><dd>{{ selectedItem.purchaseLocation || "Sin asignar" }}</dd
              ><dt>Precio</dt
              ><dd
                >{{ selectedItem.purchasePrice || "—" }}
                {{ selectedItem.purchaseCurrency || "" }}</dd
              ></dl
            ><q-btn
              color="amber-8"
              text-color="black"
              no-caps
              label="Ver ficha completa"
              @click="
                navigate(`/collection/${selectedItem.id}`)
              " /></div></q-drawer></q-page></q-page-container
  ></q-layout>
</template>
<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Dark } from "quasar";
import { useRoute } from "vue-router";
import { httpClient } from "../../../services/Api/HttpClient";
import {
  collectionNavigation,
  selectCollectionArtist
} from "./collectionNavigation";
import CollectionController, {
  type CollectionItem
} from "./CollectionController";
import CollectionSummaryPanel from "./CollectionSummaryPanel.vue";
import CollectionStatisticsComponent from "./CollectionStatisticsComponent.vue";
import CollectionItemComponent from "../CollectionItem/CollectionItemComponent.vue";
import NewCollectionItemComponent from "../CollectionItem/NewCollectionItemComponent.vue";
import { formatCategory } from "./utils/formatCategory";
import "./CollectionStyle.scss";
import "./CollectionView.scss";
import "./CollectionPreferences.scss";
const drawer = ref(true);
type CollectionTab = "artists" | "formats" | "all" | "favorites";
const collectionTab = ref<CollectionTab>("all");
const collectionTabs: { label: string; value: CollectionTab }[] = [
  { label: "Todas las piezas", value: "all" },
  { label: "Artistas", value: "artists" },
  { label: "Formatos", value: "formats" },
  { label: "Favoritos", value: "favorites" }
];
const previewOpen = ref(false);
const selectedItem = ref<CollectionItem | null>(null);
const formatDisplay = (format?: string) => formatCategory(format);
const selectedArtistFormatCount = computed(() =>
  Number(artistFormatCounts.value[formatDisplay(selectedTreeFormat.value)] || 0)
);
const emptyStateTitle = computed(() =>
  selectedTreeFormat.value && selectedArtistFormatCount.value > 0
    ? "No hay resultados con los filtros actuales"
    : selectedTreeFormat.value
      ? `Aún no hay copias de ${formatDisplay(selectedTreeFormat.value)}`
      : "No encontramos esas piezas"
);
const emptyStateMessage = computed(() =>
  selectedTreeFormat.value && selectedArtistFormatCount.value > 0
    ? `Tu colección sí tiene ${selectedArtistFormatCount.value} piezas de ${formatDisplay(selectedTreeFormat.value)}. Quita los filtros adicionales para verlas.`
    : selectedTreeFormat.value
      ? "Prueba otro formato o vuelve a todos los formatos de este artista."
      : "Prueba con otra búsqueda o quita algún filtro para seguir explorando."
);
const isLight = ref(localStorage.getItem("discora_theme") === "light");
Dark.set(!isLight.value);
const toggleTheme = () => {
  isLight.value = !isLight.value;
  Dark.set(!isLight.value);
  localStorage.setItem("discora_theme", isLight.value ? "light" : "dark");
};
const grades = ["MINT", "NM", "VG+", "VG", "G+", "G", "FAIR", "POOR"];
const gradeOptions = grades.map(value => ({
  value,
  label:
    (
      {
        MINT: "Nuevo / perfecto",
        NM: "Como nuevo",
        "VG+": "Muy buen estado",
        VG: "Buen estado",
        "G+": "Estado aceptable",
        G: "Estado regular",
        FAIR: "Mal estado",
        POOR: "Muy mal estado"
      } as Record<string, string>
    )[value] || value
}));
const statuses = ["OWNED", "FOR_SALE", "FOR_TRADE", "SOLD"];
const sealedOptions = ["SEALED", "OPENED", "RESEALED", "UNKNOWN"];
const sortOptions = [
  { label: "Últimos agregados", value: "created" },
  { label: "Más antiguos", value: "createdOldest" },
  { label: "Título A — Z", value: "title" },
  { label: "Título Z — A", value: "titleDesc" },
  { label: "Artista A — Z", value: "artist" },
  { label: "Artista Z — A", value: "artistDesc" },
  { label: "Año más reciente", value: "year" },
  { label: "Año más antiguo", value: "yearAsc" },
  { label: "Precio pagado: mayor", value: "price" },
  { label: "Precio pagado: menor", value: "priceAsc" },
  { label: "Compra más reciente", value: "purchaseDate" },
  { label: "Compra más antigua", value: "purchaseDateAsc" },
  { label: "Mejor condición del disco", value: "condition" },
  { label: "Peor condición del disco", value: "conditionDesc" }
];
const artistSortOptions = [
  { label: "Artista A — Z", value: "artistName" },
  { label: "Artista Z — A", value: "artistNameDesc" },
  { label: "Más copias", value: "copies" }
];
const decadeOptions = Array.from(
  { length: 13 },
  (_, index) => 1900 + index * 10
);
const {
  filteredItems,
  visibleItems,
  addedMonth,
  isNewAddedMonth,
  selectedTreeArtist,
  selectedTreeFormat,
  selectTreeFormat,
  clearTreeSelection,
  hasActiveFilters,
  artistGroups,
  displayedArtistGroups,
  artistItems,
  allArtistItems,
  artistReleaseCount,
  artistTotalCopies,
  artistCountryCount,
  artistDiscogsId,
  artistFormatGroups,
  artistDateGroups,
  artistCountrySummary,
  artistFormatCounts,
  artistFormatCount,
  formatAddedDate,
  artistInvestment,
  artistInvestmentCurrency,
  artistMarketValue,
  artistMarketCurrency,
  artistMarketChange,
  artistRareCount,
  formatArtistMoney,
  formatCollectionValue,
  formats,
  selectedFormat,
  selectedArtist,
  search,
  country,
  condition,
  status,
  sealed,
  favorite,
  minPrice,
  maxPrice,
  location,
  year,
  decade,
  label,
  purchaseDateFrom,
  purchaseDateTo,
  sort,
  viewMode,
  page,
  total,
  metrics,
  valuationHistory,
  loading,
  importing,
  syncProgress,
  syncMessage,
  lastSyncAt,
  error,
  navLinks,
  openCollectionSection,
  filterSelection,
  filtersDialog,
  activeFilterKeys,
  filterOptions,
  addFilter,
  removeFilter,
  conditionLabel,
  loadCollection,
  importCollection,
  toggleFavorite,
  exportVault,
  clearFilters,
  logout,
  navigate
} = CollectionController();
const showClearFilters = computed(
  () =>
    hasActiveFilters.value &&
    !(
      collectionTab.value === "favorites" &&
      !search.value &&
      selectedFormat.value === "Todos" &&
      !country.value &&
      !year.value &&
      !decade.value &&
      !label.value &&
      !condition.value &&
      !status.value &&
      !sealed.value &&
      !location.value &&
      !purchaseDateFrom.value &&
      !purchaseDateTo.value &&
      !minPrice.value &&
      !maxPrice.value
    )
);
const clearCollectionFilters = () => {
  const keepFavorites = collectionTab.value === "favorites";
  clearFilters();
  if (keepFavorites) favorite.value = true;
};
const removeFavoriteChip = () => {
  if (collectionTab.value === "favorites") selectCollectionTab("all");
  else favorite.value = false;
};
const toggleFavoriteFor = async (item: CollectionItem) => {
  const updated = await toggleFavorite(item);
  if (updated && selectedItem.value?.id === updated.id)
    selectedItem.value = updated;
};
if (collectionTab.value === "artists") sort.value = "artistName";
if (collectionTab.value === "formats") sort.value = "title";
const route = useRoute();
const isStatisticsView = computed(() => route.query.panel === "statistics");
const formatSummaryCards = computed(() => {
  const totals = new Map<string, number>();
  artistGroups.value.forEach(artist => {
    artist.formats.forEach(format => {
      const category = formatCategory(format);
      totals.set(
        category,
        (totals.get(category) || 0) +
          Number(artist.copiesByFormat?.[category] || 0)
      );
    });
  });
  return [...totals]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
});
const formatIcon = (name: string) => {
  const icons: Record<string, string> = {
    VINYL: "mdi-disc",
    CD: "mdi-album",
    CASSETTE: "mdi-cassette",
    SACD: "mdi-disc-player",
    DVD: "mdi-disc-player",
    BLU_RAY: "mdi-disc-player",
    BOX_SET: "mdi-music-box-multiple",
    OTHER: "mdi-music-note"
  };
  return icons[name.toUpperCase().replace(/[\s-]+/g, "_")] || "mdi-album";
};
const selectCollectionTab = (tab: CollectionTab) => {
  collectionTab.value = tab;
  favorite.value = tab === "favorites";
  sort.value =
    tab === "artists" ? "artistName" : tab === "formats" ? "title" : "created";
  selectedFormat.value = "Todos";
  page.value = 1;
};
const selectFormatTab = (format: string) => {
  selectedFormat.value = format;
  collectionTab.value = "all";
  favorite.value = false;
  sort.value = "created";
  page.value = 1;
};
const insightFormatCount = computed(() =>
  selectedTreeArtist.value
    ? artistFormatCount.value
    : metrics.value.formats.length
);
const insightEditionCount = computed(() =>
  selectedTreeArtist.value
    ? artistReleaseCount.value
    : artistGroups.value.reduce(
        (sum, artist) => sum + Number(artist.releasesCount || 0),
        0
      )
);
const insightCopyCount = computed(() =>
  selectedTreeArtist.value ? artistTotalCopies.value : metrics.value.totalCopies
);
const insightRecentItems = computed(() => {
  const source = selectedTreeArtist.value
    ? artistItems.value
    : visibleItems.value;
  return [...source]
    .sort((a, b) =>
      String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
    )
    .slice(0, 4);
});
const insightCountries = computed(() =>
  selectedTreeArtist.value
    ? artistCountrySummary.value
    : metrics.value.countries.map(name => ({
        name,
        count: null as number | null
      }))
);
const artistBannerImage = ref("");
const artistBannerStyle = computed(() => {
  const artist = artistGroups.value?.find(
    entry => entry.name === selectedTreeArtist.value
  );
  const image = artistBannerImage.value || artist?.imageUrl;
  return image
    ? { "--artist-banner-image": `url("${image.replaceAll('"', "%22")}")` }
    : {};
});
watch(
  [selectedTreeArtist, artistDiscogsId],
  async ([artistName, discogsId]) => {
    artistBannerImage.value = "";
    if (!artistName || !discogsId) return;
    try {
      const response = await httpClient.get<{ imageUrl: string | null }>(
        `/discogs/me/artists/${discogsId}/image`
      );
      if (selectedTreeArtist.value === artistName)
        artistBannerImage.value = response.data.imageUrl || "";
    } catch {
      // La imagen es complementaria; conserva la colección aunque Discogs no responda.
    }
  },
  { immediate: true }
);
watch(
  () => route.params.artist,
  artist => {
    if (typeof artist === "string") {
      collectionTab.value = "all";
      selectCollectionArtist(decodeURIComponent(artist));
    } else if (route.path === "/collection") {
      collectionNavigation.selectedArtist = "";
      collectionNavigation.selectedFormat = "";
    }
  },
  { immediate: true }
);
</script>

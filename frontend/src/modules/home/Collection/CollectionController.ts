import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../../../store/auth";
import { Notify } from "quasar";
import { httpClient } from "../../../services/Api/HttpClient";
import { filterCollection } from "./utils/collectionFilters";
import { formatCategory } from "./utils/formatCategory";
import {
  collectionNavigation,
  selectCollectionArtist,
  type CollectionArtistNode
} from "./collectionNavigation";

const formatQueryValue = (value: string) => {
  const category = formatCategory(value);
  const discogsNames: Record<string, string> = {
    VINYL: "Vinyl",
    CASSETTE: "Cassette",
    LASERDISC: "Laserdisc",
    "BLU-RAY": "Blu-ray"
  };
  return discogsNames[category] || category;
};

export interface CollectionArtistSummary {
  name: string;
  imageUrl?: string | null;
  copiesCount: number;
  formats: string[];
  discogsId?: number | null;
  countries?: string[];
  copiesByFormat?: Record<string, number>;
}
export interface CollectionItem {
  id: string;
  createdAt?: string;
  discogsInstanceId?: number;
  status?: string;
  sealedStatus?: string;
  isFavorite?: boolean;
  mediaCondition?: string;
  sleeveCondition?: string;
  purchasePrice?: string;
  purchaseCurrency?: string;
  purchaseLocation?: string;
  discogsRating?: number;
  release?: {
    title?: string;
    artistName?: string;
    imageUrl?: string;
    marketMedian?: string;
    marketValue?: string;
    marketCurrency?: string;
    format?: string;
    country?: string;
    year?: number;
    label?: string;
    catalogNumber?: string;
    discogsId?: number;
    artistDiscogsId?: number;
  };
}
interface ValuationHistoryPoint {
  minimum: number | null;
  median: number | null;
  maximum: number | null;
  currency: string | null;
  recordedAt: string;
}
export const conditionLabel = (code?: string) =>
  ({
    M: "Nuevo / perfecto",
    MINT: "Nuevo / perfecto",
    NM: "Como nuevo",
    "VG+": "Muy buen estado",
    VG: "Buen estado",
    "G+": "Estado aceptable",
    G: "Estado regular",
    F: "Mal estado",
    FAIR: "Mal estado",
    P: "Muy mal estado",
    POOR: "Muy mal estado"
  })[code || ""] || "Sin clasificar";
const CollectionController = () => {
  type CollectionPreferences = {
    viewMode?: "covers" | "list" | "table" | "matrix";
    country?: string;
    condition?: string;
    status?: string;
    location?: string;
    year?: string;
    decade?: string;
    label?: string;
    purchaseDateFrom?: string;
    purchaseDateTo?: string;
    activeFilterKeys?: string[];
  };
  let saved: CollectionPreferences = {};
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem("discora_collection_preferences") || "{}"
    );
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      saved = parsed as CollectionPreferences;
    } else {
      localStorage.removeItem("discora_collection_preferences");
    }
  } catch {
    localStorage.removeItem("discora_collection_preferences");
  }
  const auth = useAuthStore();
  const router = useRouter();
  const route = useRoute();
  const items = ref<CollectionItem[]>([]);
  const loading = ref(false);
  const importing = ref(false);
  const syncProgress = ref(0);
  const syncMessage = ref("");
  const lastSyncAt = ref(localStorage.getItem("discora_last_sync_at") || "");
  const error = ref("");
  const search = ref("");
  const selectedFormat = ref("Todos");
  const country = ref(saved.country || "");
  const condition = ref(saved.condition || "");
  const status = ref(saved.status || "");
  const sealed = ref("");
  const favorite = ref(false);
  const minPrice = ref("");
  const maxPrice = ref("");
  const location = ref(saved.location || "");
  const year = ref(saved.year || "");
  const decade = ref(saved.decade || "");
  const label = ref(saved.label || "");
  const purchaseDateFrom = ref(saved.purchaseDateFrom || "");
  const purchaseDateTo = ref(saved.purchaseDateTo || "");
  const sort = ref("created");
  const viewMode = ref<"covers" | "list" | "table" | "matrix">(
    saved.viewMode || "covers"
  );
  const selectedArtist = ref("Michael Jackson");
  const filtersDialog = ref(false);
  const filterSelection = ref("");
  const activeFilterKeys = ref<string[]>(saved.activeFilterKeys || []);
  const filterOptions = [
    { label: "Formato", value: "format" },
    { label: "País", value: "country" },
    { label: "Año", value: "year" },
    { label: "Década", value: "decade" },
    { label: "Sello", value: "label" },
    { label: "Medio", value: "condition" },
    { label: "Estado", value: "status" },
    { label: "Ubicación", value: "location" },
    { label: "Fecha de compra desde", value: "purchaseDateFrom" },
    { label: "Fecha de compra hasta", value: "purchaseDateTo" },
    { label: "Sellado", value: "sealed" },
    { label: "Precio mínimo", value: "minPrice" },
    { label: "Precio máximo", value: "maxPrice" },
    { label: "Favoritos", value: "favorite" }
  ];
  const addFilter = (key: string) => {
    if (key && !activeFilterKeys.value.includes(key))
      activeFilterKeys.value.push(key);
    filterSelection.value = "";
  };
  const removeFilter = (key: string) => {
    activeFilterKeys.value = activeFilterKeys.value.filter(
      item => item !== key
    );
    if (key === "format") selectedFormat.value = "Todos";
    if (key === "country") country.value = "";
    if (key === "year") year.value = "";
    if (key === "decade") decade.value = "";
    if (key === "label") label.value = "";
    if (key === "location") location.value = "";
    if (key === "purchaseDateFrom") purchaseDateFrom.value = "";
    if (key === "purchaseDateTo") purchaseDateTo.value = "";
    if (key === "condition") condition.value = "";
    if (key === "status") status.value = "";
    if (key === "sealed") sealed.value = "";
    if (key === "minPrice") minPrice.value = "";
    if (key === "maxPrice") maxPrice.value = "";
    if (key === "favorite") favorite.value = false;
  };
  const page = ref(1);
  const total = ref(0);
  const metrics = ref({
    totalCopies: 0,
    totalInvested: 0,
    investmentByCurrency: [] as Array<{ currency: string; amount: number }>,
    estimatedValue: null as number | null,
    minValue: null as number | null,
    averageValue: null as number | null,
    maxValue: null as number | null,
    valueCurrency: "COP",
    officialValuation: false,
    valuationCheckedAt: null as string | null,
    formats: [] as string[],
    countries: [] as string[],
    formatDistribution: [] as Array<{ name: string; count: number }>,
    countryDistribution: [] as Array<{ name: string; count: number }>,
    recentAdditions: [] as Array<{
      id: string;
      title: string;
      format: string;
      country: string | null;
      year: number | null;
      createdAt: string;
      location: string | null;
    }>
  });
  const valuationHistory = ref<ValuationHistoryPoint[]>([]);
  const artistGroups = computed(() => collectionNavigation.artists);
  const displayedArtistGroups = computed(() => {
    const groups = [...artistGroups.value];
    if (sort.value === "artistNameDesc")
      return groups.sort((a, b) => b.name.localeCompare(a.name, "es"));
    if (sort.value === "copies")
      return groups.sort((a, b) => b.copiesCount - a.copiesCount);
    return groups.sort((a, b) => a.name.localeCompare(b.name, "es"));
  });
  const selectedTreeArtist = computed(
    () => collectionNavigation.selectedArtist
  );
  const selectedTreeFormat = computed(
    () => collectionNavigation.selectedFormat
  );
  const selectTreeArtist = (artist: string) => {
    selectCollectionArtist(artist);
    selectedFormat.value = "Todos";
    page.value = 1;
  };
  const selectTreeFormat = (artist: string, format: string) => {
    collectionNavigation.selectedArtist = artist;
    collectionNavigation.selectedFormat = format;
    selectedFormat.value = "Todos";
    page.value = 1;
  };
  const clearTreeSelection = () => {
    collectionNavigation.selectedArtist = "";
    collectionNavigation.selectedFormat = "";
    selectedFormat.value = "Todos";
    page.value = 1;
  };
  const navLinks = [
    {
      label: "Mi colección",
      icon: "album",
      to: "/collection",
      section: "collection"
    },
    {
      label: "Estadísticas",
      icon: "insights",
      to: "/collection?panel=statistics",
      section: "statistics"
    }
  ];
  const queryParams = computed(() => ({
    page: page.value,
    limit: 24,
    search: search.value,
    // El formato seleccionado en el árbol también debe viajar al backend.
    // Así el total y la paginación corresponden a Vinyl/CD/etc., en vez de
    // filtrar solamente la página ya cargada en el navegador.
    format: selectedTreeFormat.value
      ? formatQueryValue(selectedTreeFormat.value)
      : selectedFormat.value === "Todos"
        ? ""
        : formatQueryValue(selectedFormat.value),
    country: country.value,
    condition: condition.value,
    status: status.value,
    sealed: sealed.value,
    favorite: String(favorite.value),
    minPrice: minPrice.value,
    maxPrice: maxPrice.value,
    location: location.value,
    year: year.value,
    decade: decade.value,
    label: label.value,
    purchaseDateFrom: purchaseDateFrom.value,
    purchaseDateTo: purchaseDateTo.value,
    sort: sort.value,
    artist: selectedTreeArtist.value
  }));
  const collectionQuery = useQuery({
    queryKey: computed(() => [
      "collection",
      "items",
      auth.userId,
      queryParams.value
    ]),
    // loadCollection coordinates this query; auto-fetching here duplicated its requests.
    enabled: false,
    queryFn: async ({ signal }) =>
      (
        await httpClient.get<{ data: CollectionItem[]; total: number }>(
          `/collection-items/user/${auth.userId}`,
          { params: queryParams.value, signal }
        )
      ).data,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    retry: 1
  });
  const formats = computed(() => {
    const counts = new Map<string, number>();
    items.value.forEach(item => {
      const category = formatCategory(item.release?.format);
      counts.set(category, (counts.get(category) || 0) + 1);
    });
    return [
      { name: "Todos", count: items.value.length },
      ...Array.from(counts, ([name, count]) => ({ name, count }))
    ];
  });
  const filteredItems = computed(() => {
    const result = filterCollection(items.value, {
      search: search.value,
      format: selectedTreeFormat.value || selectedFormat.value,
      country: country.value,
      condition: condition.value,
      status: status.value,
      favorite: favorite.value
    });
    return result;
  });
  const visibleItems = computed(() =>
    filteredItems.value.filter(
      item =>
        (!selectedTreeArtist.value ||
          item.release?.artistName?.trim().toLowerCase() ===
            selectedTreeArtist.value.trim().toLowerCase()) &&
        (!selectedTreeFormat.value ||
          formatCategory(item.release?.format) ===
            formatCategory(selectedTreeFormat.value))
    )
  );
  const artistItems = computed(() =>
    filteredItems.value.filter(
      item =>
        item.release?.artistName?.trim().toLowerCase() ===
        selectedTreeArtist.value.trim().toLowerCase()
    )
  );
  const allArtistItems = computed(() =>
    items.value.filter(
      item =>
        item.release?.artistName?.trim().toLowerCase() ===
        selectedTreeArtist.value.trim().toLowerCase()
    )
  );
  const artistNode = computed(() =>
    artistGroups.value.find(artist => artist.name === selectedTreeArtist.value)
  );
  const artistTotalCopies = computed(
    () => artistNode.value?.copiesCount ?? allArtistItems.value.length
  );
  const artistReleaseCount = computed(
    () =>
      artistNode.value?.releasesCount ??
      new Set(
        allArtistItems.value.map(item => item.release?.title).filter(Boolean)
      ).size
  );
  const artistCountryCount = computed(
    () =>
      artistNode.value?.countries?.filter(Boolean).length ??
      new Set(
        allArtistItems.value.map(item => item.release?.country).filter(Boolean)
      ).size
  );
  const artistFormatGroups = computed(() => {
    const grouped = new Map<string, CollectionItem[]>();
    allArtistItems.value.forEach(item => {
      const format = formatCategory(item.release?.format);
      const group = grouped.get(format) || [];
      group.push(item);
      grouped.set(format, group);
    });
    return [...grouped.entries()].map(([format, groupItems]) => ({
      format,
      items: groupItems
    }));
  });
  const artistInvestment = computed(
    () =>
      artistNode.value?.totalInvested ??
      allArtistItems.value.reduce(
        (total, item) => total + Number(item.purchasePrice || 0),
        0
      )
  );
  const artistInvestmentCurrency = computed(
    () =>
      artistNode.value?.investmentCurrency ||
      allArtistItems.value.find(item => item.purchaseCurrency)
        ?.purchaseCurrency ||
      "COP"
  );
  const artistMarketValue = computed(
    () => artistNode.value?.discogsMarketValue ?? null
  );
  const artistMarketCurrency = computed(
    () => artistNode.value?.marketCurrency || null
  );
  const artistMarketChange = computed(() =>
    artistMarketValue.value === null
      ? "Sin valoraciones de mercado Discogs"
      : `Mediana de mercado · ${artistMarketCurrency.value || "moneda Discogs"}`
  );
  const artistRareCount = computed(
    () =>
      artistItems.value.filter(
        item => item.discogsRating && item.discogsRating >= 4
      ).length
  );
  const artistDiscogsId = computed(
    () =>
      artistNode.value?.discogsId ||
      allArtistItems.value.find(item => item.release?.artistDiscogsId)?.release
        ?.artistDiscogsId ||
      null
  );
  const artistFormatCounts = computed(() => {
    const counts: Record<string, number> = {};
    Object.entries(artistNode.value?.copiesByFormat || {}).forEach(
      ([format, count]) => {
        const category = formatCategory(format);
        counts[category] = (counts[category] || 0) + Number(count);
      }
    );
    if (!Object.keys(counts).length)
      artistFormatGroups.value.forEach(({ format, items: formatItems }) => {
        counts[formatCategory(format)] = formatItems.length;
      });
    return counts;
  });
  const artistFormatCount = computed(
    () =>
      Object.keys(artistFormatCounts.value).filter(
        format => Number(artistFormatCounts.value[format]) > 0
      ).length
  );
  const artistCountrySummary = computed(
    () =>
      artistNode.value?.countries?.filter(Boolean).map(name => ({
        name,
        count: allArtistItems.value.filter(
          item => item.release?.country === name
        ).length
      })) || []
  );
  const formatArtistMoney = (
    amount: number,
    currency = artistInvestmentCurrency.value
  ) =>
    new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency,
      maximumFractionDigits: 0
    }).format(amount);
  const formatAddedDate = (date?: string) =>
    date
      ? new Intl.DateTimeFormat("es-CO", {
          day: "numeric",
          month: "short",
          year: "numeric"
        }).format(new Date(date))
      : "Fecha no disponible";
  const addedMonthKey = (item: CollectionItem) =>
    item.createdAt
      ? new Date(item.createdAt).toISOString().slice(0, 7)
      : "unknown";
  const addedMonth = (item: CollectionItem) =>
    item.createdAt
      ? new Intl.DateTimeFormat("es-CO", {
          month: "long",
          year: "numeric"
        }).format(new Date(item.createdAt))
      : "Fecha de incorporación desconocida";
  const artistDateGroups = computed(() => {
    const grouped = new Map<string, CollectionItem[]>();
    [...allArtistItems.value]
      .sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
      )
      .forEach(item => {
        const key = addedMonthKey(item);
        grouped.set(key, [...(grouped.get(key) || []), item]);
      });
    return [...grouped.entries()].map(([key, groupItems]) => ({
      key,
      label: addedMonth(groupItems[0]!),
      items: groupItems
    }));
  });
  const isNewAddedMonth = (item: CollectionItem, index: number) =>
    index === 0 ||
    addedMonthKey(item) !== addedMonthKey(visibleItems.value[index - 1]!);
  const hasActiveFilters = computed(() =>
    Boolean(
      search.value ||
      selectedFormat.value !== "Todos" ||
      country.value ||
      condition.value ||
      status.value ||
      sealed.value ||
      favorite.value ||
      minPrice.value ||
      maxPrice.value ||
      location.value ||
      year.value ||
      decade.value ||
      label.value ||
      purchaseDateFrom.value ||
      purchaseDateTo.value
    )
  );
  const formatCollectionValue = (value: number | null) =>
    value == null
      ? "—"
      : new Intl.NumberFormat(undefined, {
          style: "currency",
          currency: metrics.value.valueCurrency || "COP",
          maximumFractionDigits: 0
        }).format(value);
  let collectionMetadataLoaded = false;
  const loadCollection = async (refreshMetadata = false) => {
    if (!auth.userId) return;
    loading.value = true;
    error.value = "";
    try {
      const collectionRequest = collectionQuery.refetch();
      if (!refreshMetadata && collectionMetadataLoaded) {
        const collection = await collectionRequest;
        items.value = collection.data?.data ?? [];
        total.value = collection.data?.total ?? 0;
        return;
      }
      const [
        collection,
        summary,
        artists,
        discogsValue,
        valuationHistoryResponse
      ] = await Promise.all([
        collectionRequest,
        httpClient.get<typeof metrics.value>(
          `/collection-items/user/${auth.userId}/summary`
        ),
        httpClient.get<CollectionArtistNode[]>(
          `/collection-items/user/${auth.userId}/artists`
        ),
        httpClient
          .get<{
            minimum: number | null;
            median: number | null;
            maximum: number | null;
            currency: string | null;
          }>("/discogs/me/value")
          .catch(() => null),
        httpClient
          .get<ValuationHistoryPoint[]>("/discogs/me/value/history")
          .catch(() => null)
      ]);
      if (valuationHistoryResponse)
        valuationHistory.value = valuationHistoryResponse.data;
      items.value = collection.data?.data ?? [];
      total.value = collection.data?.total ?? 0;
      metrics.value = {
        ...summary.data,
        minValue: discogsValue?.data.minimum ?? summary.data.minValue,
        averageValue: discogsValue?.data.median ?? summary.data.averageValue,
        maxValue: discogsValue?.data.maximum ?? summary.data.maxValue,
        valueCurrency:
          discogsValue?.data.currency || summary.data.valueCurrency || "COP",
        officialValuation: Boolean(discogsValue),
        valuationCheckedAt: discogsValue ? new Date().toISOString() : null
      };
      collectionNavigation.artists = artists.data.map(artist => {
        const copiesByFormat: Record<string, number> = {};
        Object.entries(artist.copiesByFormat || {}).forEach(
          ([format, count]) => {
            const category = formatCategory(format);
            copiesByFormat[category] =
              (copiesByFormat[category] || 0) + Number(count);
          }
        );
        const sourceFormats = Array.isArray(artist.formats)
          ? artist.formats
          : String(artist.formats || "")
              .replace(/^\{|\}$/g, "")
              .split(",")
              .map(format => format.trim())
              .filter(Boolean);
        const formats = [
          ...new Set(sourceFormats.map(format => formatCategory(format)))
        ].filter(format => Number(copiesByFormat[format] ?? 0) > 0);
        return {
          ...artist,
          formats,
          formatsCount: formats.length,
          copiesByFormat,
          countries: artist.countries || []
        };
      });
      collectionMetadataLoaded = true;
    } catch {
      error.value = "No se pudo cargar la colección.";
    } finally {
      loading.value = false;
    }
  };
  const importCollection = async () => {
    if (!auth.userId) return;
    importing.value = true;
    syncProgress.value = 8;
    syncMessage.value = "Conectando con Discogs…";
    error.value = "";
    try {
      syncProgress.value = 12;
      syncMessage.value = "Importando el listado y las portadas de Discogs…";
      await httpClient.post("/discogs/me/import");
      syncMessage.value = "Completando fichas de ediciones desde Discogs…";
      let details = await httpClient.post<{
        processed: number;
        remaining: number;
      }>("/discogs/me/sync-details");
      let processed = details.data.processed;
      const totalDetails = processed + details.data.remaining;
      while (details.data.remaining > 0) {
        const ratio = totalDetails ? processed / totalDetails : 1;
        syncProgress.value = Math.min(94, 15 + Math.round(ratio * 78));
        syncMessage.value = `Detalles Discogs: ${processed} de ${totalDetails} ediciones`;
        details = await httpClient.post<{
          processed: number;
          remaining: number;
        }>("/discogs/me/sync-details");
        processed += details.data.processed;
      }
      syncProgress.value = 96;
      syncMessage.value = "Actualizando tu colección…";
      await loadCollection(true);
      syncProgress.value = 100;
      syncMessage.value = "Sincronización completada";
      lastSyncAt.value = new Date().toISOString();
      localStorage.setItem("discora_last_sync_at", lastSyncAt.value);
      Notify.create({
        type: "positive",
        message: "Colección sincronizada con Discogs",
        caption: `${lastSyncAt.value ? new Date(lastSyncAt.value).toLocaleString() : ""}`,
        position: "top-right"
      });
    } catch (caught: unknown) {
      const responseMessage = (
        caught as { response?: { data?: { message?: string } } }
      ).response?.data?.message;
      const message = responseMessage || "No se pudo importar desde Discogs.";
      const isRateLimited = /429/.test(message);
      error.value = message;
      Notify.create({
        type: "negative",
        message: isRateLimited
          ? "Discogs está limitando las solicitudes"
          : "No se pudo sincronizar con Discogs",
        caption: isRateLimited
          ? "Espera unos minutos y vuelve a intentarlo."
          : message,
        position: "top-right",
        timeout: 7000
      });
      syncMessage.value = "La sincronización falló";
    } finally {
      window.setTimeout(() => {
        if (!importing.value) syncProgress.value = 0;
      }, 1800);
      importing.value = false;
    }
  };
  let syncWorker: Worker | undefined;
  const startAutomaticSync = () => {
    if (!auth.userId || syncWorker) return;

    syncWorker = new Worker(
      new URL("./automaticSync.worker.ts", import.meta.url),
      {
        type: "module"
      }
    );
    syncWorker.postMessage({ type: "start" });
    syncWorker.addEventListener(
      "message",
      (
        event: MessageEvent<{
          type: "success" | "error";
          status?: number;
          message?: string;
        }>
      ) => {
        if (event.data.type === "success") {
          lastSyncAt.value = new Date().toISOString();
          localStorage.setItem("discora_last_sync_at", lastSyncAt.value);
          // Refresh the UI silently; automatic sync never displays success notices or progress.
          void loadCollection(true);
          return;
        }

        const message =
          event.data.message || "No se pudo sincronizar con Discogs.";
        error.value = message;
        Notify.create({
          type: "negative",
          message:
            event.data.status === 429
              ? "Discogs está limitando las solicitudes"
              : "No se pudo sincronizar con Discogs",
          caption:
            event.data.status === 429
              ? "Se reintentará automáticamente más tarde."
              : message,
          position: "top-right",
          timeout: 7000
        });
      }
    );
    syncWorker.addEventListener("error", () => {
      syncWorker?.terminate();
      syncWorker = undefined;
    });
  };
  const stopAutomaticSync = () => {
    syncWorker?.postMessage({ type: "stop" });
    syncWorker?.terminate();
    syncWorker = undefined;
  };
  const toggleFavorite = async (
    item: CollectionItem
  ): Promise<CollectionItem | null> => {
    try {
      const response = await httpClient.patch<CollectionItem>(
        `/collection-items/${item.id}`,
        { isFavorite: !item.isFavorite }
      );
      const refreshed = await collectionQuery.refetch();
      items.value = refreshed.data?.data ?? [];
      total.value = refreshed.data?.total ?? 0;
      Notify.create({
        type: "positive",
        message: response.data.isFavorite
          ? "Agregado a favoritos"
          : "Eliminado de favoritos",
        position: "top-right",
        timeout: 1800
      });
      return response.data;
    } catch (caught: unknown) {
      const message = (caught as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      Notify.create({
        type: "negative",
        message: "No se pudo actualizar el favorito",
        caption: message || "Comprueba tu conexión e inténtalo de nuevo.",
        position: "top-right"
      });
      return null;
    }
  };
  const exportVault = () => {
    const headers = [
      "Título",
      "Formato",
      "País",
      "Año",
      "Sello",
      "Catálogo",
      "Condición medio",
      "Condición portada",
      "Estado",
      "Ubicación",
      "Precio",
      "Moneda"
    ];
    const rows = filteredItems.value.map(item => [
      item.release?.title,
      item.release?.format,
      item.release?.country,
      item.release?.year,
      item.release?.label,
      item.release?.catalogNumber,
      item.mediaCondition,
      item.sleeveCondition,
      item.status,
      item.purchaseLocation,
      item.purchasePrice,
      item.purchaseCurrency
    ]);
    const csv = [headers, ...rows]
      .map(row =>
        row
          .map(value => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `discora-vault-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const clearFilters = () => {
    search.value = "";
    selectedFormat.value = "Todos";
    country.value = "";
    condition.value = "";
    status.value = "";
    sealed.value = "";
    favorite.value = false;
    minPrice.value = "";
    maxPrice.value = "";
    location.value = "";
    year.value = "";
    decade.value = "";
    label.value = "";
    purchaseDateFrom.value = "";
    purchaseDateTo.value = "";
    sort.value = "created";
    collectionNavigation.selectedFormat = "";
    page.value = 1;
    activeFilterKeys.value = [];
    filterSelection.value = "";
  };
  const logout = () => {
    auth.clear();
    void router.replace("/login");
  };
  const navigate = (path: string) => {
    const copyRoute = /^\/collection\/([\w-]+)$/.exec(path);
    const destination =
      path === "/collection/new"
        ? { path: "/collection", query: { mode: "new" } }
        : copyRoute
          ? { path: "/collection", query: { copy: copyRoute[1] } }
          : path;
    if (router.currentRoute.value.fullPath !== path)
      void router.push(destination);
  };
  const openCollectionSection = (section: string) => {
    const query = section === "statistics" ? { panel: "statistics" } : {};
    const current = router.currentRoute.value;
    if (current.path !== "/collection" || current.query.panel !== query.panel) {
      void router.push({ path: "/collection", query });
    }
  };
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  watch(
    [
      search,
      selectedFormat,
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
      selectedTreeArtist,
      selectedTreeFormat
    ],
    () => {
      page.value = 1;
      localStorage.setItem(
        "discora_collection_preferences",
        JSON.stringify({
          viewMode: viewMode.value,
          country: country.value,
          condition: condition.value,
          status: status.value,
          location: location.value,
          year: year.value,
          decade: decade.value,
          label: label.value,
          purchaseDateFrom: purchaseDateFrom.value,
          purchaseDateTo: purchaseDateTo.value,
          activeFilterKeys: activeFilterKeys.value
        })
      );
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => void loadCollection(), 350);
    }
  );
  watch(viewMode, value =>
    localStorage.setItem(
      "discora_collection_preferences",
      JSON.stringify({
        viewMode: value,
        country: country.value,
        condition: condition.value,
        status: status.value,
        location: location.value,
        year: year.value,
        decade: decade.value,
        label: label.value,
        purchaseDateFrom: purchaseDateFrom.value,
        purchaseDateTo: purchaseDateTo.value,
        activeFilterKeys: activeFilterKeys.value
      })
    )
  );
  watch(page, () => void loadCollection());
  watch(
    () => route.query.panel,
    panel => {
      if (panel === "statistics") void loadCollection(true);
    }
  );
  watch(
    () => route.query.copy,
    (copy, previousCopy) => {
      if (copy !== previousCopy) void loadCollection(true);
    }
  );
  onMounted(() => {
    void loadCollection(true);
    startAutomaticSync();
  });
  onUnmounted(stopAutomaticSync);
  return {
    filteredItems,
    visibleItems,
    addedMonth,
    isNewAddedMonth,
    selectedTreeArtist,
    selectedTreeFormat,
    selectTreeArtist,
    selectTreeFormat,
    clearTreeSelection,
    artistGroups,
    displayedArtistGroups,
    artistItems,
    allArtistItems,
    artistReleaseCount,
    artistTotalCopies,
    artistCountryCount,
    artistFormatGroups,
    artistDateGroups,
    artistCountrySummary,
    artistFormatCounts,
    artistFormatCount,
    artistInvestment,
    artistInvestmentCurrency,
    artistMarketValue,
    artistMarketCurrency,
    artistMarketChange,
    artistRareCount,
    artistDiscogsId,
    formatArtistMoney,
    formatAddedDate,
    hasActiveFilters,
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
    filtersDialog,
    filterSelection,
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
    navigate,
    openCollectionSection
  };
};
export default CollectionController;

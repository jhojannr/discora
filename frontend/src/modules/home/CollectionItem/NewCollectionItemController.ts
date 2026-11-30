import { computed, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { httpClient } from "../../../services/Api/HttpClient";
import type { CollectionItemDetail } from "./CollectionItemController";
type Release = CollectionItemDetail["release"] & { id: string };
const NewCollectionItemController = () => {
  const router = useRouter();
  const releases = ref<Release[]>([]);
  const loading = ref(false);
  const saving = ref(false);
  const error = ref("");
  const search = ref("");
  const form = reactive({
    releaseId: "",
    mediaCondition: "VG+",
    sleeveCondition: "VG+",
    purchasePrice: "",
    purchaseCurrency: "COP",
    purchaseDate: "",
    purchaseLocation: "",
    status: "OWNED",
    notes: ""
  });
  const filteredReleases = computed(() =>
    releases.value.filter(release =>
      `${release.title} ${release.country || ""} ${release.catalogNumber || ""}`
        .toLowerCase()
        .includes(search.value.toLowerCase())
    )
  );
  const loadReleases = async () => {
    loading.value = true;
    try {
      releases.value = (await httpClient.get<Release[]>("/releases")).data;
    } catch {
      error.value = "No se pudieron cargar las ediciones.";
    } finally {
      loading.value = false;
    }
  };
  const save = async () => {
    if (!form.releaseId) {
      error.value = "Selecciona una edición antes de guardar.";
      return;
    }
    saving.value = true;
    error.value = "";
    try {
      const created = await httpClient.post<{ id: string }>(
        "/collection-items",
        {
          ...form,
          purchasePrice: form.purchasePrice
            ? Number(form.purchasePrice)
            : undefined
        }
      );
      await router.replace({
        path: "/collection",
        query: { copy: created.data.id }
      });
    } catch {
      error.value = "No se pudo guardar la copia. Verifica tu sesión.";
    } finally {
      saving.value = false;
    }
  };
  return {
    releases,
    filteredReleases,
    loading,
    saving,
    error,
    search,
    form,
    loadReleases,
    save,
    goBack: () => router.push("/collection")
  };
};
export default NewCollectionItemController;

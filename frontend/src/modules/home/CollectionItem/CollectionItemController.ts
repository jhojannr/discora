import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { httpClient } from "../../../services/Api/HttpClient";

export interface CollectionItemDetail {
  id: string;
  mediaCondition: string;
  sleeveCondition: string;
  purchasePrice?: string | null;
  shippingCost?: string | null;
  taxes?: string | null;
  customsFees?: string | null;
  additionalCosts?: string | null;
  currentValue?: string | null;
  purchaseCurrency: string;
  valueCurrency?: string;
  purchaseDate?: string | null;
  purchaseLocation?: string | null;
  notes?: string | null;
  status: string;
  discogsInstanceId?: number | null;
  release: {
    title: string;
    country?: string | null;
    year?: number | null;
    format: string;
    label?: string | null;
    catalogNumber?: string | null;
    discogsId: number;
    uri?: string | null;
    imageUrl?: string | null;
  };
}

const CollectionItemController = () => {
  const route = useRoute();
  const router = useRouter();
  const item = ref<CollectionItemDetail | null>(null);
  const loading = ref(false);
  const error = ref("");
  const grades = ["MINT", "NM", "VG+", "VG", "G+", "G", "FAIR", "POOR"];
  const statuses = ["OWNED", "FOR_SALE", "FOR_TRADE", "SOLD"];
  const editing = ref(false);
  const saving = ref(false);
  const deleting = ref(false);
  const form = reactive({
    mediaCondition: "",
    sleeveCondition: "",
    purchasePrice: "",
    shippingCost: "",
    taxes: "",
    customsFees: "",
    additionalCosts: "",
    currentValue: "",
    purchaseCurrency: "COP",
    valueCurrency: "COP",
    purchaseDate: "",
    purchaseLocation: "",
    status: "",
    notes: ""
  });
  const totalAcquisition = computed(() =>
    [
      item.value?.purchasePrice,
      item.value?.shippingCost,
      item.value?.taxes,
      item.value?.customsFees,
      item.value?.additionalCosts
    ].reduce((sum, value) => sum + Number(value || 0), 0)
  );
  const estimatedVariation = computed(() => {
    const paid = totalAcquisition.value;
    const current = Number(item.value?.currentValue || 0);
    return paid > 0 ? ((current - paid) / paid) * 100 : 0;
  });
  const loadItem = async () => {
    loading.value = true;
    error.value = "";
    try {
      item.value = (
        await httpClient.get<CollectionItemDetail>(
          `/collection-items/${String(route.query.copy ?? "")}`
        )
      ).data;
      Object.assign(form, {
        mediaCondition: item.value.mediaCondition,
        sleeveCondition: item.value.sleeveCondition,
        purchasePrice: item.value.purchasePrice || "",
        shippingCost: item.value.shippingCost || "",
        taxes: item.value.taxes || "",
        customsFees: item.value.customsFees || "",
        additionalCosts: item.value.additionalCosts || "",
        currentValue: item.value.currentValue || "",
        purchaseCurrency: item.value.purchaseCurrency,
        valueCurrency: item.value.valueCurrency || item.value.purchaseCurrency,
        purchaseDate: item.value.purchaseDate || "",
        purchaseLocation: item.value.purchaseLocation || "",
        status: item.value.status,
        notes: item.value.notes || ""
      });
    } catch {
      error.value = "No se pudo cargar la ficha de esta copia.";
    } finally {
      loading.value = false;
    }
  };
  const openEditor = () => {
    editing.value = true;
  };
  const itemId = () => String(route.query.copy ?? "");
  const saveItem = async () => {
    saving.value = true;
    error.value = "";
    try {
      const numeric = (value: string) => (value ? Number(value) : undefined);
      item.value = (
        await httpClient.patch<CollectionItemDetail>(
          `/collection-items/${itemId()}`,
          {
            ...form,
            purchasePrice: numeric(form.purchasePrice),
            shippingCost: numeric(form.shippingCost),
            taxes: numeric(form.taxes),
            customsFees: numeric(form.customsFees),
            additionalCosts: numeric(form.additionalCosts),
            currentValue: numeric(form.currentValue)
          }
        )
      ).data;
      editing.value = false;
    } catch {
      error.value = "No se pudieron guardar los cambios de la copia.";
    } finally {
      saving.value = false;
    }
  };
  const deleteItem = async () => {
    if (!window.confirm("¿Eliminar esta copia de tu colección?")) return;
    deleting.value = true;
    try {
      await httpClient.delete(`/collection-items/${itemId()}`);
      await goBack();
    } catch {
      error.value = "No se pudo eliminar la copia.";
    } finally {
      deleting.value = false;
    }
  };
  const goBack = () => router.push("/collection");
  return {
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
  };
};
export default CollectionItemController;

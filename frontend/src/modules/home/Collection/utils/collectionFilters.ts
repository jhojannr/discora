import { formatCategory } from "./formatCategory";

export interface FilterableCollectionItem {
  id?: string;
  isFavorite?: boolean;
  mediaCondition?: string;
  sleeveCondition?: string;
  status?: string;
  sealedStatus?: string;
  purchasePrice?: string;
  purchaseCurrency?: string;
  purchaseLocation?: string;
  release?: {
    title?: string;
    format?: string;
    country?: string;
    year?: number;
    label?: string;
    catalogNumber?: string;
    artistName?: string;
    imageUrl?: string;
    marketValue?: string;
    marketCurrency?: string;
  };
}
export interface CollectionFilterState {
  search?: string;
  format?: string;
  country?: string;
  condition?: string;
  status?: string;
  favorite?: boolean;
}
export function filterCollection<T extends FilterableCollectionItem>(
  items: T[],
  filters: CollectionFilterState
): T[] {
  const search = (filters.search ?? "").trim().toLowerCase();
  return items.filter(item => {
    const haystack = JSON.stringify(item).toLowerCase();
    return (
      (!search || haystack.includes(search)) &&
      (!filters.format ||
        filters.format === "Todos" ||
        formatCategory(item.release?.format) ===
          formatCategory(filters.format)) &&
      (!filters.country || item.release?.country === filters.country) &&
      (!filters.condition || item.mediaCondition === filters.condition) &&
      (!filters.status || item.status === filters.status) &&
      (!filters.favorite || item.isFavorite === true)
    );
  });
}

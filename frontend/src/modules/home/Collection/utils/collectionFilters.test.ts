import { describe, expect, it } from "vitest";
import { filterCollection } from "./collectionFilters";

const items = [
  {
    isFavorite: true,
    release: { title: "Thriller", format: "VINYL", country: "Japan" },
    mediaCondition: "NM",
    status: "OWNED"
  },
  {
    isFavorite: false,
    release: { title: "Bad", format: "CD", country: "USA" },
    mediaCondition: "VG+",
    status: "FOR_SALE"
  }
];

describe("collection filters and views", () => {
  it("filters by search and format", () =>
    expect(
      filterCollection(items, { search: "thriller", format: "VINYL" })
    ).toHaveLength(1));
  it("filters favorites only", () =>
    expect(filterCollection(items, { favorite: true })).toEqual([items[0]]));
  it("returns every piece when filters are clear", () =>
    expect(filterCollection(items, {})).toHaveLength(2));
});

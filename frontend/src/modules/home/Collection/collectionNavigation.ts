import { reactive } from "vue";

export interface CollectionArtistNode {
  name: string;
  imageUrl?: string | null;
  bannerUrl?: string | null;
  copiesCount: number;
  releasesCount?: number;
  formatsCount?: number;
  formats: string[];
  discogsId?: number | null;
  countries?: string[];
  copiesByFormat?: Record<string, number>;
  totalInvested?: number;
  investmentCurrency?: string;
  discogsMarketValue?: number | null;
  marketCurrency?: string | null;
}

export const collectionNavigation = reactive({
  artists: [] as CollectionArtistNode[],
  selectedArtist: "",
  selectedFormat: "",
  artistPage: false
});

export const selectCollectionArtist = (artist: string) => {
  collectionNavigation.selectedArtist = artist;
  collectionNavigation.selectedFormat = "";
  collectionNavigation.artistPage = true;
};

export const clearCollectionSelection = () => {
  collectionNavigation.selectedArtist = "";
  collectionNavigation.selectedFormat = "";
  collectionNavigation.artistPage = false;
};

export const selectCollectionFormat = (artist: string, format: string) => {
  collectionNavigation.selectedArtist = artist;
  collectionNavigation.selectedFormat =
    collectionNavigation.selectedFormat === format ? "" : format;
};

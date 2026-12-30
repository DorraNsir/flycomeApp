import { z } from 'zod';

/** Same keys as the hardware faults, so that a fault leads to its part. */
export const PART_LABELS = {
  SCREEN: 'Écrans LCD',
  BATTERY: 'Batteries',
  CHARGING: 'Connecteurs de charge',
  CAMERA: 'Caméras',
  AUDIO: 'Haut-parleurs et micros',
  BACK_GLASS: 'Vitres arrière',
  BUTTONS: 'Boutons',
} as const;
export type PartCategory = keyof typeof PART_LABELS;
export const PART_CATEGORIES = Object.keys(PART_LABELS) as PartCategory[];

export interface DeviceModel {
  id: string;
  brand: string;
  name: string;
}

/** A model with at least one part in the catalogue. */
export interface CatalogModel extends DeviceModel {
  /** Number of parts of any kind. */
  offers: number;
  screens: number;
  /** Lowest screen price, in millimes. Null without a screen. */
  screensFrom: number | null;
}

export interface PartOffer {
  id: string;
  reference: string;
  category: PartCategory;
  quality: string | null;
  /** Null when the part never has a frame. */
  hasFrame: boolean | null;
  color: string | null;
  price: number;
  /** Stock of the shop of the repairer. The shop still confirms every order by hand (RG-01). */
  inStock: boolean;
  /** Other models that take the same part. */
  compatible: DeviceModel[];
}

export interface CatalogModelDetail extends DeviceModel {
  offers: PartOffer[];
}

export interface Accessory {
  id: string;
  reference: string;
  name: string;
  brand: string | null;
  family: string | null;
  connector: string | null;
  color: string | null;
  price: number;
  inStock: boolean;
}

export const ACCESSORY_SORTS = ['name', 'priceAsc', 'priceDesc'] as const;
export type AccessorySort = (typeof ACCESSORY_SORTS)[number];
export const ACCESSORY_SORT_LABELS: Record<AccessorySort, string> = {
  name: 'Nom',
  priceAsc: 'Prix croissant',
  priceDesc: 'Prix décroissant',
};

const choice = z.string().max(100).optional();
export const accessoryQuerySchema = z.object({
  brand: choice,
  family: choice,
  connector: choice,
  sort: z.enum(ACCESSORY_SORTS).default('name'),
  /** `nextPage` of the previous page. */
  page: z.coerce.number().int().min(0).max(10_000).default(0),
});
export type AccessoryQuery = z.output<typeof accessoryQuerySchema>;

export interface AccessoryPage {
  items: Accessory[];
  nextPage: number | null;
}

/** Values that exist in the catalogue, for the filters. */
export interface AccessoryFilters {
  brands: string[];
  families: string[];
  connectors: string[];
}

export const missingModelSchema = z.object({ query: z.string().trim().min(3).max(60) });
export type MissingModelRequest = z.output<typeof missingModelSchema>;

import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type AccessoryFilters,
  type AccessoryPage,
  type AccessoryQuery,
  type AccessorySort,
  type CatalogModel,
  type CatalogModelDetail,
  compareModels,
  normalizeModel,
  PART_CATEGORIES,
  type PartCategory,
} from '@flycome/shared';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const PAGE_SIZE = 30;

const ACCESSORIES = { category: 'ACCESSORY', isActive: true } satisfies Prisma.ProductWhereInput;

const ORDERS: Record<AccessorySort, Prisma.ProductOrderByWithRelationInput[]> = {
  // The reference keeps the same order from one page to the next.
  name: [{ name: 'asc' }, { reference: 'asc' }],
  priceAsc: [{ price: 'asc' }, { reference: 'asc' }],
  priceDesc: [{ price: 'desc' }, { reference: 'asc' }],
};

const modelSelect = { id: true, brand: true, name: true } satisfies Prisma.DeviceModelSelect;

/** Finds whether a shop has a product, without giving the quantity. */
const stockIn = (boutiqueId: string) => ({
  where: { boutiqueId, quantity: { gt: 0 } },
  select: { boutiqueId: true },
});

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  /** Every model that has parts. Short enough for the app to search in it while typing. */
  async models(): Promise<CatalogModel[]> {
    const models = await this.prisma.$queryRaw<CatalogModel[]>`
      SELECT m."id", m."brand", m."name",
        COUNT(*)::int AS "offers",
        COUNT(*) FILTER (WHERE p."category" = 'SCREEN')::int AS "screens",
        MIN(p."price") FILTER (WHERE p."category" = 'SCREEN') AS "screensFrom"
      FROM "DeviceModel" m
      JOIN "ProductModel" pm ON pm."modelId" = m."id"
      JOIN "Product" p ON p."id" = pm."productId" AND p."isActive"
      GROUP BY m."id"`;
    return models.sort(compareModels);
  }

  async model(id: string, boutiqueId: string): Promise<CatalogModelDetail> {
    const model = await this.prisma.deviceModel.findUnique({
      where: { id },
      select: {
        ...modelSelect,
        products: {
          where: { product: { isActive: true } },
          orderBy: [{ product: { price: 'asc' } }, { product: { reference: 'asc' } }],
          select: {
            product: {
              select: {
                id: true,
                reference: true,
                category: true,
                quality: true,
                hasFrame: true,
                color: true,
                price: true,
                stocks: stockIn(boutiqueId),
                models: {
                  where: { modelId: { not: id } },
                  select: { model: { select: modelSelect } },
                },
              },
            },
          },
        },
      },
    });
    if (!model) throw new NotFoundException('Modèle introuvable');

    const { products, ...device } = model;
    return {
      ...device,
      offers: products
        .filter(({ product }) => isPart(product.category))
        .map(({ product: { stocks, models, category, ...offer } }) => ({
          ...offer,
          category: category as PartCategory,
          inStock: stocks.length > 0,
          compatible: models.map((link) => link.model).sort(compareModels),
        })),
    };
  }

  async accessories(
    { brand, family, connector, sort, page }: AccessoryQuery,
    boutiqueId: string,
  ): Promise<AccessoryPage> {
    const rows = await this.prisma.product.findMany({
      where: { ...ACCESSORIES, brand, family, connector },
      select: {
        id: true,
        reference: true,
        name: true,
        brand: true,
        family: true,
        connector: true,
        color: true,
        price: true,
        stocks: stockIn(boutiqueId),
      },
      orderBy: ORDERS[sort],
      skip: page * PAGE_SIZE,
      // One more than the page, to know whether there is a next one.
      take: PAGE_SIZE + 1,
    });
    return {
      items: rows.slice(0, PAGE_SIZE).map(({ stocks, name, ...row }) => ({
        ...row,
        name: name ?? row.reference,
        inStock: stocks.length > 0,
      })),
      nextPage: rows.length > PAGE_SIZE ? page + 1 : null,
    };
  }

  async accessoryFilters(): Promise<AccessoryFilters> {
    const values = async (field: 'brand' | 'family' | 'connector') => {
      const rows = await this.prisma.product.findMany({
        where: { ...ACCESSORIES, [field]: { not: null } },
        distinct: [field],
        select: { brand: true, family: true, connector: true },
      });
      return rows.flatMap((row) => row[field] ?? []).sort((a, b) => a.localeCompare(b, 'fr'));
    };
    const [brands, families, connectors] = await Promise.all([
      values('brand'),
      values('family'),
      values('connector'),
    ]);
    return { brands, families, connectors };
  }

  /** Kept once per repairer, however often they search for it (REP-30). */
  async reportMissing(repairerId: string, typed: string): Promise<void> {
    const query = normalizeModel(typed);
    if (query === '') return;
    await this.prisma.missingModel.upsert({
      where: { repairerId_query: { repairerId, query } },
      create: { repairerId, query, typed },
      update: { typed },
    });
  }
}

const isPart = (category: string) => (PART_CATEGORIES as string[]).includes(category);

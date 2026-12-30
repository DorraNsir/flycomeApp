// Replaces the catalogue with the content of a CSV file (see docs/DEVELOPMENT.md):
//   pnpm catalog:import catalog/demo.csv
import { readFile } from 'node:fs/promises';

import { NestFactory } from '@nestjs/core';

import { AppModule } from '../app.module.js';
import { type CatalogRow, readCatalog } from '../catalog/catalog-file.js';
import { PrismaService } from '../prisma/prisma.service.js';

const SHOWN_ERRORS = 20;

const path = process.argv[2];
if (!path) {
  console.error('Usage: pnpm catalog:import <file.csv>');
  process.exit(1);
}
const content = await readFile(path, 'utf8').catch(() => {
  console.error(`Cannot read ${path}. Give a path from apps/api, or a full path.`);
  process.exit(1);
});

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
try {
  const prisma = app.get(PrismaService);
  const boutiques = await prisma.boutique.findMany({ select: { id: true } });
  const { rows, errors } = readCatalog(
    content,
    boutiques.map(({ id }) => id),
  );
  if (errors.length > 0) {
    console.error(errors.slice(0, SHOWN_ERRORS).join('\n'));
    console.error(`${errors.length} error(s). Nothing was imported.`);
    process.exitCode = 1;
  } else {
    const hidden = await save(prisma, rows);
    console.log(`${rows.length} products imported, ${hidden} no longer in the file and hidden.`);
  }
} finally {
  await app.close();
}

/** All or nothing. Gives the number of products that are hidden from now on. */
function save(prisma: PrismaService, rows: CatalogRow[]): Promise<number> {
  return prisma.$transaction(
    async (tx) => {
      const key = (model: { brand: string; name: string }) => `${model.brand} ${model.name}`;
      const models = new Map(rows.flatMap((row) => row.models).map((model) => [key(model), model]));
      const modelIds = new Map<string, string>();
      for (const model of models.values()) {
        const { id } = await tx.deviceModel.upsert({
          where: { brand_name: model },
          create: model,
          update: {},
        });
        modelIds.set(key(model), id);
      }

      const links: { productId: string; modelId: string }[] = [];
      const stocks: { productId: string; boutiqueId: string; quantity: number }[] = [];
      for (const { models: rowModels, stock, ...product } of rows) {
        const { id: productId } = await tx.product.upsert({
          where: { reference: product.reference },
          create: product,
          update: { ...product, isActive: true },
          select: { id: true },
        });
        for (const name of new Set(rowModels.map(key))) {
          const modelId = modelIds.get(name);
          if (modelId) links.push({ productId, modelId });
        }
        for (const [boutiqueId, quantity] of Object.entries(stock)) {
          stocks.push({ productId, boutiqueId, quantity });
        }
      }
      await tx.productModel.deleteMany();
      await tx.productModel.createMany({ data: links });
      await tx.stock.deleteMany();
      await tx.stock.createMany({ data: stocks });

      const references = rows.map((row) => row.reference);
      const { count } = await tx.product.updateMany({
        where: { isActive: true, reference: { notIn: references } },
        data: { isActive: false },
      });
      return count;
    },
    { timeout: 120_000 },
  );
}

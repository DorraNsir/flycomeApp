import { parseMoney } from '@flycome/shared';
import { parse } from 'csv-parse/sync';

import type { ProductCategory } from '../generated/prisma/client.js';

/** Values of the `type` column. */
const TYPES: Record<string, ProductCategory> = {
  ecran: 'SCREEN',
  batterie: 'BATTERY',
  charge: 'CHARGING',
  camera: 'CAMERA',
  son: 'AUDIO',
  vitre: 'BACK_GLASS',
  bouton: 'BUTTONS',
  accessoire: 'ACCESSORY',
};
const FRAMES: Record<string, boolean | null> = { oui: true, non: false, '': null };

const COLUMNS = [
  'reference',
  'type',
  'nom',
  'qualite',
  'chassis',
  'couleur',
  'prix',
  'modeles',
  'marque',
  'famille',
  'connectique',
];

export interface CatalogRow {
  reference: string;
  category: ProductCategory;
  name: string | null;
  quality: string | null;
  hasFrame: boolean | null;
  color: string | null;
  price: number;
  brand: string | null;
  family: string | null;
  connector: string | null;
  models: { brand: string; name: string }[];
  /** Quantity per shop id. */
  stock: Record<string, number>;
}

/** Reads the whole file and lists every mistake, so that nothing is imported by half. */
export function readCatalog(content: string, boutiqueIds: string[]) {
  const [header = ''] = content.split(/\r?\n/, 1);
  // Excel writes ";" with French settings, where the comma is used in prices.
  const lines: Record<string, string>[] = parse(content, {
    bom: true,
    columns: (names: string[]) => names.map((name) => name.trim().toLowerCase()),
    delimiter: header.includes(';') ? ';' : ',',
    skip_empty_lines: true,
    skip_records_with_empty_values: true,
    trim: true,
  });
  const first = lines[0] ?? {};
  const missing = [...COLUMNS, ...boutiqueIds].filter((column) => !(column in first));
  if (missing.length > 0) {
    return { rows: [], errors: [`Empty file or missing columns: ${missing.join(', ')}`] };
  }

  const errors: string[] = [];
  const references = new Set<string>();
  const rows = lines.map((line, index): CatalogRow => {
    const get = (column: string) => line[column] ?? '';
    const fail = (message: string) =>
      errors.push(`Product ${index + 1} (${get('reference') || 'no reference'}): ${message}`);

    const reference = get('reference');
    if (!reference) fail('the reference is empty');
    else if (references.has(reference)) fail('the reference is used twice');
    references.add(reference);

    const category = TYPES[get('type').toLowerCase()];
    if (!category) fail(`unknown type "${get('type')}"`);

    const price = parseMoney(get('prix'));
    if (!price || price > 100_000_000) fail(`invalid price "${get('prix')}"`);

    const hasFrame = FRAMES[get('chassis').toLowerCase()];
    if (hasFrame === undefined) fail('chassis must be "oui", "non" or empty');

    const models = get('modeles')
      .split('|')
      .map((model) => model.trim().replace(/\s+/g, ' '))
      .filter((model) => model !== '')
      .map((model) => {
        const [brand = '', ...name] = model.split(' ');
        if (name.length === 0) fail(`"${model}" must be a brand followed by a model`);
        return { brand, name: name.join(' ') };
      });
    if (category === 'ACCESSORY' && !get('nom')) fail('an accessory needs a name');
    if (category && category !== 'ACCESSORY' && models.length === 0) fail('a part needs a model');

    const stock = Object.fromEntries(
      boutiqueIds.map((id) => {
        const text = get(id) || '0';
        if (!/^\d{1,6}$/.test(text)) fail(`invalid stock "${text}" for ${id}`);
        return [id, Number(text)];
      }),
    );
    return {
      reference,
      category: category ?? 'ACCESSORY',
      name: get('nom') || null,
      quality: get('qualite') || null,
      hasFrame: hasFrame ?? null,
      color: get('couleur') || null,
      price: price ?? 0,
      brand: get('marque') || null,
      family: get('famille') || null,
      connector: get('connectique') || null,
      models,
      stock,
    };
  });
  return { rows, errors };
}

import type { DeviceModel } from './catalog.js';

/** Words before the part of a name that identifies the model: "Galaxy" in "Galaxy A12". */
const FAMILIES = new Set('galaxy iphone redmi poco reno hot smart spark camon pop nova'.split(' '));
/** Usual short forms that are not the beginning of the word. */
const ALIASES: Record<string, string[]> = {
  samsung: ['sm'],
  huawei: ['hw'],
  xiaomi: ['mi'],
  redmi: ['r'],
};
/** One letter would be ambiguous: "a12" is a Galaxy, not an "A(pple) 12". */
const MIN_PREFIX = 2;

/** "iPh 8+" -> "iph8plus" */
export function normalizeModel(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\+/g, 'plus')
    .replace(/[^a-z0-9]/g, '');
}

/** What can be left of the query once the brand and the family, even shortened, are removed. */
function remainders(query: string, words: string[]): string[] {
  const [word, ...next] = words;
  if (word === undefined) return [query];
  const found = remainders(query, next);
  for (let length = MIN_PREFIX; length <= word.length; length++) {
    if (!query.startsWith(word.slice(0, length))) break;
    found.push(...remainders(query.slice(length), next));
  }
  for (const alias of ALIASES[word] ?? []) {
    if (query.startsWith(alias)) found.push(...remainders(query.slice(alias.length), next));
  }
  return found;
}

function match(query: string, { brand, name }: DeviceModel): 'exact' | 'start' | null {
  const words = name.split(' ');
  const hasFamily = words.length > 1 && FAMILIES.has(normalizeModel(words[0] ?? ''));
  const prefixes = [brand, ...(hasFamily ? words.slice(0, 1) : [])].map(normalizeModel);
  const code = normalizeModel(words.slice(hasFamily ? 1 : 0).join(''));
  // "rn9" for "Redmi Note 9".
  const codes = [code, code.replace(/^note/, 'n')];

  const rests = remainders(query, prefixes);
  if (rests.some((rest) => codes.includes(rest))) return 'exact';
  return rests.some((rest) => codes.some((each) => each.startsWith(rest))) ? 'start' : null;
}

/**
 * Finds models from the abbreviations used by repairers: opa17, saa12, red9, iph 8+ (REP-25).
 * Models that match exactly are shown alone (RG-09), otherwise those that start the same way.
 */
export function searchModels<Model extends DeviceModel>(models: Model[], typed: string): Model[] {
  const query = normalizeModel(typed);
  if (query.length < 2) return [];
  const matches = models.map((model) => ({ model, kind: match(query, model) }));
  const exact = matches.filter(({ kind }) => kind === 'exact');
  return (exact.length > 0 ? exact : matches.filter(({ kind }) => kind === 'start')).map(
    ({ model }) => model,
  );
}

/** Natural order: A5s, A9, A12. */
export function compareModels(a: DeviceModel, b: DeviceModel): number {
  const compare = (x: string, y: string) => x.localeCompare(y, 'fr', { numeric: true });
  return compare(a.brand, b.brand) || compare(a.name, b.name);
}

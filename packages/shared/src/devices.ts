const numbered = (prefix: string, models: string) =>
  models.split(' ').map((model) => `${prefix}${model}`);

/** Models suggested in the repair form. Any other brand or model can be typed. */
export const DEVICE_MODELS: Record<string, string[]> = {
  Samsung: [
    ...numbered('Galaxy ', 'A02s A03 A03s A04 A04s A05 A05s A06 A10 A10s A11 A12 A13 A14 A15 A16'),
    ...numbered('Galaxy ', 'A20 A20s A21s A22 A23 A24 A25 A26 A30 A30s A31 A32 A33 A34 A35 A36'),
    ...numbered('Galaxy ', 'A50 A51 A52 A52s A53 A54 A55 A56 A70 A71 A72 A73'),
    ...numbered('Galaxy ', 'S8 S9 S10 S20 S21 S22 S23 S24 S25'),
    ...[
      'S20 FE',
      'S21 FE',
      'S22 Ultra',
      'S23 Ultra',
      'S24 Ultra',
      'S25 Ultra',
      'Note 10',
      'Note 20',
    ].map((model) => `Galaxy ${model}`),
  ],
  Apple: [
    ...['6', '6s', '7', '7 Plus', '8', '8 Plus', 'X', 'XR', 'XS', 'XS Max', 'SE 2020', 'SE 2022'],
    ...['11', '11 Pro', '11 Pro Max', '12', '12 mini', '12 Pro', '12 Pro Max'],
    ...['13', '13 mini', '13 Pro', '13 Pro Max', '14', '14 Plus', '14 Pro', '14 Pro Max'],
    ...['15', '15 Plus', '15 Pro', '15 Pro Max', '16', '16 Plus', '16 Pro', '16 Pro Max'],
  ].map((model) => `iPhone ${model}`),
  Xiaomi: [
    ...['9', '9A', '9C', '10', '10A', '10C', '12', '12C', '13', '13C', '14C', 'A1', 'A2', 'A3'].map(
      (model) => `Redmi ${model}`,
    ),
    ...[
      '8',
      '8 Pro',
      '9',
      '9S',
      '9 Pro',
      '10',
      '10S',
      '10 Pro',
      '11',
      '11 Pro',
      '12',
      '12 Pro',
    ].map((model) => `Redmi Note ${model}`),
    ...['13', '13 Pro', '14', '14 Pro'].map((model) => `Redmi Note ${model}`),
    ...['X3', 'X3 Pro', 'X4 Pro', 'X5', 'X5 Pro', 'X6', 'M4 Pro', 'F3'].map((m) => `Poco ${m}`),
  ],
  Oppo: [
    ...numbered('', 'A5s A9 A12 A15 A15s A16 A17 A18 A31 A38 A53 A54 A57 A58 A60 A74 A78 A98'),
    ...['4', '5', '6', '7', '8', '8T', '10', '11', '12'].map((model) => `Reno ${model}`),
  ],
  Realme: numbered(
    '',
    'C3 C11 C21 C21Y C25 C25s C30 C31 C33 C35 C51 C53 C55 C61 C67 7 8 9 10 11 12',
  ),
  Infinix: [
    ...['8', '9', '10', '11', '12', '20', '30', '30i', '40', '40i', '50'].map((m) => `Hot ${m}`),
    ...['5', '6', '7', '8', '9'].map((model) => `Smart ${model}`),
    ...['10', '11', '12', '30', '40'].map((model) => `Note ${model}`),
  ],
  Tecno: [
    ...['7', '8', '10', '20', '30'].map((model) => `Spark ${model}`),
    ...['17', '18', '19', '20', '30'].map((model) => `Camon ${model}`),
    ...['5', '6', '7', '8'].map((model) => `Pop ${model}`),
  ],
  Huawei: [
    ...['5T', '7i', '8i', '9', '10', 'Y60', 'Y70', 'Y90'].map((model) => `Nova ${model}`),
    ...['Y5 2019', 'Y6 2019', 'Y7 2019', 'Y9 2019', 'Y6p', 'Y7p', 'Y9 Prime', 'Y9s'],
    ...['P20 Lite', 'P30', 'P30 Lite', 'P30 Pro', 'P40 Lite', 'P Smart 2019'],
  ],
  Honor: [
    ...numbered('', 'X5 X6 X6a X7 X7a X7b X8 X8a X8b X9 X9a X9b'),
    ...['8X', '10 Lite', '70', '90', '90 Lite', '200'],
  ],
  Vivo: numbered('', 'Y02 Y03 Y11 Y12 Y15 Y16 Y17 Y20 Y21 Y22 Y27 Y33s Y35 Y36 V21 V23 V25 V29'),
};

export const DEVICE_BRANDS = Object.keys(DEVICE_MODELS);

/** Models of a brand that contain what is typed, ignoring case and spaces. */
export function suggestModels(brand: string, typed: string, limit = 8): string[] {
  const normalize = (text: string) => text.toLowerCase().replace(/\s/g, '');
  const query = normalize(typed);
  return (DEVICE_MODELS[brand] ?? [])
    .filter((model) => normalize(model).includes(query))
    .slice(0, limit);
}

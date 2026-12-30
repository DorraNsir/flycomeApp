import type {
  CartItem,
  CartItemStatus,
  OrderDetail,
  OrderProduct,
  OrderSummary,
  PartCategory,
  RepairLink,
  ShopCustomer,
} from '@flycome/shared';
import { compareModels } from '@flycome/shared';

import type { Prisma } from '../generated/prisma/client.js';

export const orderReference = (number: number) => `C-${String(number).padStart(4, '0')}`;

const PART_NAMES: Record<PartCategory, string> = {
  SCREEN: 'Écran LCD',
  BATTERY: 'Batterie',
  CHARGING: 'Connecteur de charge',
  CAMERA: 'Caméra',
  AUDIO: 'Haut-parleur / micro',
  BACK_GLASS: 'Vitre arrière',
  BUTTONS: 'Boutons',
};

export const productSelect = {
  id: true,
  reference: true,
  category: true,
  name: true,
  quality: true,
  hasFrame: true,
  color: true,
  price: true,
  isActive: true,
  models: { select: { model: { select: { id: true, brand: true, name: true } } } },
} satisfies Prisma.ProductSelect;

export const repairSelect = {
  id: true,
  number: true,
  brand: true,
  model: true,
  client: { select: { firstName: true, lastName: true } },
} satisfies Prisma.RepairSelect;

export const cartSelect = {
  id: true,
  quantity: true,
  status: true,
  reservedUntil: true,
  product: { select: productSelect },
  repair: { select: repairSelect },
} satisfies Prisma.CartItemSelect;

export const summarySelect = {
  id: true,
  number: true,
  status: true,
  paymentMode: true,
  deliveryMode: true,
  total: true,
  createdAt: true,
  items: { select: { quantity: true } },
} satisfies Prisma.OrderSelect;

export const detailSelect = {
  ...summarySelect,
  address: true,
  validatedAt: true,
  items: {
    select: {
      id: true,
      label: true,
      models: true,
      reference: true,
      quantity: true,
      unitPrice: true,
      ticket: true,
      repair: { select: repairSelect },
    },
    orderBy: [{ ticket: 'asc' }, { label: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.OrderSelect;

export const customerSelect = {
  firstName: true,
  lastName: true,
  shopName: true,
  whatsapp: true,
  boutique: { select: { id: true, name: true } },
} satisfies Prisma.RepairerSelect;

type ProductRow = Prisma.ProductGetPayload<{ select: typeof productSelect }>;
type RepairRow = Prisma.RepairGetPayload<{ select: typeof repairSelect }>;
type CartRow = Prisma.CartItemGetPayload<{ select: typeof cartSelect }>;
type SummaryRow = Prisma.OrderGetPayload<{ select: typeof summarySelect }>;
type DetailRow = Prisma.OrderGetPayload<{ select: typeof detailSelect }>;
type CustomerRow = Prisma.RepairerGetPayload<{ select: typeof customerSelect }>;

export function toProduct(row: ProductRow): OrderProduct {
  const frame = row.hasFrame === null ? null : row.hasFrame ? 'avec châssis' : 'sans châssis';
  const label =
    row.category === 'ACCESSORY'
      ? [row.name ?? row.reference, row.color]
      : [PART_NAMES[row.category], row.quality, frame, row.color];
  return {
    id: row.id,
    reference: row.reference,
    label: label.filter(Boolean).join(' '),
    models: row.models
      .map(({ model }) => model)
      .sort(compareModels)
      .map(({ brand, name }) => `${brand} ${name}`)
      .join(', '),
    price: row.price,
  };
}

export function toRepairLink(row: RepairRow): RepairLink {
  return {
    id: row.id,
    reference: `R-${String(row.number).padStart(4, '0')}`,
    client: `${row.client.firstName} ${row.client.lastName}`,
    device: `${row.brand} ${row.model}`,
  };
}

function cartStatus({ status, reservedUntil, product }: CartRow): CartItemStatus {
  // Removed from the catalogue since it was added.
  if (!product.isActive) return 'UNAVAILABLE';
  if (status !== 'AVAILABLE') return status;
  return reservedUntil && reservedUntil > new Date() ? 'AVAILABLE' : 'EXPIRED';
}

export function toCartItem(row: CartRow): CartItem {
  const status = cartStatus(row);
  return {
    id: row.id,
    product: toProduct(row.product),
    quantity: row.quantity,
    status,
    reservedUntil: status === 'AVAILABLE' ? (row.reservedUntil?.toISOString() ?? null) : null,
    repair: row.repair && toRepairLink(row.repair),
  };
}

export function toOrderSummary(row: SummaryRow): OrderSummary {
  return {
    id: row.id,
    reference: orderReference(row.number),
    status: row.status,
    paymentMode: row.paymentMode,
    deliveryMode: row.deliveryMode,
    total: row.total,
    pieces: row.items.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toOrderDetail(row: DetailRow): OrderDetail {
  return {
    ...toOrderSummary(row),
    items: row.items.map((item) => ({ ...item, repair: item.repair && toRepairLink(item.repair) })),
    tickets: Math.max(...row.items.map((item) => item.ticket)),
    address: row.address,
    validatedAt: row.validatedAt?.toISOString() ?? null,
  };
}

export function toCustomer({ firstName, lastName, ...row }: CustomerRow): ShopCustomer {
  return { name: `${firstName} ${lastName}`, ...row };
}

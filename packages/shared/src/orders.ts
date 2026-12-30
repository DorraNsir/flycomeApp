import { z } from 'zod';

import type { Boutique } from './auth.js';
import { amountSchema, MILLIMES_PER_DINAR } from './money.js';

/** How long a part confirmed by the shop is kept for the repairer (RG-01). */
export const RESERVATION_HOURS = 2;
export const MAX_QUANTITY = 100;

/** `EXPIRED` is a confirmed part whose reservation is over. */
export type CartItemStatus = 'CHECKING' | 'AVAILABLE' | 'UNAVAILABLE' | 'EXPIRED';
export const CART_STATUS_LABELS: Record<CartItemStatus, string> = {
  CHECKING: 'En vérification',
  AVAILABLE: 'Disponible',
  UNAVAILABLE: 'Non disponible',
  EXPIRED: 'Réservation expirée',
};

/** The repair a part is bought for. */
export interface RepairLink {
  id: string;
  reference: string;
  client: string;
  device: string;
}

export interface OrderProduct {
  id: string;
  reference: string;
  /** Full name, e.g. "Écran LCD Star-X Premium avec châssis Noir". */
  label: string;
  /** Models that take the part. Empty for accessories. */
  models: string;
  price: number;
}

export interface CartItem {
  id: string;
  product: OrderProduct;
  quantity: number;
  status: CartItemStatus;
  /** Only when available. */
  reservedUntil: string | null;
  /** Null for the stock of the repairer. */
  repair: RepairLink | null;
}

export interface Cart {
  items: CartItem[];
}

/** What the repairer chooses from before adding a part (REP-32). */
export interface CartOptions {
  product: OrderProduct;
  /** Open repairs. Those of a model that takes the part come first. */
  repairs: (RepairLink & { matches: boolean })[];
}

const id = z.string().min(1).max(100);
const quantity = z
  .number('Quantité invalide')
  .int('Quantité invalide')
  .min(1, 'Quantité invalide')
  .max(MAX_QUANTITY, `${MAX_QUANTITY} pièces maximum par ligne`);

export const addToCartSchema = z.object({
  items: z
    .array(z.object({ productId: id, quantity, repairId: id.nullable() }))
    .min(1)
    .max(50),
});
export type AddToCartRequest = z.output<typeof addToCartSchema>;

export const updateCartItemSchema = z.object({ quantity, repairId: id.nullable() });
export type UpdateCartItemRequest = z.output<typeof updateCartItemSchema>;

export const PAYMENT_MODES = ['CASH', 'CREDIT'] as const;
export type OrderPaymentMode = (typeof PAYMENT_MODES)[number];
export const PAYMENT_MODE_LABELS: Record<OrderPaymentMode, string> = {
  CASH: 'Comptant',
  CREDIT: 'Sur mon compte',
};

export const DELIVERY_MODES = ['COURIER', 'COMPANY'] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];
export const DELIVERY_MODE_LABELS: Record<DeliveryMode, string> = {
  COURIER: 'Livreur Flycom',
  COMPANY: 'Société de livraison',
};

export const ORDER_STATUSES = ['PENDING', 'VALIDATED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'En attente',
  VALIDATED: 'Validée',
};

/** `itemIds` and `expectedTotal` are what the repairer saw when confirming. */
export const createOrderSchema = z.object({
  itemIds: z.array(id).min(1).max(100),
  expectedTotal: amountSchema,
  paymentMode: z.enum(PAYMENT_MODES),
  deliveryMode: z.enum(DELIVERY_MODES),
  splitTickets: z.boolean(),
});
export type CreateOrderRequest = z.output<typeof createOrderSchema>;

export interface OrderSummary {
  id: string;
  /** e.g. C-0001 */
  reference: string;
  status: OrderStatus;
  paymentMode: OrderPaymentMode;
  deliveryMode: DeliveryMode;
  total: number;
  /** Number of pieces. */
  pieces: number;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  label: string;
  models: string;
  reference: string;
  quantity: number;
  unitPrice: number;
  /** From 1. */
  ticket: number;
  repair: RepairLink | null;
}

export interface OrderDetail extends OrderSummary {
  items: OrderItem[];
  tickets: number;
  address: string;
  validatedAt: string | null;
}

export interface OrderPage<Item = OrderSummary> {
  items: Item[];
  nextCursor: number | null;
}

/** The repairer, as shown to the shop. */
export interface ShopCustomer {
  name: string;
  shopName: string;
  whatsapp: string;
  boutique: Boutique;
}

export interface ShopOrderSummary extends OrderSummary {
  customer: ShopCustomer;
}
export interface ShopOrderDetail extends OrderDetail {
  customer: ShopCustomer;
}

/** A part to look for in the shop (BOU-03). */
export interface AvailabilityCheck {
  id: string;
  product: OrderProduct;
  quantity: number;
  requestedAt: string;
  /** Known stock of the shop. */
  stock: number;
  /** Pieces already kept for other requests. */
  reserved: number;
  customer: ShopCustomer;
}

/** `quantity` is the one on the screen of the shop. */
export const answerCheckSchema = z.object({ available: z.boolean(), quantity });
export type AnswerCheckRequest = z.output<typeof answerCheckSchema>;

export interface ShopSummary {
  boutiques: (Boutique & { checks: number; orders: number })[];
}

export const shopScopeSchema = z.object({ boutiqueId: id.optional() });
export type ShopScope = z.output<typeof shopScopeSchema>;

const cursor = z.coerce.number().int().positive().optional();
export const orderListQuerySchema = z.object({ cursor });
export type OrderListQuery = z.output<typeof orderListQuerySchema>;
export const shopOrderListQuerySchema = shopScopeSchema.extend({
  status: z.enum(ORDER_STATUSES),
  cursor,
});
export type ShopOrderListQuery = z.output<typeof shopOrderListQuerySchema>;

/** An order above this amount can be split, and each ticket stays below it (RG-03). */
export const TICKET_LIMIT = 1000 * MILLIMES_PER_DINAR;

/**
 * Spreads the pieces over as few tickets as it can. Null when the order is not above the limit,
 * or when one piece alone reaches it.
 */
export function splitIntoTickets(
  lines: { id: string; price: number; quantity: number }[],
): { id: string; quantity: number }[][] | null {
  const total = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  if (total <= TICKET_LIMIT || lines.some((line) => line.price >= TICKET_LIMIT)) return null;

  const tickets: { total: number; pieces: Map<string, number> }[] = [];
  for (const line of [...lines].sort((a, b) => b.price - a.price)) {
    for (let piece = 0; piece < line.quantity; piece++) {
      let ticket = tickets.find((each) => each.total + line.price < TICKET_LIMIT);
      if (!ticket) {
        ticket = { total: 0, pieces: new Map() };
        tickets.push(ticket);
      }
      ticket.total += line.price;
      ticket.pieces.set(line.id, (ticket.pieces.get(line.id) ?? 0) + 1);
    }
  }
  return tickets.map(({ pieces }) =>
    [...pieces].map(([key, count]) => ({ id: key, quantity: count })),
  );
}

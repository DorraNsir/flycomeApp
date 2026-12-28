import { computeQuote, type RepairDetail, type RepairListItem } from '@flycome/shared';

import type { Prisma } from '../generated/prisma/client.js';

export const clientSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
} satisfies Prisma.ClientSelect;

export const listInclude = {
  client: { select: clientSelect },
  parts: { select: { price: true } },
  payments: { select: { amount: true } },
} satisfies Prisma.RepairInclude;

export const detailInclude = {
  client: { select: clientSelect },
  parts: { select: { id: true, fault: true, price: true } },
  payments: {
    select: { id: true, amount: true, method: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  },
  events: {
    select: { id: true, status: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.RepairInclude;

type ListRow = Prisma.RepairGetPayload<{ include: typeof listInclude }>;
type DetailRow = Prisma.RepairGetPayload<{ include: typeof detailInclude }>;

export function toListItem(row: ListRow): RepairListItem {
  return {
    id: row.id,
    reference: `R-${String(row.number).padStart(4, '0')}`,
    status: row.status,
    client: row.client,
    brand: row.brand,
    model: row.model,
    faultType: row.faultType,
    faults: row.faults,
    quote: computeQuote(row),
    paid: row.payments.reduce((sum, payment) => sum + payment.amount, 0),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toDetail(row: DetailRow): RepairDetail {
  return {
    ...toListItem(row),
    note: row.note,
    laborPrice: row.laborPrice,
    // In the order the faults were ticked.
    parts: row.parts.sort((a, b) => row.faults.indexOf(a.fault) - row.faults.indexOf(b.fault)),
    payments: row.payments.map((payment) => ({
      ...payment,
      createdAt: payment.createdAt.toISOString(),
    })),
    events: row.events.map((event) => ({ ...event, createdAt: event.createdAt.toISOString() })),
  };
}

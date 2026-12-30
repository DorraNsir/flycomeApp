import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type CreateOrderRequest,
  type OrderDetail,
  type OrderListQuery,
  type OrderPage,
  splitIntoTickets,
} from '@flycome/shared';

import { CreditService, lockRepairer } from '../credit/credit.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  cartSelect,
  detailSelect,
  summarySelect,
  toCartItem,
  toOrderDetail,
  toOrderSummary,
} from './order-mapper.js';

const PAGE_SIZE = 30;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly credit: CreditService,
  ) {}

  /** Orders the confirmed lines of the cart (REP-37). The others stay in it. */
  async create(repairerId: string, request: CreateOrderRequest): Promise<OrderDetail> {
    const itemIds = [...new Set(request.itemIds)];
    const id = await this.prisma.$transaction(async (tx) => {
      await lockRepairer(tx, repairerId);
      const rows = await tx.cartItem.findMany({
        where: { repairerId, id: { in: itemIds } },
        select: { ...cartSelect, repairId: true },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      const lines = rows.map((row) => ({ ...toCartItem(row), repairId: row.repairId }));
      const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
      const isReady = lines.every((line) => line.status === 'AVAILABLE');
      if (lines.length !== itemIds.length || !isReady || total !== request.expectedTotal) {
        throw new ConflictException(
          'Votre panier a changé entre-temps. Vérifiez-le avant de commander.',
        );
      }

      const tickets = request.splitTickets
        ? splitIntoTickets(
            lines.map(({ id: lineId, product, quantity }) => ({
              id: lineId,
              price: product.price,
              quantity,
            })),
          )
        : [lines.map(({ id: lineId, quantity }) => ({ id: lineId, quantity }))];
      if (!tickets) {
        throw new BadRequestException('Cette commande ne peut pas être découpée en tickets');
      }

      const { boutiqueId, address } = await tx.repairer.findUniqueOrThrow({
        where: { id: repairerId },
        select: { boutiqueId: true, address: true },
      });
      const items = tickets.flatMap((pieces, index) =>
        pieces.map(({ id: lineId, quantity }) => {
          const line = lines.find((each) => each.id === lineId);
          if (!line) throw new Error(`Unknown line ${lineId}`);
          return {
            productId: line.product.id,
            repairId: line.repairId,
            label: line.product.label,
            models: line.product.models,
            reference: line.product.reference,
            unitPrice: line.product.price,
            quantity,
            ticket: index + 1,
          };
        }),
      );
      const { paymentMode, deliveryMode } = request;
      const order = await tx.order.create({
        data: {
          repairerId,
          boutiqueId,
          address,
          paymentMode,
          deliveryMode,
          total,
          items: { create: items },
        },
        select: { id: true, total: true },
      });
      if (paymentMode === 'CREDIT') await this.credit.chargeOrder(tx, repairerId, order);

      await takeFromStock(tx, boutiqueId, lines);
      await tx.cartItem.deleteMany({ where: { repairerId, id: { in: itemIds } } });
      return order.id;
    });
    return this.get(repairerId, id);
  }

  async list(repairerId: string, { cursor }: OrderListQuery): Promise<OrderPage> {
    const rows = await this.prisma.order.findMany({
      where: { repairerId, number: cursor === undefined ? undefined : { lt: cursor } },
      select: summarySelect,
      orderBy: { number: 'desc' },
      // One more than the page, to know whether there is a next one.
      take: PAGE_SIZE + 1,
    });
    const page = rows.slice(0, PAGE_SIZE);
    return {
      items: page.map(toOrderSummary),
      nextCursor: rows.length > PAGE_SIZE ? (page.at(-1)?.number ?? null) : null,
    };
  }

  async get(repairerId: string, id: string): Promise<OrderDetail> {
    const row = await this.prisma.order.findFirst({
      where: { id, repairerId },
      select: detailSelect,
    });
    if (!row) throw new NotFoundException('Commande introuvable');
    return toOrderDetail(row);
  }
}

/** The stock is only indicative, so it stops at zero instead of blocking a confirmed order. */
async function takeFromStock(
  tx: Prisma.TransactionClient,
  boutiqueId: string,
  lines: { product: { id: string }; quantity: number }[],
): Promise<void> {
  // Always in the same order, so that two orders cannot block each other.
  const sorted = [...lines].sort((a, b) => (a.product.id < b.product.id ? -1 : 1));
  for (const { product, quantity } of sorted) {
    await tx.$executeRaw`
      UPDATE "Stock" SET "quantity" = GREATEST("quantity" - ${quantity}, 0)
      WHERE "productId" = ${product.id} AND "boutiqueId" = ${boutiqueId}`;
  }
}

import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  type AnswerCheckRequest,
  type AvailabilityCheck,
  type OrderPage,
  RESERVATION_HOURS,
  type ShopOrderDetail,
  type ShopOrderListQuery,
  type ShopOrderSummary,
  type ShopSummary,
  type StaffAccount,
} from '@flycome/shared';

import {
  customerSelect,
  detailSelect,
  productSelect,
  summarySelect,
  toCustomer,
  toOrderDetail,
  toOrderSummary,
  toProduct,
} from '../orders/order-mapper.js';
import { PrismaService } from '../prisma/prisma.service.js';

const PAGE_SIZE = 30;
const MAX_CHECKS = 100;

/**
 * The shop a person works on. The admin of a shop only ever sees their own, whatever they ask for.
 * Undefined means every shop.
 */
const scope = (staff: StaffAccount, boutiqueId?: string) =>
  staff.role === 'SUPER_ADMIN' ? boutiqueId : (staff.boutique?.id ?? '');

/** Availability and orders, for the staff of the shops (BOU-03, BOU-04). */
@Injectable()
export class ShopService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(staff: StaffAccount): Promise<ShopSummary> {
    const id = scope(staff);
    const [boutiques, checks, orders] = await Promise.all([
      this.prisma.boutique.findMany({
        where: { id },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.$queryRaw<{ boutiqueId: string; count: number }[]>`
        SELECT r."boutiqueId", COUNT(*)::int AS "count"
        FROM "CartItem" c JOIN "Repairer" r ON r."id" = c."repairerId"
        WHERE c."status" = 'CHECKING' AND r."status" = 'ACTIVE'
        GROUP BY r."boutiqueId"`,
      this.prisma.order.groupBy({
        by: ['boutiqueId'],
        where: { boutiqueId: id, status: 'PENDING' },
        _count: { _all: true },
      }),
    ]);
    return {
      boutiques: boutiques.map((boutique) => ({
        ...boutique,
        checks: checks.find((row) => row.boutiqueId === boutique.id)?.count ?? 0,
        orders: orders.find((row) => row.boutiqueId === boutique.id)?._count._all ?? 0,
      })),
    };
  }

  /** Oldest first. */
  async checks(staff: StaffAccount, boutiqueId?: string): Promise<AvailabilityCheck[]> {
    const rows = await this.prisma.cartItem.findMany({
      where: {
        status: 'CHECKING',
        repairer: { status: 'ACTIVE', boutiqueId: scope(staff, boutiqueId) },
      },
      select: {
        id: true,
        quantity: true,
        requestedAt: true,
        product: { select: productSelect },
        repairer: { select: customerSelect },
      },
      orderBy: [{ requestedAt: 'asc' }, { id: 'asc' }],
      take: MAX_CHECKS,
    });
    const productIds = rows.map((row) => row.product.id);
    const [stocks, reservations] = await Promise.all([
      this.prisma.stock.findMany({ where: { productId: { in: productIds } } }),
      this.prisma.cartItem.findMany({
        where: {
          productId: { in: productIds },
          status: 'AVAILABLE',
          reservedUntil: { gt: new Date() },
        },
        select: {
          productId: true,
          quantity: true,
          repairer: { select: { boutiqueId: true } },
        },
      }),
    ]);

    return rows.map(({ product, repairer, requestedAt, ...row }) => {
      const shop = repairer.boutique.id;
      return {
        ...row,
        product: toProduct(product),
        requestedAt: requestedAt.toISOString(),
        customer: toCustomer(repairer),
        stock:
          stocks.find((each) => each.productId === product.id && each.boutiqueId === shop)
            ?.quantity ?? 0,
        reserved: reservations
          .filter((each) => each.productId === product.id && each.repairer.boutiqueId === shop)
          .reduce((sum, each) => sum + each.quantity, 0),
      };
    });
  }

  async answer(staff: StaffAccount, id: string, request: AnswerCheckRequest): Promise<void> {
    const { available, quantity } = request;
    const { count } = await this.prisma.cartItem.updateMany({
      // Not if the repairer changed or removed the line since it was shown.
      where: { id, quantity, status: 'CHECKING', repairer: { boutiqueId: scope(staff) } },
      data: {
        status: available ? 'AVAILABLE' : 'UNAVAILABLE',
        reservedUntil: available ? new Date(Date.now() + RESERVATION_HOURS * 60 * 60 * 1000) : null,
        answeredById: staff.id,
      },
    });
    if (count === 0) {
      throw new ConflictException('Cette demande a changé ou a déjà reçu une réponse');
    }
  }

  async orders(
    staff: StaffAccount,
    { boutiqueId, status, cursor }: ShopOrderListQuery,
  ): Promise<OrderPage<ShopOrderSummary>> {
    const rows = await this.prisma.order.findMany({
      where: {
        status,
        boutiqueId: scope(staff, boutiqueId),
        number: cursor === undefined ? undefined : { lt: cursor },
      },
      select: { ...summarySelect, repairer: { select: customerSelect } },
      orderBy: { number: 'desc' },
      // One more than the page, to know whether there is a next one.
      take: PAGE_SIZE + 1,
    });
    const page = rows.slice(0, PAGE_SIZE);
    return {
      items: page.map((row) => ({ ...toOrderSummary(row), customer: toCustomer(row.repairer) })),
      nextCursor: rows.length > PAGE_SIZE ? (page.at(-1)?.number ?? null) : null,
    };
  }

  async order(staff: StaffAccount, id: string): Promise<ShopOrderDetail> {
    const row = await this.prisma.order.findFirst({
      where: { id, boutiqueId: scope(staff) },
      select: { ...detailSelect, repairer: { select: customerSelect } },
    });
    if (!row) throw new NotFoundException('Commande introuvable');
    return { ...toOrderDetail(row), customer: toCustomer(row.repairer) };
  }

  async validate(staff: StaffAccount, id: string): Promise<ShopOrderDetail> {
    const { count } = await this.prisma.order.updateMany({
      where: { id, status: 'PENDING', boutiqueId: scope(staff) },
      data: { status: 'VALIDATED', validatedAt: new Date(), validatedById: staff.id },
    });
    const order = await this.order(staff, id);
    if (count === 0) throw new ConflictException('Cette commande est déjà validée');
    return order;
  }
}

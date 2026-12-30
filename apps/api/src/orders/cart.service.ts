import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type AddToCartRequest,
  type Cart,
  type CartOptions,
  MAX_QUANTITY,
  normalizeModel,
  type UpdateCartItemRequest,
} from '@flycome/shared';

import { lockRepairer } from '../credit/credit.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  cartSelect,
  productSelect,
  repairSelect,
  toCartItem,
  toProduct,
  toRepairLink,
} from './order-mapper.js';

const MAX_LINES = 100;
const MAX_REPAIRS = 50;

/** Asks the shop again. */
const newRequest = () => ({
  status: 'CHECKING' as const,
  requestedAt: new Date(),
  reservedUntil: null,
  answeredById: null,
});

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async get(repairerId: string): Promise<Cart> {
    const rows = await this.prisma.cartItem.findMany({
      where: { repairerId },
      select: cartSelect,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return { items: rows.map(toCartItem) };
  }

  /** Open repairs the part can be bought for, those of a matching model first (REP-32). */
  async options(repairerId: string, productId: string): Promise<CartOptions> {
    const [product, repairs] = await Promise.all([
      this.prisma.product.findUnique({
        where: { id: productId, isActive: true },
        select: productSelect,
      }),
      this.prisma.repair.findMany({
        where: { repairerId, status: { notIn: ['READY', 'DELIVERED'] } },
        select: repairSelect,
        orderBy: { number: 'desc' },
        take: MAX_REPAIRS,
      }),
    ]);
    if (!product) throw new NotFoundException('Article introuvable');

    const models = new Set(
      product.models.map(({ model }) => normalizeModel(`${model.brand}${model.name}`)),
    );
    const links = repairs.map((repair) => ({
      ...toRepairLink(repair),
      matches: models.has(normalizeModel(`${repair.brand}${repair.model}`)),
    }));
    return {
      product: toProduct(product),
      repairs: links.sort((a, b) => Number(b.matches) - Number(a.matches)),
    };
  }

  /** Each new line, or added quantity, is a question to the shop (REP-31). */
  add(repairerId: string, { items }: AddToCartRequest): Promise<Cart> {
    return this.change(repairerId, async (tx) => {
      const productIds = [...new Set(items.map((item) => item.productId))];
      const known = await tx.product.count({ where: { id: { in: productIds }, isActive: true } });
      if (known !== productIds.length) throw new NotFoundException('Article introuvable');

      for (const { productId, repairId, quantity } of items) {
        if (repairId) await assertOpenRepair(tx, repairerId, repairId);
        const line = await tx.cartItem.findFirst({ where: { repairerId, productId, repairId } });
        if (!line) {
          await tx.cartItem.create({ data: { repairerId, productId, repairId, quantity } });
          continue;
        }
        if (line.quantity + quantity > MAX_QUANTITY) {
          throw new BadRequestException(`${MAX_QUANTITY} pièces maximum par ligne`);
        }
        await tx.cartItem.update({
          where: { id: line.id },
          data: { quantity: line.quantity + quantity, ...newRequest() },
        });
      }
      if ((await tx.cartItem.count({ where: { repairerId } })) > MAX_LINES) {
        throw new BadRequestException(`Votre panier est limité à ${MAX_LINES} lignes`);
      }
    });
  }

  update(
    repairerId: string,
    id: string,
    { quantity, repairId }: UpdateCartItemRequest,
  ): Promise<Cart> {
    return this.change(repairerId, async (tx) => {
      const line = await findLine(tx, repairerId, id);
      if (repairId !== line.repairId) {
        if (repairId) await assertOpenRepair(tx, repairerId, repairId);
        const { productId } = line;
        if (await tx.cartItem.findFirst({ where: { repairerId, productId, repairId } })) {
          throw new ConflictException('Cette pièce est déjà dans le panier pour ce choix');
        }
      }
      // A part confirmed for 3 is also confirmed for 2.
      const keepsAnswer =
        quantity === line.quantity || (line.status === 'AVAILABLE' && quantity < line.quantity);
      await tx.cartItem.update({
        where: { id },
        data: { quantity, repairId, ...(keepsAnswer ? {} : newRequest()) },
      });
    });
  }

  remove(repairerId: string, id: string): Promise<Cart> {
    return this.change(repairerId, async (tx) => {
      // Already removed is fine.
      await tx.cartItem.deleteMany({ where: { id, repairerId } });
    });
  }

  /** After a refusal or an expired reservation. */
  askAgain(repairerId: string, id: string): Promise<Cart> {
    return this.change(repairerId, async (tx) => {
      const line = await findLine(tx, repairerId, id);
      const isReserved =
        line.status === 'AVAILABLE' && line.reservedUntil && line.reservedUntil > new Date();
      if (line.status === 'CHECKING' || isReserved) return;
      await tx.cartItem.update({ where: { id }, data: newRequest() });
    });
  }

  private async change(
    repairerId: string,
    apply: (tx: Prisma.TransactionClient) => Promise<void>,
  ): Promise<Cart> {
    await this.prisma.$transaction(async (tx) => {
      await lockRepairer(tx, repairerId);
      await apply(tx);
    });
    return this.get(repairerId);
  }
}

async function findLine(tx: Prisma.TransactionClient, repairerId: string, id: string) {
  const line = await tx.cartItem.findFirst({ where: { id, repairerId } });
  if (!line) throw new NotFoundException("Cette ligne n'est plus dans votre panier");
  return line;
}

async function assertOpenRepair(tx: Prisma.TransactionClient, repairerId: string, id: string) {
  const repair = await tx.repair.findFirst({
    where: { id, repairerId, status: { notIn: ['READY', 'DELIVERED'] } },
    select: { id: true },
  });
  if (!repair) throw new NotFoundException('Réparation introuvable ou déjà terminée');
}

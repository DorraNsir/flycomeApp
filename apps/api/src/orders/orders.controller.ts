import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  type CreateOrderRequest,
  createOrderSchema,
  type OrderDetail,
  type OrderListQuery,
  orderListQuerySchema,
  type OrderPage,
  type RepairerAccount,
} from '@flycome/shared';

import { CurrentAccount, RepairerGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@UseGuards(RepairerGuard)
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  create(
    @CurrentAccount() account: RepairerAccount,
    @Body(new ZodPipe(createOrderSchema)) body: CreateOrderRequest,
  ): Promise<OrderDetail> {
    return this.orders.create(account.id, body);
  }

  @Get()
  list(
    @CurrentAccount() account: RepairerAccount,
    @Query(new ZodPipe(orderListQuerySchema)) query: OrderListQuery,
  ): Promise<OrderPage> {
    return this.orders.list(account.id, query);
  }

  @Get(':id')
  get(@CurrentAccount() account: RepairerAccount, @Param('id') id: string): Promise<OrderDetail> {
    return this.orders.get(account.id, id);
  }
}

import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  type AnswerCheckRequest,
  answerCheckSchema,
  type AvailabilityCheck,
  type OrderPage,
  type ShopOrderDetail,
  type ShopOrderListQuery,
  shopOrderListQuerySchema,
  type ShopOrderSummary,
  type ShopScope,
  shopScopeSchema,
  type ShopSummary,
  type StaffAccount,
} from '@flycome/shared';

import { CurrentAccount, ShopGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { ShopService } from './shop.service.js';

@Controller('shop')
@UseGuards(ShopGuard)
export class ShopController {
  constructor(private readonly shop: ShopService) {}

  @Get('summary')
  summary(@CurrentAccount() staff: StaffAccount): Promise<ShopSummary> {
    return this.shop.summary(staff);
  }

  @Get('checks')
  checks(
    @CurrentAccount() staff: StaffAccount,
    @Query(new ZodPipe(shopScopeSchema)) { boutiqueId }: ShopScope,
  ): Promise<AvailabilityCheck[]> {
    return this.shop.checks(staff, boutiqueId);
  }

  @Post('checks/:id/answer')
  @HttpCode(200)
  async answer(
    @CurrentAccount() staff: StaffAccount,
    @Param('id') id: string,
    @Body(new ZodPipe(answerCheckSchema)) body: AnswerCheckRequest,
  ): Promise<ShopSummary> {
    await this.shop.answer(staff, id, body);
    return this.shop.summary(staff);
  }

  @Get('orders')
  orders(
    @CurrentAccount() staff: StaffAccount,
    @Query(new ZodPipe(shopOrderListQuerySchema)) query: ShopOrderListQuery,
  ): Promise<OrderPage<ShopOrderSummary>> {
    return this.shop.orders(staff, query);
  }

  @Get('orders/:id')
  order(@CurrentAccount() staff: StaffAccount, @Param('id') id: string): Promise<ShopOrderDetail> {
    return this.shop.order(staff, id);
  }

  @Post('orders/:id/validate')
  @HttpCode(200)
  validate(
    @CurrentAccount() staff: StaffAccount,
    @Param('id') id: string,
  ): Promise<ShopOrderDetail> {
    return this.shop.validate(staff, id);
  }
}

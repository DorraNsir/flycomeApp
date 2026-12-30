import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import {
  type CreateRepairRequest,
  createRepairSchema,
  type RepairDetail,
  type RepairerAccount,
  type RepairListQuery,
  repairListQuerySchema,
  type RepairPage,
  type RepairPaymentRequest,
  repairPaymentSchema,
  repairStepSchema,
  type RepairStep,
  type RepairSummary,
  type UpdateQuoteRequest,
  updateQuoteSchema,
} from '@flycome/shared';

import { CurrentAccount, RepairerGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { RepairStepsService } from './repair-steps.service.js';
import { RepairsService } from './repairs.service.js';

@Controller('repairs')
@UseGuards(RepairerGuard)
export class RepairsController {
  constructor(
    private readonly repairs: RepairsService,
    private readonly steps: RepairStepsService,
  ) {}

  @Get('summary')
  summary(@CurrentAccount() account: RepairerAccount): Promise<RepairSummary> {
    return this.repairs.summary(account.id);
  }

  @Get()
  list(
    @CurrentAccount() account: RepairerAccount,
    @Query(new ZodPipe(repairListQuerySchema)) query: RepairListQuery,
  ): Promise<RepairPage> {
    return this.repairs.list(account.id, query);
  }

  @Get(':id')
  get(@CurrentAccount() account: RepairerAccount, @Param('id') id: string): Promise<RepairDetail> {
    return this.repairs.get(account.id, id);
  }

  @Post()
  create(
    @CurrentAccount() account: RepairerAccount,
    @Body(new ZodPipe(createRepairSchema)) body: CreateRepairRequest,
  ): Promise<RepairDetail> {
    return this.repairs.create(account.id, body);
  }

  @Put(':id/quote')
  updateQuote(
    @CurrentAccount() account: RepairerAccount,
    @Param('id') id: string,
    @Body(new ZodPipe(updateQuoteSchema)) body: UpdateQuoteRequest,
  ): Promise<RepairDetail> {
    return this.steps.updateQuote(account.id, id, body);
  }

  @Post(':id/steps')
  advance(
    @CurrentAccount() account: RepairerAccount,
    @Param('id') id: string,
    @Body(new ZodPipe(repairStepSchema)) { step }: { step: RepairStep },
  ): Promise<RepairDetail> {
    return this.steps.advance(account.id, id, step);
  }

  @Post(':id/parts/:partId/receive')
  receivePart(
    @CurrentAccount() account: RepairerAccount,
    @Param('id') id: string,
    @Param('partId') partId: string,
  ): Promise<RepairDetail> {
    return this.steps.receivePart(account.id, id, partId);
  }

  @Post(':id/deliver')
  deliver(
    @CurrentAccount() account: RepairerAccount,
    @Param('id') id: string,
    @Body(new ZodPipe(repairPaymentSchema)) body: RepairPaymentRequest,
  ): Promise<RepairDetail> {
    return this.steps.deliver(account.id, id, body);
  }

  @Post(':id/payments')
  addPayment(
    @CurrentAccount() account: RepairerAccount,
    @Param('id') id: string,
    @Body(new ZodPipe(repairPaymentSchema)) body: RepairPaymentRequest,
  ): Promise<RepairDetail> {
    return this.steps.addPayment(account.id, id, body);
  }
}

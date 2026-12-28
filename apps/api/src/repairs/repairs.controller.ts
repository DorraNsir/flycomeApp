import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  type CreateRepairRequest,
  createRepairSchema,
  type RepairDetail,
  type RepairerAccount,
  type RepairListQuery,
  repairListQuerySchema,
  type RepairPage,
  type RepairSummary,
} from '@flycome/shared';

import { AuthGuard, CurrentAccount } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { RepairsService } from './repairs.service.js';

@Controller('repairs')
@UseGuards(AuthGuard)
export class RepairsController {
  constructor(private readonly repairs: RepairsService) {}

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
}

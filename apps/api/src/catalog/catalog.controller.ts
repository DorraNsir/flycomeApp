import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import {
  type AccessoryFilters,
  type AccessoryPage,
  type AccessoryQuery,
  accessoryQuerySchema,
  type CatalogModel,
  type CatalogModelDetail,
  type MissingModelRequest,
  missingModelSchema,
  type RepairerAccount,
} from '@flycome/shared';

import { CurrentAccount, RepairerGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { CatalogService } from './catalog.service.js';

@Controller('catalog')
@UseGuards(RepairerGuard)
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('models')
  models(): Promise<CatalogModel[]> {
    return this.catalog.models();
  }

  @Get('models/:id')
  model(
    @CurrentAccount() account: RepairerAccount,
    @Param('id') id: string,
  ): Promise<CatalogModelDetail> {
    return this.catalog.model(id, account.boutique.id);
  }

  @Get('accessories')
  accessories(
    @CurrentAccount() account: RepairerAccount,
    @Query(new ZodPipe(accessoryQuerySchema)) query: AccessoryQuery,
  ): Promise<AccessoryPage> {
    return this.catalog.accessories(query, account.boutique.id);
  }

  @Get('accessories/filters')
  accessoryFilters(): Promise<AccessoryFilters> {
    return this.catalog.accessoryFilters();
  }

  @Post('missing-models')
  @HttpCode(200)
  async reportMissing(
    @CurrentAccount() account: RepairerAccount,
    @Body(new ZodPipe(missingModelSchema)) { query }: MissingModelRequest,
  ): Promise<{ reported: true }> {
    await this.catalog.reportMissing(account.id, query);
    return { reported: true };
  }
}

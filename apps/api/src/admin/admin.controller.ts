import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  type AdminSummary,
  type CredentialsResponse,
  type CreditEntryRequest,
  creditEntrySchema,
  type CreditLimitRequest,
  creditLimitSchema,
  type ManagedRepairerDetail,
  type ManagedRepairerPage,
  type ProMonthRequest,
  proMonthSchema,
  type RepairerListQuery,
  repairerListQuerySchema,
  type StaffAccount,
} from '@flycome/shared';

import { CurrentAccount, SuperAdminGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { CreditService } from '../credit/credit.service.js';
import { AdminService } from './admin.service.js';

@Controller('admin')
@UseGuards(SuperAdminGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly credit: CreditService,
  ) {}

  @Get('summary')
  summary(): Promise<AdminSummary> {
    return this.admin.summary();
  }

  @Post('boutiques/:id/seen')
  @HttpCode(200)
  async markSeen(@Param('id') id: string): Promise<AdminSummary> {
    await this.admin.markSeen(id);
    return this.admin.summary();
  }

  @Get('repairers')
  list(
    @Query(new ZodPipe(repairerListQuerySchema)) query: RepairerListQuery,
  ): Promise<ManagedRepairerPage> {
    return this.admin.list(query);
  }

  @Get('repairers/:id')
  get(@Param('id') id: string): Promise<ManagedRepairerDetail> {
    return this.admin.get(id);
  }

  @Get('repairers/:id/patente')
  @Header('Cache-Control', 'private, no-store')
  async patente(@Param('id') id: string): Promise<StreamableFile> {
    const { data, mimeType } = await this.admin.patente(id);
    return new StreamableFile(data, { type: mimeType });
  }

  @Post('repairers/:id/approve')
  approve(@Param('id') id: string): Promise<CredentialsResponse> {
    return this.admin.approve(id);
  }

  @Post('repairers/:id/credentials')
  renewCredentials(@Param('id') id: string): Promise<CredentialsResponse> {
    return this.admin.renewCredentials(id);
  }

  @Post('repairers/:id/refuse')
  refuse(@Param('id') id: string): Promise<ManagedRepairerDetail> {
    return this.admin.refuse(id);
  }

  @Post('repairers/:id/reopen')
  reopen(@Param('id') id: string): Promise<ManagedRepairerDetail> {
    return this.admin.reopen(id);
  }

  @Put('repairers/:id/credit-limit')
  async setCreditLimit(
    @Param('id') id: string,
    @Body(new ZodPipe(creditLimitSchema)) { creditLimit }: CreditLimitRequest,
  ): Promise<ManagedRepairerDetail> {
    await this.credit.setLimit(id, creditLimit);
    return this.admin.get(id);
  }

  @Post('repairers/:id/credit-entries')
  async addCreditEntry(
    @Param('id') id: string,
    @CurrentAccount() staff: StaffAccount,
    @Body(new ZodPipe(creditEntrySchema)) entry: CreditEntryRequest,
  ): Promise<ManagedRepairerDetail> {
    await this.credit.addEntry(id, staff.id, entry);
    return this.admin.get(id);
  }

  @Post('repairers/:id/credit-entries/:entryId/cancel')
  async cancelCreditEntry(
    @Param('id') id: string,
    @Param('entryId') entryId: string,
    @CurrentAccount() staff: StaffAccount,
  ): Promise<ManagedRepairerDetail> {
    await this.credit.cancelEntry(id, staff.id, entryId);
    return this.admin.get(id);
  }

  @Post('repairers/:id/pro-month')
  async offerProMonth(
    @Param('id') id: string,
    @Body(new ZodPipe(proMonthSchema)) body: ProMonthRequest,
  ): Promise<ManagedRepairerDetail> {
    await this.credit.offerProMonth(id, body);
    return this.admin.get(id);
  }
}

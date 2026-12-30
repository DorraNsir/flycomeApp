import {
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  type AdminSummary,
  type CredentialsResponse,
  type ManagedRepairer,
  type ManagedRepairerPage,
  type RepairerListQuery,
  repairerListQuerySchema,
} from '@flycome/shared';

import { SuperAdminGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { AdminService } from './admin.service.js';

@Controller('admin')
@UseGuards(SuperAdminGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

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
  get(@Param('id') id: string): Promise<ManagedRepairer> {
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
  refuse(@Param('id') id: string): Promise<ManagedRepairer> {
    return this.admin.refuse(id);
  }

  @Post('repairers/:id/reopen')
  reopen(@Param('id') id: string): Promise<ManagedRepairer> {
    return this.admin.reopen(id);
  }
}

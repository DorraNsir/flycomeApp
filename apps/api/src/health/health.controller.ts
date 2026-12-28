import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import { HEALTH_PATH, type HealthResponse } from '@flycome/shared';

import { PrismaService } from '../prisma/prisma.service.js';

@Controller(HEALTH_PATH)
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  /** 200 when the API can query PostgreSQL, 503 otherwise. */
  @Get()
  async check(): Promise<HealthResponse> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error('Database check failed', error);
      throw new ServiceUnavailableException('Database unavailable');
    }
    return { status: 'ok', database: 'up' };
  }
}

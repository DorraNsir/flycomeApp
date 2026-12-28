import { Controller, Get } from '@nestjs/common';
import type { Boutique } from '@flycome/shared';

import { PrismaService } from '../prisma/prisma.service.js';

@Controller('boutiques')
export class BoutiquesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(): Promise<Boutique[]> {
    return this.prisma.boutique.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }
}

import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { type Client, clientSearchSchema, type RepairerAccount } from '@flycome/shared';

import { CurrentAccount, RepairerGuard } from '../auth/auth.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { clientSelect } from './repair-mapper.js';

const MAX_RESULTS = 8;

@Controller('clients')
@UseGuards(RepairerGuard)
export class ClientsController {
  constructor(private readonly prisma: PrismaService) {}

  /** Clients whose name or phone matches every word. Without search, the latest ones. */
  @Get()
  search(
    @CurrentAccount() account: RepairerAccount,
    @Query(new ZodPipe(clientSearchSchema)) { search }: { search: string },
  ): Promise<Client[]> {
    const words = search.split(/\s+/).filter(Boolean);
    return this.prisma.client.findMany({
      where: {
        repairerId: account.id,
        AND: words.map((word) => ({
          OR: [
            { firstName: { contains: word, mode: 'insensitive' } },
            { lastName: { contains: word, mode: 'insensitive' } },
            { phone: { contains: word } },
          ],
        })),
      },
      select: clientSelect,
      orderBy: { createdAt: 'desc' },
      take: MAX_RESULTS,
    });
  }
}

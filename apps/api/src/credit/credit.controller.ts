import { Controller, Get, UseGuards } from '@nestjs/common';
import type { RepairerAccount, RepairerCredit } from '@flycome/shared';

import { CurrentAccount, RepairerGuard } from '../auth/auth.guard.js';
import { CreditService } from './credit.service.js';

/** What the repairer sees of their account at Flycom. */
@Controller('credit')
@UseGuards(RepairerGuard)
export class CreditController {
  constructor(private readonly credit: CreditService) {}

  @Get()
  get(@CurrentAccount() account: RepairerAccount): Promise<RepairerCredit> {
    return this.credit.get(account.id);
  }
}

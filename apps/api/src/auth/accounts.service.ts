import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { generatePassword, hashPassword } from './credentials.js';

/** Approval of repairer accounts. Used by the CLI until the super admin panel exists. */
@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.repairer.findMany({
      select: {
        email: true,
        status: true,
        identifier: true,
        firstName: true,
        lastName: true,
        shopName: true,
        boutiqueId: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Activates the account with new credentials. The password is not stored: send it right away. */
  async approve(email: string): Promise<{ identifier: string; password: string }> {
    const { id, number } = await this.findByEmail(email);
    const identifier = `REP-${String(number).padStart(4, '0')}`;
    const password = generatePassword();
    await this.prisma.repairer.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        identifier,
        passwordHash: await hashPassword(password),
        sessions: { deleteMany: {} },
      },
    });
    return { identifier, password };
  }

  /** Refuses the account and logs it out everywhere. */
  async refuse(email: string): Promise<void> {
    const { id } = await this.findByEmail(email);
    await this.prisma.repairer.update({
      where: { id },
      data: { status: 'REFUSED', sessions: { deleteMany: {} } },
    });
  }

  private async findByEmail(email: string) {
    const repairer = await this.prisma.repairer.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, number: true },
    });
    if (!repairer) throw new NotFoundException(`No account with the e-mail ${email}`);
    return repairer;
  }
}

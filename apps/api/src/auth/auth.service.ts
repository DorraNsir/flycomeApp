import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type {
  Account,
  ApiErrorBody,
  FieldErrors,
  LoginRequest,
  LoginResponse,
  Registration,
  RepairerAccount,
  StaffAccount,
} from '@flycome/shared';

import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { generateToken, hashToken, verifyPassword } from './credentials.js';
import { toPatente } from './patente-file.js';

const SESSION_DAYS = 90;

const accountSelect = {
  id: true,
  identifier: true,
  firstName: true,
  lastName: true,
  shopName: true,
  email: true,
  whatsapp: true,
  address: true,
  boutique: { select: { id: true, name: true } },
} satisfies Prisma.RepairerSelect;

const staffSelect = {
  id: true,
  role: true,
  identifier: true,
  firstName: true,
  lastName: true,
  boutique: { select: { id: true, name: true } },
} satisfies Prisma.StaffSelect;

type AccountRow = Prisma.RepairerGetPayload<{ select: typeof accountSelect }>;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  /** Creates a PENDING account. It cannot log in until it is approved. */
  async register(data: Registration, patentePhoto?: Buffer): Promise<void> {
    const patente = patentePhoto && toPatente(patentePhoto);

    const boutique = await this.prisma.boutique.findUnique({ where: { id: data.boutiqueId } });
    if (!boutique) {
      throw new BadRequestException({
        message: 'Boutique Flycom inconnue',
        fieldErrors: { boutiqueId: 'Choisissez votre boutique Flycom' },
      } satisfies ApiErrorBody);
    }
    await this.assertNotRegistered(data);

    try {
      await this.prisma.repairer.create({
        data: { ...data, patente: patente && { create: patente } },
      });
    } catch (error) {
      // Two identical requests at the same time: the unique indexes have the last word.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          message: 'Un compte existe déjà avec cet e-mail ou ce numéro',
        } satisfies ApiErrorBody);
      }
      throw error;
    }
  }

  /** Same form for everyone: the identifier tells a repairer from a staff member. */
  async login({ identifier, password }: LoginRequest): Promise<LoginResponse> {
    const [repairer, staff] = await Promise.all([
      this.prisma.repairer.findUnique({
        where: { identifier },
        select: { ...accountSelect, status: true, passwordHash: true },
      }),
      this.prisma.staff.findUnique({
        where: { identifier },
        select: { ...staffSelect, passwordHash: true },
      }),
    ]);
    const hash = repairer?.passwordHash ?? staff?.passwordHash ?? null;
    if (!(await verifyPassword(password, hash))) {
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
    }

    if (repairer) {
      if (repairer.status !== 'ACTIVE') {
        throw new ForbiddenException(
          repairer.status === 'REFUSED'
            ? "Votre compte n'est pas autorisé. Contactez votre boutique Flycom."
            : 'Votre compte est en cours de validation par Flycom.',
        );
      }
      const token = await this.openSession({ repairerId: repairer.id });
      return { token, account: toAccount(repairer) };
    }
    if (staff) {
      const token = await this.openSession({ staffId: staff.id });
      return { token, account: toStaffAccount(staff) };
    }
    throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
  }

  /** The account behind a token, or null when the session is unknown, expired or blocked. */
  async findByToken(token: string): Promise<Account | null> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
      select: {
        repairer: { select: { ...accountSelect, status: true } },
        staff: { select: staffSelect },
      },
    });
    if (session?.staff) return toStaffAccount(session.staff);
    if (session?.repairer?.status === 'ACTIVE') return toAccount(session.repairer);
    return null;
  }

  private async openSession(owner: { repairerId: string } | { staffId: string }): Promise<string> {
    const token = generateToken();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await this.prisma.session.create({
      data: { tokenHash: hashToken(token), expiresAt, ...owner },
    });
    return token;
  }

  async logout(token: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }

  private async assertNotRegistered({ email, whatsapp }: Registration): Promise<void> {
    const existing = await this.prisma.repairer.findMany({
      where: { OR: [{ email }, { whatsapp }] },
      select: { email: true, whatsapp: true },
    });
    if (existing.length === 0) return;

    const fieldErrors: FieldErrors = {};
    if (existing.some((row) => row.email === email)) {
      fieldErrors.email = 'Cet e-mail est déjà utilisé';
    }
    if (existing.some((row) => row.whatsapp === whatsapp)) {
      fieldErrors.whatsapp = 'Ce numéro est déjà utilisé';
    }
    throw new ConflictException({
      message: 'Un compte existe déjà avec ces informations',
      fieldErrors,
    } satisfies ApiErrorBody);
  }
}

function toAccount(row: AccountRow): RepairerAccount {
  return {
    role: 'REPAIRER',
    id: row.id,
    identifier: row.identifier ?? '',
    firstName: row.firstName,
    lastName: row.lastName,
    shopName: row.shopName,
    email: row.email,
    whatsapp: row.whatsapp,
    address: row.address,
    boutique: row.boutique,
  };
}

function toStaffAccount(row: Prisma.StaffGetPayload<{ select: typeof staffSelect }>): StaffAccount {
  return {
    role: row.role,
    id: row.id,
    identifier: row.identifier,
    firstName: row.firstName,
    lastName: row.lastName,
    boutique: row.boutique,
  };
}

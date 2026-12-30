import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Account } from '@flycome/shared';
import type { Request } from 'express';

import { AuthService } from './auth.service.js';

interface AuthenticatedRequest extends Request {
  account: Account;
  token: string;
}

/** Requires `Authorization: Bearer <token>`, whatever the role. */
@Injectable()
export class AuthGuard implements CanActivate {
  /** Null accepts every role. */
  protected readonly roles: Account['role'][] | null = null;

  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
    const account = token ? await this.auth.findByToken(token) : null;
    if (!token || !account) throw new UnauthorizedException('Votre session a expiré');

    if (this.roles && !this.roles.includes(account.role)) {
      throw new ForbiddenException('Accès non autorisé');
    }

    request.account = account;
    request.token = token;
    return true;
  }
}

@Injectable()
export class RepairerGuard extends AuthGuard {
  protected override readonly roles: Account['role'][] = ['REPAIRER'];
}

@Injectable()
export class SuperAdminGuard extends AuthGuard {
  protected override readonly roles: Account['role'][] = ['SUPER_ADMIN'];
}

/** The staff of a shop, and the super admin who has the same functions for every shop. */
@Injectable()
export class ShopGuard extends AuthGuard {
  protected override readonly roles: Account['role'][] = ['SUPER_ADMIN', 'BOUTIQUE_ADMIN'];
}

/** The logged-in account. Its type is the one of the guard on the route. */
export const CurrentAccount = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().account,
);

export const CurrentToken = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().token,
);

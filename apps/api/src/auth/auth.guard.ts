import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { RepairerAccount } from '@flycome/shared';
import type { Request } from 'express';

import { AuthService } from './auth.service.js';

interface AuthenticatedRequest extends Request {
  account: RepairerAccount;
  token: string;
}

/** Requires `Authorization: Bearer <token>` from an active repairer. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
    const account = token ? await this.auth.findByToken(token) : null;
    if (!token || !account) throw new UnauthorizedException('Votre session a expiré');

    request.account = account;
    request.token = token;
    return true;
  }
}

/** The logged-in repairer. Only on routes protected by `AuthGuard`. */
export const CurrentAccount = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().account,
);

export const CurrentToken = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().token,
);

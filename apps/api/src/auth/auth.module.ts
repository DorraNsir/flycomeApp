import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';

import { AuthController } from './auth.controller.js';
import { AuthGuard, RepairerGuard, ShopGuard, SuperAdminGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    // Per IP address and per route, on the routes that use ThrottlerGuard.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 10 }],
      errorMessage: 'Trop de tentatives. Réessayez dans une minute.',
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, RepairerGuard, ShopGuard, SuperAdminGuard],
  exports: [AuthService, AuthGuard, RepairerGuard, ShopGuard, SuperAdminGuard],
})
export class AuthModule {}

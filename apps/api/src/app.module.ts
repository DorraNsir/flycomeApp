import { resolve } from 'node:path';

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AdminModule } from './admin/admin.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BoutiquesModule } from './boutiques/boutiques.module.js';
import { HealthModule } from './health/health.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RepairsModule } from './repairs/repairs.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // The single .env at the repository root. Real environment variables take precedence.
      envFilePath: resolve(import.meta.dirname, '../../../.env'),
    }),
    PrismaModule,
    HealthModule,
    BoutiquesModule,
    AuthModule,
    AdminModule,
    CatalogModule,
    RepairsModule,
  ],
})
export class AppModule {}

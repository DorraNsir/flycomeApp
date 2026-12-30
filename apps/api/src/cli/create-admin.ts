// Creates a super admin, or gives an existing one a new password:
//   pnpm admin:create <identifier> <first name> <last name>
import { NestFactory } from '@nestjs/core';

import { AppModule } from '../app.module.js';
import { generatePassword, hashPassword } from '../auth/credentials.js';
import { PrismaService } from '../prisma/prisma.service.js';

const [typed, firstName, lastName] = process.argv.slice(2);
// The login form sends the identifier in capital letters.
const identifier = typed?.trim().toUpperCase();

if (!identifier || !firstName || !lastName || !/^[A-Z0-9._-]+$/.test(identifier)) {
  console.error('Usage: pnpm admin:create <identifier> <first name> <last name>');
  process.exit(1);
}
if (identifier.startsWith('REP-')) {
  console.error('REP- is reserved for the repairers. Choose another identifier.');
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
try {
  const password = generatePassword();
  const passwordHash = await hashPassword(password);
  await app.get(PrismaService).staff.upsert({
    where: { identifier },
    create: { role: 'SUPER_ADMIN', identifier, firstName, lastName, passwordHash },
    update: { firstName, lastName, passwordHash, sessions: { deleteMany: {} } },
  });
  console.log(`Super admin\n  Identifiant  : ${identifier}\n  Mot de passe : ${password}`);
} finally {
  await app.close();
}

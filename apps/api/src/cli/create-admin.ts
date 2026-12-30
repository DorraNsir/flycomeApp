// Creates a super admin, or the admin of one shop when a shop is given. For an existing account, gives
// a new password:
//   pnpm admin:create <identifier> <first name> <last name> [tunis|sousse|sfax|nabeul|gabes]
import { NestFactory } from '@nestjs/core';

import { AppModule } from '../app.module.js';
import { generatePassword, hashPassword } from '../auth/credentials.js';
import { PrismaService } from '../prisma/prisma.service.js';

const [typed, firstName, lastName, boutiqueId = null] = process.argv.slice(2);
// The login form sends the identifier in capital letters.
const identifier = typed?.trim().toUpperCase();

if (!identifier || !firstName || !lastName || !/^[A-Z0-9._-]+$/.test(identifier)) {
  console.error('Usage: pnpm admin:create <identifier> <first name> <last name> [shop]');
  process.exit(1);
}
if (identifier.startsWith('REP-')) {
  console.error('REP- is reserved for the repairers. Choose another identifier.');
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
try {
  const prisma = app.get(PrismaService);
  if (boutiqueId && !(await prisma.boutique.findUnique({ where: { id: boutiqueId } }))) {
    throw new Error(`Unknown shop: ${boutiqueId}`);
  }
  const password = generatePassword();
  const passwordHash = await hashPassword(password);
  const role = boutiqueId ? 'BOUTIQUE_ADMIN' : 'SUPER_ADMIN';
  const data = { role, boutiqueId, firstName, lastName, passwordHash } as const;
  await prisma.staff.upsert({
    where: { identifier },
    create: { identifier, ...data },
    update: { ...data, sessions: { deleteMany: {} } },
  });
  console.log(
    `${boutiqueId ? `Admin boutique (${boutiqueId})` : 'Super admin'}\n  Identifiant  : ${identifier}\n  Mot de passe : ${password}`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await app.close();
}

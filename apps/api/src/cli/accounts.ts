// Approves repairer accounts from the terminal until the super admin panel exists:
//   pnpm accounts list | approve <email> | refuse <email>
import { NestFactory } from '@nestjs/core';

import { AppModule } from '../app.module.js';
import { AccountsService } from '../auth/accounts.service.js';

const [command, email] = process.argv.slice(2);
const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });

try {
  const accounts = app.get(AccountsService);
  if (command === 'list') {
    console.table(await accounts.list());
  } else if (command === 'approve' && email) {
    const { identifier, password } = await accounts.approve(email);
    console.log(`Approved ${email}\n  Identifiant  : ${identifier}\n  Mot de passe : ${password}`);
  } else if (command === 'refuse' && email) {
    await accounts.refuse(email);
    console.log(`Refused ${email}`);
  } else {
    console.error('Usage: pnpm accounts list | approve <email> | refuse <email>');
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await app.close();
}

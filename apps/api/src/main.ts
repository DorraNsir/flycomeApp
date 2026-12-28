import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module.js';

const app = await NestFactory.create(AppModule);
const config = app.get(ConfigService);

app.enableShutdownHooks();
app.enableCors({
  origin: config
    .getOrThrow<string>('CORS_ORIGIN')
    .split(',')
    .map((origin) => origin.trim()),
});

// Listens on every interface so phones on the same network can reach the API.
await app.listen(config.getOrThrow<string>('API_PORT'), '0.0.0.0');

import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  // npm workspace commands may start from apps/api; use the repository root.
  config({ path: resolve(__dirname, '../../../.env'), quiet: true });
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // A built dashboard and the API share the same origin in the release artifact.
  const webDist = resolve(__dirname, '../../web/dist');
  if (existsSync(resolve(webDist, 'index.html'))) {
    app.useStaticAssets(webDist);
  }
  await app.listen(Number(process.env.PORT ?? 3000));
}

void bootstrap();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupApp } from './setup-app.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);

  const port = process.env.PORT ?? 3000;
  await app.listen(process.env.PORT || 3000, '0.0.0.0');
  console.log(`🚀 Servidor iniciado en http://localhost:${port}`);
}
await bootstrap();

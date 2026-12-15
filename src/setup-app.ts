import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { uploadsRoot } from './modules/exercises/exercise-media.js';

/** Configuración compartida entre el arranque real y las pruebas e2e. */
export function setupApp(app: INestApplication) {
  const config = app.get(ConfigService);
  app.enableCors({
    origin: config.get<string>('FRONTEND_URL', 'http://localhost:5173'),
  });
  // Los archivos subidos se sirven sin autenticación para poder usarlos en <img> y <video>.
  // Solo se guardan formatos validados por contenido y se evita que el navegador los reinterprete.
  (app as NestExpressApplication).useStaticAssets(join(uploadsRoot()), {
    prefix: '/uploads/',
    index: false,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}

import { databaseConnection } from './database-config.js';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ImcModule } from './modules/imc/imc.module.js';
import { ExercisesModule } from './modules/exercises/exercises.module.js';
import { RoutinesModule } from './modules/routines/routines.module.js';
import { WorkoutsModule } from './modules/workouts/workouts.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        // Las variables se leen del entorno (y del .env): ver database-config.ts.
        ...databaseConnection(process.env),
        // Aiven exige SSL. Con DB_CA se verifica el certificado; sin ella, solo se cifra.
        ssl: process.env.DB_CA
          ? { ca: process.env.DB_CA, rejectUnauthorized: true }
          : { rejectUnauthorized: false },
        // El plan gratuito de Aiven permite 20 conexiones: conviene un pool chico en producción.
        poolSize: Number(configService.get<number>('DB_POOL_SIZE', 10)),
        autoLoadEntities: true,
        synchronize:
          configService.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
        logging: configService.get<string>('DB_LOGGING', 'true') === 'true',
      }),
    }),
    AuthModule,
    UsersModule,
    ImcModule,
    ExercisesModule,
    RoutinesModule,
    WorkoutsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
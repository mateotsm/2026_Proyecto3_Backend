import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ImcRecord } from './entities/imc-record.entity.js';
import { User } from '../users/entities/user.entity.js';
import { ImcController } from './imc.controller.js';
import { ImcService } from './imc.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([ImcRecord, User])],
  controllers: [ImcController],
  providers: [ImcService],
  exports: [TypeOrmModule],
})
export class ImcModule {}

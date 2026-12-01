import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Role } from '../../common/enums/index.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { AttendanceQueryDto } from './dto/attendance-query.dto.js';
import { RegisterSetDto } from './dto/register-set.dto.js';
import { WorkoutsService } from './workouts.service.js';

/**
 * En las rutas del cliente su identidad sale siempre del token: nadie puede
 * registrar ni consultar a nombre de otro.
 */
@Roles(Role.CLIENTE)
@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Post('sets')
  registerSet(@Body() dto: RegisterSetDto, @CurrentUser() user: JwtPayload) {
    return this.workoutsService.registerSet(user.sub, dto);
  }

  @Get('today')
  findToday(@CurrentUser() user: JwtPayload) {
    return this.workoutsService.findToday(user.sub);
  }

  @Get('progress')
  findProgress(@CurrentUser() user: JwtPayload) {
    return this.workoutsService.findProgress(user.sub);
  }

  /** Sobrescribe el rol de la clase: el reporte es del administrador. */
  @Roles(Role.ADMIN)
  @Get('attendance')
  findAttendance(@Query() query: AttendanceQueryDto) {
    return this.workoutsService.findAttendance(query);
  }
}

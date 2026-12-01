import { Body, Controller, Get, Post } from '@nestjs/common';
import { Role } from '../../common/enums/index.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { RegisterSetDto } from './dto/register-set.dto.js';
import { WorkoutsService } from './workouts.service.js';

/** El cliente siempre sale del token: nadie puede registrar a nombre de otro. */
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
}

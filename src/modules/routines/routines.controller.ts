import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/index.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { CreateRoutineDto } from './dto/create-routine.dto.js';
import { RoutinesService } from './routines.service.js';

@Controller('routines')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RoutinesController {
  constructor(private readonly routinesService: RoutinesService) {}

  @Post()
  @Roles(Role.ADMIN)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateRoutineDto,
  ) {
    return this.routinesService.create(user.userId, dto);
  }

  @Get('me/active')
  @Roles(Role.CLIENTE)
  findMyActive(@CurrentUser() user: AuthenticatedUser) {
    return this.routinesService.findActiveForClient(user.userId);
  }

  @Get('client/:clienteId')
  @Roles(Role.ADMIN)
  findByClient(@Param('clienteId', ParseUUIDPipe) clienteId: string) {
    return this.routinesService.findByClient(clienteId);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.routinesService.findOne(id, user);
  }
}

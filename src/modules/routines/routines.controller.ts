import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Role } from '../../common/enums/index.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { CreateRoutineDto } from './dto/create-routine.dto.js';
import { FilterRoutinesDto } from './dto/filter-routines.dto.js';
import { RoutinesService } from './routines.service.js';

@Roles(Role.ADMIN)
@Controller('routines')
export class RoutinesController {
  constructor(private readonly routinesService: RoutinesService) {}

  @Post()
  create(@Body() dto: CreateRoutineDto, @CurrentUser() user: JwtPayload) {
    return this.routinesService.create(dto, user.sub);
  }

  /** Sobrescribe el rol de la clase: es la única ruta del cliente. */
  @Roles(Role.CLIENTE)
  @Get('me/active')
  findActive(@CurrentUser() user: JwtPayload) {
    return this.routinesService.findActive(user.sub);
  }

  @Get()
  findByCliente(@Query() { clienteId }: FilterRoutinesDto) {
    return this.routinesService.findByCliente(clienteId);
  }
}

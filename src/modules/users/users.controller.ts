<<<<<<< HEAD
import { Controller, Get, UseGuards } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/index.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { UsersService } from './users.service.js';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('clientes')
  @Roles(Role.ADMIN)
  findAllClientes() {
    return this.usersService.findAllClientes();
=======
import { Controller, Get } from '@nestjs/common';
import { Role } from '../../common/enums/index.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(Role.ADMIN)
  @Get('clientes')
  findClientes() {
    return this.usersService.findClientes();
>>>>>>> julian
  }
}

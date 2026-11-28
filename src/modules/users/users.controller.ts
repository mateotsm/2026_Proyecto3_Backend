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
  }
}

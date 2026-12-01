import { Body, Controller, Get, Post } from '@nestjs/common';
import { Role } from '../../common/enums/index.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { RegisterWeightDto } from './dto/register-weight.dto.js';
import { ImcService } from './imc.service.js';

@Roles(Role.CLIENTE)
@Controller('imc')
export class ImcController {
  constructor(private readonly imcService: ImcService) {}

  @Post()
  register(
    @Body() { pesoKg }: RegisterWeightDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.imcService.register(user.sub, pesoKg);
  }

  @Get('me')
  findHistory(@CurrentUser() user: JwtPayload) {
    return this.imcService.findHistory(user.sub);
  }
}

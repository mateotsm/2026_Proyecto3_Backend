import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums/index.js';

export const ROLES_KEY = 'roles';

/**
 * Declara los roles autorizados para acceder a un controlador o endpoint.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

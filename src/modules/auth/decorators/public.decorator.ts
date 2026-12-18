import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
/** Marca una ruta accesible sin token. Todas las demás lo exigen. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

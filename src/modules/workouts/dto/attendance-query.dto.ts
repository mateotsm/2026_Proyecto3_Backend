import { IsISO8601, IsOptional, IsUUID, Matches } from 'class-validator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class AttendanceQueryDto {
  @IsUUID()
  clienteId: string;

  @IsOptional()
  @Matches(DATE, { message: 'La fecha "desde" debe ser AAAA-MM-DD' })
  @IsISO8601({ strict: true }, { message: 'La fecha "desde" no existe' })
  desde?: string;

  @IsOptional()
  @Matches(DATE, { message: 'La fecha "hasta" debe ser AAAA-MM-DD' })
  @IsISO8601({ strict: true }, { message: 'La fecha "hasta" no existe' })
  hasta?: string;
}

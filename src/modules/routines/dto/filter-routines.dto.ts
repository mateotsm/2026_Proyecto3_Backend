import { IsUUID } from 'class-validator';

export class FilterRoutinesDto {
  @IsUUID()
  clienteId: string;
}

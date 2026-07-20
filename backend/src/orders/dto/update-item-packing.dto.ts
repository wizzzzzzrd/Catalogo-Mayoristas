import { IsInt, Min } from 'class-validator';

export class UpdateItemPackingDto {
  @IsInt({ message: 'La cantidad armada debe ser un número entero' })
  @Min(0, { message: 'La cantidad armada no puede ser negativa' })
  packedQuantity: number;
}

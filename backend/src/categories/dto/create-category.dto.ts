import { IsString, IsOptional, MinLength, IsEnum } from 'class-validator';

export enum InventoryModeDto {
  TRACKED = 'TRACKED',
  UNLIMITED = 'UNLIMITED',
}

export class CreateCategoryDto {
  @IsString({ message: 'El nombre debe ser texto' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  name: string;

  @IsOptional()
  @IsString({ message: 'La categoría padre no es válida' })
  parentId?: string;

  @IsOptional()
  @IsEnum(InventoryModeDto, { message: 'El modo de inventario no es válido' })
  defaultInventoryMode?: InventoryModeDto;
}

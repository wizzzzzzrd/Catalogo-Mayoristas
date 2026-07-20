import { IsString, MinLength, IsArray, ArrayMinSize } from 'class-validator';

export class CreateVariantGroupDto {
  @IsString({ message: 'La categoría no es válida' })
  categoryId: string;

  @IsString({ message: 'El nombre debe ser texto' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  name: string;

  @IsArray({ message: 'Las opciones deben ser una lista' })
  @ArrayMinSize(1, { message: 'Debes agregar al menos una opción' })
  @IsString({ each: true, message: 'Cada opción debe ser texto' })
  options: string[];
}

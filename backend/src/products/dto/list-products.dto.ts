import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ListProductsDto {
  @IsOptional()
  @IsString({ message: 'El cursor no es válido' })
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La cantidad a mostrar debe ser un número entero' })
  @Min(1, { message: 'La cantidad a mostrar debe ser al menos 1' })
  take?: number;

  @IsOptional()
  @IsString({ message: 'La categoría no es válida' })
  categoryId?: string;

  @IsOptional()
  @IsString({ message: 'La búsqueda no es válida' })
  search?: string;
}

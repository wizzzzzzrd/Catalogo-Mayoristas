import { IsString, IsBoolean } from 'class-validator';

export class SetProductVariantDto {
  @IsString({ message: 'La opción de variante no es válida' })
  variantOptionId: string;

  @IsBoolean({ message: 'El estado activo/inactivo no es válido' })
  isActive: boolean;
}

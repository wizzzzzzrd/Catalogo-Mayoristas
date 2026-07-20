import {
  IsString,
  IsOptional,
  IsNumber,
  IsInt,
  Min,
  Max,
  IsEnum,
  MinLength,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum InventoryModeDto {
  TRACKED = 'TRACKED',
  UNLIMITED = 'UNLIMITED',
}

export enum ProductUnitTypeDto {
  PIECE = 'PIECE',
  BOX = 'BOX',
}

export enum CustomerTypeDto {
  GUEST = 'GUEST',
  REGULAR = 'REGULAR',
  WHOLESALE = 'WHOLESALE',
  VIP = 'VIP',
}

class VolumeDiscountRuleDto {
  @IsInt({ message: 'La cantidad mínima debe ser un número entero' })
  @Min(1, { message: 'La cantidad mínima debe ser al menos 1' })
  minQuantity: number;

  @IsNumber({}, { message: 'El porcentaje debe ser un número' })
  @Min(0, { message: 'El porcentaje no puede ser negativo' })
  @Max(100, { message: 'El porcentaje no puede ser mayor a 100' })
  percentage: number;
}

class CustomerTypeDiscountRuleDto {
  @IsEnum(CustomerTypeDto, { message: 'El tipo de cliente no es válido' })
  customerType: CustomerTypeDto;

  @IsNumber({}, { message: 'El porcentaje debe ser un número' })
  @Min(0, { message: 'El porcentaje no puede ser negativo' })
  @Max(100, { message: 'El porcentaje no puede ser mayor a 100' })
  percentage: number;
}

export class CreateProductDto {
  @IsString({ message: 'El SKU debe ser texto' })
  @MinLength(1, { message: 'El SKU es obligatorio' })
  sku: string;

  @IsString({ message: 'El título debe ser texto' })
  @MinLength(2, { message: 'El título debe tener al menos 2 caracteres' })
  title: string;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser texto' })
  description?: string;

  @IsOptional()
  @IsString({ message: 'La categoría no es válida' })
  categoryId?: string;

  @IsNumber({}, { message: 'El precio base debe ser un número' })
  basePrice: number;

  @IsOptional()
  @IsInt({ message: 'El pedido mínimo debe ser un número entero' })
  @Min(1, { message: 'El pedido mínimo debe ser al menos 1' })
  moqQuantity?: number;

  @IsOptional()
  @IsEnum(ProductUnitTypeDto, { message: 'La unidad de venta no es válida' })
  unitType?: ProductUnitTypeDto;

  @IsOptional()
  @IsInt({ message: 'Las piezas por caja deben ser un número entero' })
  @Min(1, { message: 'Las piezas por caja deben ser al menos 1' })
  piecesPerBox?: number;

  @IsOptional()
  @IsArray({ message: 'Los descuentos por volumen deben ser una lista' })
  @ValidateNested({ each: true })
  @Type(() => VolumeDiscountRuleDto)
  volumeDiscounts?: VolumeDiscountRuleDto[];

  @IsOptional()
  @IsArray({
    message: 'Los descuentos por tipo de cliente deben ser una lista',
  })
  @ValidateNested({ each: true })
  @Type(() => CustomerTypeDiscountRuleDto)
  customerTypeDiscounts?: CustomerTypeDiscountRuleDto[];

  @IsOptional()
  @IsArray({ message: 'La visibilidad debe ser una lista' })
  @IsEnum(CustomerTypeDto, {
    each: true,
    message: 'Alguno de los tipos de cliente en visibilidad no es válido',
  })
  visibleTo?: CustomerTypeDto[];

  @IsOptional()
  @IsEnum(InventoryModeDto, { message: 'El modo de inventario no es válido' })
  inventoryMode?: InventoryModeDto;

  @IsOptional()
  @IsInt({ message: 'El stock debe ser un número entero' })
  stockQuantity?: number;

  @IsOptional()
  @IsString({ message: 'El color debe ser texto' })
  color?: string;

  @IsOptional()
  @IsString({ message: 'El color en hexadecimal no es válido' })
  colorHex?: string;
}

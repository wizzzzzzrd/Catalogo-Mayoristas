import {
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum PaymentMethodDto {
  TRANSFER = 'TRANSFER',
  CASH_ON_DELIVERY = 'CASH_ON_DELIVERY',
  LAYAWAY = 'LAYAWAY',
  CARD_OFFLINE = 'CARD_OFFLINE',
}

export class OrderItemInput {
  @IsString({ message: 'El producto no es válido' })
  productId: string;

  @IsOptional()
  @IsArray({ message: 'Las variantes deben ser una lista' })
  @IsString({ each: true, message: 'Alguna variante no es válida' })
  variantOptionIds?: string[];

  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser al menos 1' })
  quantity: number;
}

export class CreateOrderDto {
  @IsString({ message: 'El cliente no es válido' })
  clientId: string;

  @IsEnum(PaymentMethodDto, { message: 'El método de pago no es válido' })
  paymentMethod: PaymentMethodDto;

  @IsOptional()
  @IsString({ message: 'El punto de entrega no es válido' })
  deliverySlotId?: string;

  @IsArray({ message: 'Los productos del pedido deben ser una lista' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemInput)
  items: OrderItemInput[];
}

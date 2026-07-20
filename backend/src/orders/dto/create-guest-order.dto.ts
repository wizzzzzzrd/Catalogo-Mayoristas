import {
  IsString,
  IsEnum,
  IsOptional,
  IsArray,
  ValidateNested,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethodDto, OrderItemInput } from './create-order.dto';

export class CreateGuestOrderDto {
  @IsOptional()
  @IsString({ message: 'El nombre debe ser texto' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  clientName?: string;

  @IsOptional()
  @IsString({ message: 'El teléfono debe ser texto' })
  @MinLength(7, { message: 'El teléfono debe tener al menos 7 dígitos' })
  clientPhone?: string;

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

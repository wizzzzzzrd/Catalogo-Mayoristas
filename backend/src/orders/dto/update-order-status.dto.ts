import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum OrderStatusDto {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  PAYMENT_IN_REVIEW = 'PAYMENT_IN_REVIEW',
  PREPARING = 'PREPARING',
  READY_FOR_PICKUP = 'READY_FOR_PICKUP',
  SHIPPED = 'SHIPPED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatusDto, { message: 'El estado del pedido no es válido' })
  status: OrderStatusDto;

  @IsOptional()
  @IsString({ message: 'El motivo debe ser texto' })
  rejectionReason?: string;
}

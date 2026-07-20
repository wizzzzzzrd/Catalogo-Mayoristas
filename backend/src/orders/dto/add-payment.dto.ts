import { IsNumber, Min } from 'class-validator';

export class AddPaymentDto {
  @IsNumber({}, { message: 'El monto debe ser un número' })
  @Min(0.01, { message: 'El monto debe ser mayor a cero' })
  amount: number;
}

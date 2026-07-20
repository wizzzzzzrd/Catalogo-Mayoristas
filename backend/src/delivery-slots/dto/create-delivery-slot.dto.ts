import { IsString, IsInt, Min, Max, MinLength } from 'class-validator';

export class CreateDeliverySlotDto {
  @IsString({ message: 'La etiqueta debe ser texto' })
  @MinLength(2, { message: 'La etiqueta debe tener al menos 2 caracteres' })
  label: string;

  @IsInt({ message: 'El día debe ser un número entero' })
  @Min(0, { message: 'El día debe estar entre 0 (domingo) y 6 (sábado)' })
  @Max(6, { message: 'El día debe estar entre 0 (domingo) y 6 (sábado)' })
  dayOfWeek: number;

  @IsString({ message: 'La hora de inicio no es válida' })
  startTime: string;

  @IsString({ message: 'La hora de fin no es válida' })
  endTime: string;
}

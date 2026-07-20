import { PartialType } from '@nestjs/mapped-types';
import { CreateClientDto } from './create-client.dto';
import { IsOptional, IsBoolean, IsEnum } from 'class-validator';

export enum CustomerTypeDto {
  REGULAR = 'REGULAR',
  WHOLESALE = 'WHOLESALE',
  VIP = 'VIP',
}

export class UpdateClientDto extends PartialType(CreateClientDto) {
  @IsOptional()
  @IsBoolean({ message: 'El apartado debe ser verdadero o falso' })
  layawayEnabled?: boolean;

  @IsOptional()
  @IsEnum(CustomerTypeDto, { message: 'El tipo de cliente no es válido' })
  customerType?: CustomerTypeDto;
}

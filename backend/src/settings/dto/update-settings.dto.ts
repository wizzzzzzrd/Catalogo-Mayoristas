import { IsOptional, IsString, IsEnum } from 'class-validator';

export enum InventoryPolicyDto {
  HYBRID = 'HYBRID',
  TRACKED = 'TRACKED',
  UNLIMITED = 'UNLIMITED',
}

export class UpdateSettingsDto {
  @IsOptional()
  @IsEnum(InventoryPolicyDto, {
    message: 'La política de inventario no es válida',
  })
  inventoryPolicy?: InventoryPolicyDto;

  @IsOptional()
  @IsString({ message: 'El número de WhatsApp no es válido' })
  whatsappNumber?: string;

  @IsOptional()
  @IsString({ message: 'El texto del anuncio no es válido' })
  announcementText?: string;

  @IsOptional()
  paymentConfig?: Record<string, any>;
}

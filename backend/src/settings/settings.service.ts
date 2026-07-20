import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async getSettings(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tienda no encontrada');
    return {
      inventoryPolicy: tenant.inventoryPolicy,
      whatsappNumber: tenant.whatsappNumber,
      announcementText: tenant.announcementText,
      paymentConfig: tenant.paymentConfig,
    };
  }

  async updateSettings(tenantId: string, dto: UpdateSettingsDto) {
    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: dto as any,
    });
    return {
      inventoryPolicy: tenant.inventoryPolicy,
      whatsappNumber: tenant.whatsappNumber,
      announcementText: tenant.announcementText,
      paymentConfig: tenant.paymentConfig,
    };
  }
}

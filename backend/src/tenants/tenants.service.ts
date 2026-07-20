import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  async findBySlugOrThrow(slug: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { slug } });
    if (!tenant) throw new NotFoundException('Tienda no encontrada');
    return tenant;
  }

  async getPublicInfo(slug: string) {
    const tenant = await this.findBySlugOrThrow(slug);
    return {
      name: tenant.name,
      whatsappNumber: tenant.whatsappNumber,
      announcementText: tenant.announcementText,
      paymentConfig: tenant.paymentConfig,
    };
  }
}

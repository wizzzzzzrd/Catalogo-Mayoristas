import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { TenantsService } from '../tenants/tenants.service';
import { PrismaService } from '../prisma/prisma.service';

@UseGuards(JwtAuthGuard)
@Controller('public/:slug/my-orders')
export class ClientOrdersController {
  constructor(
    private tenantsService: TenantsService,
    private prisma: PrismaService,
  ) {}

  @Get()
  async findMyOrders(@Param('slug') slug: string, @CurrentUser() user: any) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);

    const client = await this.prisma.client.findFirst({
      where: { tenantId: tenant.id, userId: user.userId },
    });
    if (!client) return [];

    return this.prisma.order.findMany({
      where: { tenantId: tenant.id, clientId: client.id },
      include: {
        items: {
          include: {
            product: { include: { images: true } },
            variants: { include: { variantOption: true } },
          },
        },
        deliverySlot: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

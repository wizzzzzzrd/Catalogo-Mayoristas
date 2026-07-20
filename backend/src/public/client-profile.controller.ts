import {
  Controller,
  Get,
  Param,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { TenantsService } from '../tenants/tenants.service';
import { PrismaService } from '../prisma/prisma.service';

@UseGuards(JwtAuthGuard)
@Controller('public/:slug/me')
export class ClientProfileController {
  constructor(
    private tenantsService: TenantsService,
    private prisma: PrismaService,
  ) {}

  @Get()
  async getProfile(@Param('slug') slug: string, @CurrentUser() user: any) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    const client = await this.prisma.client.findFirst({
      where: { tenantId: tenant.id, userId: user.userId },
    });
    if (!client) throw new NotFoundException('Cuenta de cliente no encontrada');
    return client;
  }
}

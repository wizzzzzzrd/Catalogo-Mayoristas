import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TenantsService } from '../tenants/tenants.service';
import { ProductsService } from '../products/products.service';
import { DeliverySlotsService } from '../delivery-slots/delivery-slots.service';
import { OrdersService } from '../orders/orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { ListProductsDto } from '../products/dto/list-products.dto';
import { CreateGuestOrderDto } from '../orders/dto/create-guest-order.dto';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CategoriesService } from '../categories/categories.service';

@Controller('public/:slug')
export class PublicController {
  constructor(
    private tenantsService: TenantsService,
    private productsService: ProductsService,
    private deliverySlotsService: DeliverySlotsService,
    private ordersService: OrdersService,
    private prisma: PrismaService,
    private categoriesService: CategoriesService,
  ) {}

  private async resolveViewerType(
    tenantId: string,
    maybeUser: { userId: string } | null,
  ): Promise<string> {
    if (!maybeUser) return 'GUEST';
    const client = await this.prisma.client.findFirst({
      where: { tenantId, userId: maybeUser.userId },
    });
    return client?.customerType ?? 'GUEST';
  }

  @Get()
  async getTenantInfo(@Param('slug') slug: string) {
    return this.tenantsService.getPublicInfo(slug);
  }

  @Get('categories')
  async getCategories(@Param('slug') slug: string) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    return this.categoriesService.findPublicTree(tenant.id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('products')
  async listProducts(
    @Param('slug') slug: string,
    @Query() query: ListProductsDto,
    @CurrentUser() maybeUser: { userId: string } | null,
  ) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    const viewerType = await this.resolveViewerType(tenant.id, maybeUser);
    return this.productsService.findAll(tenant.id, query, viewerType);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get('products/:id')
  async getProduct(
    @Param('slug') slug: string,
    @Param('id') id: string,
    @CurrentUser() maybeUser: { userId: string } | null,
  ) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    const viewerType = await this.resolveViewerType(tenant.id, maybeUser);
    return this.productsService.findOne(tenant.id, id, viewerType);
  }

  @Get('delivery-slots')
  async listSlots(@Param('slug') slug: string) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    return this.deliverySlotsService.findAll(tenant.id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Post('orders')
  async createOrder(
    @Param('slug') slug: string,
    @Body() dto: CreateGuestOrderDto,
    @CurrentUser() maybeUser: { userId: string } | null,
  ) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    return this.ordersService.createGuestOrder(
      tenant.id,
      dto,
      maybeUser?.userId,
    );
  }
}

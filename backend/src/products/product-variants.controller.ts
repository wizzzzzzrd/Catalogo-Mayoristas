import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from './products.service';
import { SetProductVariantDto } from './dto/set-product-variant.dto';

@UseGuards(JwtAuthGuard)
@Controller('products/:id/variants')
export class ProductVariantsController {
  constructor(
    private prisma: PrismaService,
    private productsService: ProductsService,
  ) {}

  @Post()
  async setVariant(
    @CurrentUser() user: any,
    @Param('id') productId: string,
    @Body() dto: SetProductVariantDto,
  ) {
    await this.productsService.findOne(user.tenantId, productId); // valida que el producto es de este tenant

    return this.prisma.productVariant.upsert({
      where: {
        productId_variantOptionId: {
          productId,
          variantOptionId: dto.variantOptionId,
        },
      },
      create: {
        productId,
        variantOptionId: dto.variantOptionId,
        isActive: dto.isActive,
      },
      update: { isActive: dto.isActive },
    });
  }
}

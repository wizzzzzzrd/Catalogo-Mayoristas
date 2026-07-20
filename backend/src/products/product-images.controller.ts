import {
  Controller,
  Post,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ProductsService } from './products.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { PrismaService } from '../prisma/prisma.service';

@UseGuards(JwtAuthGuard)
@Controller('products/:id/images')
export class ProductImagesController {
  constructor(
    private productsService: ProductsService,
    private cloudinary: CloudinaryService,
    private prisma: PrismaService,
  ) {}

  @Post()
  @UseInterceptors(FilesInterceptor('images', 5))
  async upload(
    @CurrentUser() user: any,
    @Param('id') productId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Debes subir al menos una imagen');
    }

    const product = await this.productsService.findOne(
      user.tenantId,
      productId,
    );

    const existingCount = product.images.length;
    if (existingCount + files.length > 5) {
      throw new BadRequestException(
        `Este producto ya tiene ${existingCount} imágenes. El máximo permitido es 5.`,
      );
    }

    const uploads = await Promise.all(
      files.map((file) =>
        this.cloudinary.uploadImage(
          file.buffer,
          `tenants/${user.tenantId}/products`,
        ),
      ),
    );

    const images = await this.prisma.$transaction(
      uploads.map((result, index) =>
        this.prisma.productImage.create({
          data: {
            productId,
            url: result.secure_url,
            position: existingCount + index,
          },
        }),
      ),
    );

    return images;
  }
  @Delete(':imageId')
  async remove(
    @CurrentUser() user: any,
    @Param('id') productId: string,
    @Param('imageId') imageId: string,
  ) {
    await this.productsService.findOne(user.tenantId, productId);

    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
    if (!image) throw new NotFoundException('Imagen no encontrada');

    await this.prisma.productImage.delete({ where: { id: imageId } });
    return { deleted: true };
  }
}

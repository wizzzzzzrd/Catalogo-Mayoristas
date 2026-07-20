import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { ProductImagesController } from './product-images.controller';
import { ProductVariantsController } from './product-variants.controller';
import { CloudinaryModule } from '../cloudinary/cloudinary.module';

@Module({
  imports: [CloudinaryModule],
  providers: [ProductsService],
  controllers: [
    ProductsController,
    ProductImagesController,
    ProductVariantsController,
  ],
  exports: [ProductsService],
})
export class ProductsModule {}

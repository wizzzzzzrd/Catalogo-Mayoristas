import { Module } from '@nestjs/common';
import { PublicController } from './public.controller';
import { PublicAuthController } from './public-auth.controller';
import { ClientOrdersController } from './client-orders.controller';
import { ClientProfileController } from './client-profile.controller';
import { ClientAuthService } from './client-auth.service';
import { TenantsModule } from '../tenants/tenants.module';
import { ProductsModule } from '../products/products.module';
import { DeliverySlotsModule } from '../delivery-slots/delivery-slots.module';
import { OrdersModule } from '../orders/orders.module';
import { AuthModule } from '../auth/auth.module';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [
    TenantsModule,
    ProductsModule,
    DeliverySlotsModule,
    OrdersModule,
    AuthModule,
    CategoriesModule,
  ],
  controllers: [
    PublicController,
    PublicAuthController,
    ClientOrdersController,
    ClientProfileController,
  ],
  providers: [ClientAuthService],
})
export class PublicModule {}

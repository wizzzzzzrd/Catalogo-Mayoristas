import { Module } from '@nestjs/common';
import { VariantGroupsService } from './variant-groups.service';
import { VariantGroupsController } from './variant-groups.controller';

@Module({
  providers: [VariantGroupsService],
  controllers: [VariantGroupsController],
})
export class VariantGroupsModule {}

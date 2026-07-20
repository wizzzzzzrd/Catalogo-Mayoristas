import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { VariantGroupsService } from './variant-groups.service';
import { CreateVariantGroupDto } from './dto/create-variant-group.dto';

@UseGuards(JwtAuthGuard)
@Controller('variant-groups')
export class VariantGroupsController {
  constructor(private variantGroupsService: VariantGroupsService) {}

  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateVariantGroupDto) {
    return this.variantGroupsService.create(user.tenantId, dto);
  }

  @Get()
  findByCategory(
    @CurrentUser() user: any,
    @Query('categoryId') categoryId: string,
  ) {
    return this.variantGroupsService.findByCategory(user.tenantId, categoryId);
  }
}

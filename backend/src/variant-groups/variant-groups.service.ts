import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVariantGroupDto } from './dto/create-variant-group.dto';

@Injectable()
export class VariantGroupsService {
  constructor(private prisma: PrismaService) {}

  create(tenantId: string, dto: CreateVariantGroupDto) {
    return this.prisma.variantGroup.create({
      data: {
        tenantId,
        categoryId: dto.categoryId,
        name: dto.name,
        options: {
          create: dto.options.map((value, index) => ({
            value,
            position: index,
          })),
        },
      },
      include: { options: true },
    });
  }

  findByCategory(tenantId: string, categoryId: string) {
    return this.prisma.variantGroup.findMany({
      where: { tenantId, categoryId },
      include: { options: true },
    });
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  create(tenantId: string, dto: CreateCategoryDto) {
    return this.prisma.category.create({
      data: { ...dto, tenantId } as any,
    });
  }

  findAll(tenantId: string) {
    return this.prisma.category.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findFirst({
      where: { id, tenantId },
    });
    if (!category) throw new NotFoundException('Categoría no encontrada');

    return this.prisma.category.update({
      where: { id },
      data: dto,
    });
  }

  async findPublicTree(tenantId: string) {
    const categories = await this.prisma.category.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    });

    const withImage = await Promise.all(
      categories.map(async (cat) => {
        const product = await this.prisma.product.findFirst({
          where: { tenantId, categoryId: cat.id, isActive: true },
          orderBy: { createdAt: 'desc' },
          include: { images: { take: 1, orderBy: { position: 'asc' } } },
        });
        return { ...cat, imageUrl: product?.images[0]?.url ?? null };
      }),
    );

    const roots = withImage.filter((c) => !c.parentId);
    const childrenOf = (id: string) =>
      withImage.filter((c) => c.parentId === id);

    return roots.map((root) => {
      const children = childrenOf(root.id);
      const rootImage =
        root.imageUrl ?? children.find((c) => c.imageUrl)?.imageUrl ?? null;

      return {
        id: root.id,
        name: root.name,
        imageUrl: rootImage,
        children: children.map((child) => ({
          id: child.id,
          name: child.name,
          imageUrl: child.imageUrl,
        })),
      };
    });
  }
}

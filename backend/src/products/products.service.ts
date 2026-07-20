import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ListProductsDto } from './dto/list-products.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  create(tenantId: string, dto: CreateProductDto) {
    return this.prisma.product.create({
      data: { ...dto, tenantId } as any,
      include: {
        images: true,
        variants: {
          include: { variantOption: { include: { variantGroup: true } } },
        },
      },
    });
  }

  async findAll(tenantId: string, query: ListProductsDto, viewerType?: string) {
    const take = query.take ?? 20;

    const extraFilters = viewerType
      ? [
          {
            OR: [
              { visibleTo: { isEmpty: true } },
              { visibleTo: { has: viewerType as any } },
            ],
          },
          { OR: [{ categoryId: null }, { category: { isActive: true } }] },
        ]
      : [];

    const products = await this.prisma.product.findMany({
      where: {
        tenantId,
        isActive: true,
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(query.search
          ? {
              OR: [
                { title: { contains: query.search, mode: 'insensitive' } },
                { sku: { contains: query.search, mode: 'insensitive' } },
                {
                  description: { contains: query.search, mode: 'insensitive' },
                },
              ],
            }
          : {}),
        AND: extraFilters,
      },
      include: {
        images: true,
        variants: {
          include: { variantOption: { include: { variantGroup: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: take + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = products.length > take;
    const items = hasMore ? products.slice(0, take) : products;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    return { items, nextCursor };
  }
  async findOne(tenantId: string, id: string, viewerType?: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, tenantId },
      include: {
        images: true,
        category: true,
        variants: {
          include: { variantOption: { include: { variantGroup: true } } },
        },
      },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');

    if (viewerType) {
      const notVisibleForType =
        product.visibleTo.length > 0 &&
        !product.visibleTo.includes(viewerType as any);
      const categoryInactive = product.category
        ? !product.category.isActive
        : false;

      if (notVisibleForType || categoryInactive) {
        throw new NotFoundException('Producto no encontrado');
      }
    }

    let colorSiblings: any[] = [];
    if (product.colorGroupId) {
      colorSiblings = await this.prisma.product.findMany({
        where: {
          tenantId,
          colorGroupId: product.colorGroupId,
          isActive: true,
          id: { not: product.id },
        },
        select: {
          id: true,
          color: true,
          colorHex: true,
          images: { take: 1, orderBy: { position: 'asc' } },
        },
      });
    }

    return { ...product, colorSiblings };
  }

  async linkColorSibling(
    tenantId: string,
    productId: string,
    targetProductId: string,
  ) {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId },
    });
    if (!product) throw new NotFoundException('Producto no encontrado');

    const target = await this.prisma.product.findFirst({
      where: { id: targetProductId, tenantId },
    });
    if (!target)
      throw new NotFoundException('Producto a vincular no encontrado');

    const groupId = product.colorGroupId ?? target.colorGroupId ?? productId;

    await this.prisma.product.updateMany({
      where: { id: { in: [productId, targetProductId] } },
      data: { colorGroupId: groupId },
    });

    return { linked: true, colorGroupId: groupId };
  }

  async update(tenantId: string, id: string, dto: UpdateProductDto) {
    await this.findOne(tenantId, id);
    return this.prisma.product.update({
      where: { id },
      data: dto as any,
      include: {
        images: true,
        variants: {
          include: { variantOption: { include: { variantGroup: true } } },
        },
      },
    });
  }
}

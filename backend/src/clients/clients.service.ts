import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

  create(tenantId: string, dto: CreateClientDto) {
    return this.prisma.client.create({ data: { ...dto, tenantId } });
  }

  async findAll(
    tenantId: string,
    query: { cursor?: string; take?: number; search?: string } = {},
  ) {
    const take = query.take ?? 20;

    const clients = await this.prisma.client.findMany({
      where: {
        tenantId,
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { phone: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { name: 'asc' },
      take: take + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = clients.length > take;
    const items = hasMore ? clients.slice(0, take) : clients;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    return { items, nextCursor };
  }

  async update(tenantId: string, id: string, dto: UpdateClientDto) {
    const client = await this.prisma.client.findFirst({
      where: { id, tenantId },
    });
    if (!client) throw new NotFoundException('Cliente no encontrado');
    return this.prisma.client.update({ where: { id }, data: dto as any });
  }
}

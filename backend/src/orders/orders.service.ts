import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { OrderStatus, OrderFlowType, Client } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CreateGuestOrderDto } from './dto/create-guest-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

const TRANSITIONS_BY_FLOW: Record<
  OrderFlowType,
  Record<OrderStatus, OrderStatus[]>
> = {
  PAYMENT_FIRST: {
    PENDING_PAYMENT: ['PAYMENT_IN_REVIEW', 'CANCELLED'],
    PAYMENT_IN_REVIEW: ['PREPARING', 'CANCELLED'],
    PREPARING: ['READY_FOR_PICKUP', 'SHIPPED', 'CANCELLED'],
    READY_FOR_PICKUP: ['COMPLETED'],
    SHIPPED: ['COMPLETED'],
    COMPLETED: [],
    CANCELLED: [],
  },
  PACK_FIRST: {
    PENDING_PAYMENT: [],
    PREPARING: ['PAYMENT_IN_REVIEW', 'CANCELLED'],
    PAYMENT_IN_REVIEW: ['READY_FOR_PICKUP', 'SHIPPED', 'CANCELLED'],
    READY_FOR_PICKUP: ['COMPLETED'],
    SHIPPED: ['COMPLETED'],
    COMPLETED: [],
    CANCELLED: [],
  },
};

interface OrderInput {
  paymentMethod: string;
  deliverySlotId?: string;
  items: { productId: string; variantOptionIds?: string[]; quantity: number }[];
}

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateOrderDto) {
    const client = await this.prisma.client.findFirst({
      where: { id: dto.clientId, tenantId },
    });
    if (!client) throw new NotFoundException('Cliente no encontrado');

    return this.createForClient(tenantId, client, dto);
  }

  async createGuestOrder(
    tenantId: string,
    dto: CreateGuestOrderDto,
    authenticatedUserId?: string,
  ) {
    let client;

    if (authenticatedUserId) {
      client = await this.prisma.client.findFirst({
        where: { tenantId, userId: authenticatedUserId },
      });
      if (!client)
        throw new NotFoundException('Cuenta de cliente no encontrada');
    } else {
      if (!dto.clientName || !dto.clientPhone) {
        throw new BadRequestException(
          'Nombre y teléfono son obligatorios para pedidos sin cuenta',
        );
      }

      client = await this.prisma.client.findFirst({
        where: { tenantId, phone: dto.clientPhone },
      });

      if (!client) {
        client = await this.prisma.client.create({
          data: { tenantId, name: dto.clientName, phone: dto.clientPhone },
        });
      }
    }

    return this.createForClient(tenantId, client, dto);
  }

  private calculateUnitPrice(
    product: any,
    quantity: number,
    customerType: string,
  ): number {
    const basePrice = Number(product.basePrice);
    let discountPct = 0;

    const customerRules: { customerType: string; percentage: number }[] =
      product.customerTypeDiscounts ?? [];
    const customerRule = customerRules.find(
      (r) => r.customerType === customerType,
    );
    if (customerRule) discountPct += customerRule.percentage;

    const volumeRules: { minQuantity: number; percentage: number }[] =
      product.volumeDiscounts ?? [];
    const applicableVolumeRules = volumeRules.filter(
      (r) => quantity >= r.minQuantity,
    );
    if (applicableVolumeRules.length > 0) {
      const bestVolumeRule = applicableVolumeRules.reduce((max, r) =>
        r.percentage > max.percentage ? r : max,
      );
      discountPct += bestVolumeRule.percentage;
    }

    discountPct = Math.min(discountPct, 100);
    return Number((basePrice * (1 - discountPct / 100)).toFixed(2));
  }

  private async createForClient(
    tenantId: string,
    client: Client,
    dto: OrderInput,
  ) {
    if (dto.paymentMethod === 'LAYAWAY' && !client.layawayEnabled) {
      throw new BadRequestException(
        'Este cliente no tiene habilitado el sistema de apartado',
      );
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tienda no encontrada');

    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, tenantId, isActive: true },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException(
        'Uno o más productos no existen o no están disponibles',
      );
    }

    let totalAmount = 0;
    const itemsData = dto.items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;

      if (item.quantity < product.moqQuantity) {
        throw new BadRequestException(
          `${product.title} requiere un mínimo de ${product.moqQuantity} piezas`,
        );
      }

      if (
        product.inventoryMode === 'TRACKED' &&
        (product.stockQuantity ?? 0) < item.quantity
      ) {
        throw new BadRequestException(
          `${product.title} no tiene suficiente inventario disponible`,
        );
      }

      const unitPrice = this.calculateUnitPrice(
        product,
        item.quantity,
        client.customerType,
      );
      totalAmount += unitPrice * item.quantity;

      return {
        productId: product.id,
        quantity: item.quantity,
        unitPrice,
        variants:
          item.variantOptionIds && item.variantOptionIds.length > 0
            ? {
                create: item.variantOptionIds.map((variantOptionId) => ({
                  variantOptionId,
                })),
              }
            : undefined,
      };
    });

    let flowType: OrderFlowType = 'PACK_FIRST';
    if (tenant.inventoryPolicy === 'HYBRID') {
      const allTracked = dto.items.every((item) => {
        const product = products.find((p) => p.id === item.productId)!;
        return product.inventoryMode === 'TRACKED';
      });
      flowType = allTracked ? 'PAYMENT_FIRST' : 'PACK_FIRST';
    }

    const initialStatus: OrderStatus =
      flowType === 'PAYMENT_FIRST' ? 'PENDING_PAYMENT' : 'PREPARING';

    const paymentDeadline =
      dto.paymentMethod === 'LAYAWAY'
        ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
        : null;

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          tenantId,
          clientId: client.id,
          paymentMethod: dto.paymentMethod as any,
          deliverySlotId: dto.deliverySlotId,
          status: initialStatus,
          flowType,
          totalAmount,
          paymentDeadline,
          items: { create: itemsData },
        },
        include: { items: true },
      });

      for (const item of itemsData) {
        const product = products.find((p) => p.id === item.productId)!;
        if (product.inventoryMode === 'TRACKED') {
          await tx.product.update({
            where: { id: product.id },
            data: { stockQuantity: { decrement: item.quantity } },
          });
        }
      }

      return order;
    });
  }

  findAll(
    tenantId: string,
    query: { cursor?: string; take?: number; search?: string } = {},
  ) {
    return this.findAllInternal(tenantId, query);
  }

  private async findAllInternal(
    tenantId: string,
    query: { cursor?: string; take?: number; search?: string },
  ) {
    const take = query.take ?? 20;

    const searchDate = query.search ? new Date(query.search) : null;
    const isValidDate = searchDate && !isNaN(searchDate.getTime());

    let dateFilter: any = null;
    if (isValidDate) {
      const start = new Date(
        Date.UTC(
          searchDate!.getUTCFullYear(),
          searchDate!.getUTCMonth(),
          searchDate!.getUTCDate(),
          0,
          0,
          0,
          0,
        ),
      );
      const end = new Date(
        Date.UTC(
          searchDate!.getUTCFullYear(),
          searchDate!.getUTCMonth(),
          searchDate!.getUTCDate(),
          23,
          59,
          59,
          999,
        ),
      );
      dateFilter = { createdAt: { gte: start, lte: end } };
    }

    const orders = await this.prisma.order.findMany({
      where: {
        tenantId,
        ...(query.search
          ? {
              OR: [
                { id: { contains: query.search, mode: 'insensitive' } },
                {
                  client: {
                    name: { contains: query.search, mode: 'insensitive' },
                  },
                },
                {
                  client: {
                    phone: { contains: query.search, mode: 'insensitive' },
                  },
                },
                ...(dateFilter ? [dateFilter] : []),
              ],
            }
          : {}),
      },
      include: {
        items: {
          include: {
            product: { include: { images: true } },
            variants: { include: { variantOption: true } },
          },
        },
        client: true,
        deliverySlot: true,
      },
      orderBy: { createdAt: 'desc' },
      take: take + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = orders.length > take;
    const items = hasMore ? orders.slice(0, take) : orders;
    const nextCursor = hasMore ? items[items.length - 1].id : null;

    return { items, nextCursor };
  }

  async countSince(tenantId: string, since: string) {
    const sinceDate = new Date(since);
    const count = await this.prisma.order.count({
      where: { tenantId, createdAt: { gt: sinceDate } },
    });
    return { count };
  }

  async findOne(tenantId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: {
        items: {
          include: {
            product: { include: { images: true } },
            variants: { include: { variantOption: true } },
          },
        },
        client: true,
        deliverySlot: true,
      },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    return order;
  }

  async updateStatus(tenantId: string, id: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');

    const allowed = TRANSITIONS_BY_FLOW[order.flowType][order.status] ?? [];
    if (!allowed.includes(dto.status as OrderStatus)) {
      throw new BadRequestException(
        `No se puede cambiar de "${order.status}" a "${dto.status}"`,
      );
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        status: dto.status as OrderStatus,
        rejectionReason:
          dto.status === 'CANCELLED' ? (dto.rejectionReason ?? 'OTHER') : null,
      },
    });
  }

  async addPayment(tenantId: string, id: string, amount: number) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');

    if (order.paymentMethod !== 'LAYAWAY') {
      throw new BadRequestException(
        'Este pedido no usa el sistema de apartado',
      );
    }

    const newPaid = Number(order.paidAmount) + amount;
    const total = Number(order.totalAmount);

    if (newPaid > total) {
      throw new BadRequestException('El monto excede el total del pedido');
    }

    return this.prisma.order.update({
      where: { id },
      data: { paidAmount: newPaid },
    });
  }

  async updateItemPacking(
    tenantId: string,
    orderId: string,
    itemId: string,
    packedQuantity: number,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
    });
    if (!order) throw new NotFoundException('Pedido no encontrado');

    if (order.status !== 'PREPARING') {
      throw new BadRequestException(
        'Solo se puede registrar el armado mientras el pedido está en preparación',
      );
    }

    const item = await this.prisma.orderItem.findFirst({
      where: { id: itemId, orderId },
    });
    if (!item) throw new NotFoundException('Producto del pedido no encontrado');

    if (packedQuantity > item.quantity) {
      throw new BadRequestException(
        'La cantidad armada no puede ser mayor a la cantidad pedida',
      );
    }

    return this.prisma.orderItem.update({
      where: { id: itemId },
      data: { packedQuantity },
    });
  }
}

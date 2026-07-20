import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrdersCleanupService {
  private readonly logger = new Logger(OrdersCleanupService.name);

  constructor(private prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async cancelStaleOrders() {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const staleOrders = await this.prisma.order.findMany({
      where: {
        status: { in: ['PENDING_PAYMENT', 'PAYMENT_IN_REVIEW'] },
        updatedAt: { lt: cutoff },
      },
      include: { items: { include: { product: true } } },
    });

    for (const order of staleOrders) {
      await this.prisma.$transaction(async (tx) => {
        for (const item of order.items) {
          if (item.product.inventoryMode === 'TRACKED') {
            await tx.product.update({
              where: { id: item.productId },
              data: { stockQuantity: { increment: item.quantity } },
            });
          }
        }

        await tx.order.update({
          where: { id: order.id },
          data: {
            status: 'CANCELLED',
            rejectionReason:
              'Pedido fuera de tiempo (cancelado automáticamente)',
          },
        });
      });

      this.logger.log(
        `Pedido ${order.id} cancelado automáticamente por falta de pago`,
      );
    }

    if (staleOrders.length > 0) {
      this.logger.log(
        `${staleOrders.length} pedido(s) cancelado(s) automáticamente`,
      );
    }
  }
}

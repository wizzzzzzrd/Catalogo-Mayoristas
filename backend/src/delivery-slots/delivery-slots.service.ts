import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateDeliverySlotDto } from "./dto/create-delivery-slot.dto";
import { UpdateDeliverySlotDto } from "./dto/update-delivery-slot.dto";

@Injectable()
export class DeliverySlotsService {
  constructor(private prisma: PrismaService) {}

  create(tenantId: string, dto: CreateDeliverySlotDto) {
    return this.prisma.deliverySlot.create({ data: { ...dto, tenantId } });
  }

  findAll(tenantId: string) {
    return this.prisma.deliverySlot.findMany({
      where: { tenantId, isActive: true },
      orderBy: { dayOfWeek: "asc" },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateDeliverySlotDto) {
    const slot = await this.prisma.deliverySlot.findFirst({
      where: { id, tenantId },
    });
    if (!slot) throw new NotFoundException("Slot no encontrado");
    return this.prisma.deliverySlot.update({ where: { id }, data: dto });
  }
}

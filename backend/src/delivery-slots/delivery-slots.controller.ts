import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { DeliverySlotsService } from "./delivery-slots.service";
import { CreateDeliverySlotDto } from "./dto/create-delivery-slot.dto";
import { UpdateDeliverySlotDto } from "./dto/update-delivery-slot.dto";

@UseGuards(JwtAuthGuard)
@Controller("delivery-slots")
export class DeliverySlotsController {
  constructor(private deliverySlotsService: DeliverySlotsService) {}

  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateDeliverySlotDto) {
    return this.deliverySlotsService.create(user.tenantId, dto);
  }

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.deliverySlotsService.findAll(user.tenantId);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: any,
    @Param("id") id: string,
    @Body() dto: UpdateDeliverySlotDto,
  ) {
    return this.deliverySlotsService.update(user.tenantId, id, dto);
  }
}

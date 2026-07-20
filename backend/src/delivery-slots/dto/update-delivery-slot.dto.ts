import { PartialType } from "@nestjs/mapped-types";
import { CreateDeliverySlotDto } from "./create-delivery-slot.dto";
import { IsOptional, IsBoolean } from "class-validator";

export class UpdateDeliverySlotDto extends PartialType(CreateDeliverySlotDto) {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

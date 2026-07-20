import {
  Body,
  Controller,
  Get,
  Query,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { ListOrdersDto } from './dto/list-orders.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { AddPaymentDto } from './dto/add-payment.dto';
import { UpdateItemPackingDto } from './dto/update-item-packing.dto';

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Post()
  create(@CurrentUser() user: any, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user.tenantId, dto);
  }

  @Get('count')
  countSince(@CurrentUser() user: any, @Query('since') since: string) {
    return this.ordersService.countSince(user.tenantId, since);
  }

  @Get()
  findAll(@CurrentUser() user: any, @Query() query: ListOrdersDto) {
    return this.ordersService.findAll(user.tenantId, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.ordersService.findOne(user.tenantId, id);
  }

  @Patch(':id/items/:itemId/packing')
  updateItemPacking(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateItemPackingDto,
  ) {
    return this.ordersService.updateItemPacking(
      user.tenantId,
      id,
      itemId,
      dto.packedQuantity,
    );
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(user.tenantId, id, dto);
  }

  @Patch(':id/payment')
  addPayment(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: AddPaymentDto,
  ) {
    return this.ordersService.addPayment(user.tenantId, id, dto.amount);
  }
}

import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { OrderService } from './order.service'
import { CreateOrderDto } from './dto/create-order.dto'

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @Post()
  create(@CurrentUser() u: { id: string }, @Body() dto: CreateOrderDto) {
    return this.orders.create(u.id, dto.productId, dto.channel)
  }

  @Get()
  listMine(@CurrentUser() u: { id: string }) {
    return this.orders.listMine(u.id)
  }

  @Get(':id')
  getOne(@CurrentUser() u: { id: string }, @Param('id') id: string) {
    return this.orders.getById(id, u.id)
  }
}

import {
  Body, Controller, DefaultValuePipe, Delete, Get, HttpCode,
  Param, ParseIntPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { AdminGuard } from '../common/admin.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { AdminService } from './admin.service'
import { UserService } from '../user/user.service'
import { OrderService } from '../order/order.service'
import { ProductService } from '../product/product.service'
import { CardKeyService } from '../cardkey/cardkey.service'
import { FeedbackService } from '../feedback/feedback.service'
import { CreateProductDto, UpdateProductDto } from './dto/product.dto'
import { BanDto, CreateBatchDto, RefundDto } from './dto/admin.dto'
import { ReplyFeedbackDto } from '../feedback/dto/feedback.dto'

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly users: UserService,
    private readonly orders: OrderService,
    private readonly products: ProductService,
    private readonly cardKeys: CardKeyService,
    private readonly feedback: FeedbackService,
  ) {}

  // ---- 仪表盘 ----
  @Get('stats/overview')
  statsOverview() {
    return this.admin.statsOverview()
  }

  @Get('stats/series')
  statsSeries(@Query('days', new DefaultValuePipe(30), ParseIntPipe) days = 30) {
    return this.admin.statsSeries(Math.min(Math.max(days, 7), 90))
  }

  // ---- 问题反馈 ----
  @Get('feedback')
  listFeedback(
    @Query('status') status?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page = 1,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize = 20,
  ) {
    return this.feedback.adminList({ status, page, pageSize: Math.min(pageSize, 100) })
  }

  @Post('feedback/:id/reply')
  @HttpCode(200)
  replyFeedback(@Param('id') id: string, @Body() dto: ReplyFeedbackDto) {
    return this.feedback.reply(id, dto.reply)
  }

  // ---- 用户 ----
  @Get('users')
  listUsers(
    @Query('query') query?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page = 1,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize = 20,
  ) {
    return this.users.adminList({ query, page, pageSize: Math.min(pageSize, 100) })
  }

  @Patch('users/:id/ban')
  banUser(@Param('id') id: string, @Body() dto: BanDto) {
    return this.users.setBanned(id, dto.banned)
  }

  // ---- 订单 ----
  @Get('orders')
  listOrders(
    @Query('status') status?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page = 1,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize = 20,
  ) {
    return this.orders.adminList({ status, page, pageSize: Math.min(pageSize, 100) })
  }

  @Post('orders/:id/mark-paid')
  @HttpCode(200)
  markPaid(@CurrentUser() u: { email: string }, @Param('id') id: string) {
    return this.admin.markPaidManually(id, u.email)
  }

  @Post('orders/:id/refund')
  @HttpCode(200)
  refund(@Param('id') id: string, @Body() dto: RefundDto) {
    return this.orders.refund(id, dto.reason)
  }

  // ---- 套餐 ----
  @Get('products')
  listProducts() {
    return this.products.adminList()
  }

  @Post('products')
  createProduct(@Body() dto: CreateProductDto) {
    return this.products.create(dto)
  }

  @Patch('products/:id')
  updateProduct(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto)
  }

  @Delete('products/:id')
  removeProduct(@Param('id') id: string) {
    return this.products.remove(id)
  }

  // ---- 卡密 ----
  @Get('cardkeys/batches')
  listBatches() {
    return this.cardKeys.listBatches()
  }

  @Post('cardkeys/batches')
  createBatch(@Body() dto: CreateBatchDto) {
    return this.cardKeys.createBatch(dto.productId, dto.count, dto.remark)
  }

  @Get('cardkeys')
  listKeys(
    @Query('batchId') batchId?: string,
    @Query('status') status?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page = 1,
    @Query('pageSize', new DefaultValuePipe(20), ParseIntPipe) pageSize = 20,
  ) {
    return this.cardKeys.listKeys({ batchId, status, page, pageSize: Math.min(pageSize, 100) })
  }

  @Post('cardkeys/:id/void')
  @HttpCode(200)
  voidKey(@Param('id') id: string) {
    return this.cardKeys.voidKey(id)
  }
}

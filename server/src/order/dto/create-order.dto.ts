import { IsIn, IsString } from 'class-validator'
export class CreateOrderDto {
  @IsString() productId!: string
  @IsIn(['cardkey', 'personal-qr', 'alipay-merchant', 'wechat-merchant', 'stripe', 'usdt']) channel!: string
}

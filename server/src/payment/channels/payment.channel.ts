export interface ChargeContext {
  orderId: string
  userId: string
  amountCents: number
  productId: string
  payload: Record<string, unknown>
}

export interface ChargeResult {
  status: 'paid' | 'pending' | 'failed'
  externalRef?: string
  durationDaysGranted?: number
  /** 所购套餐的会员档位（Product.level），markPaid 后写入 User.level */
  levelGranted?: string
  message?: string
}

export abstract class PaymentChannel {
  abstract readonly code: string
  abstract charge(ctx: ChargeContext): Promise<ChargeResult>
}

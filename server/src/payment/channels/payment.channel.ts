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
  message?: string
}

export abstract class PaymentChannel {
  abstract readonly code: string
  abstract charge(ctx: ChargeContext): Promise<ChargeResult>
}

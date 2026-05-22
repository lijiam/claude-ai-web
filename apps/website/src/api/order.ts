import { http } from './http'

export interface Order {
  id: string
  productId: string
  channel: string
  amountCents: number
  status: string
  createdAt: string
  paidAt: string | null
}

export const orderApi = {
  create: (productId: string, channel: string) =>
    http.post<Order>('/orders', { productId, channel }).then((r) => r.data),
  pay: (orderId: string, payload: Record<string, unknown>) =>
    http.post<Order>(`/orders/${orderId}/pay`, payload).then((r) => r.data),
  getOne: (orderId: string) => http.get<Order>(`/orders/${orderId}`).then((r) => r.data),
  listMine: () => http.get<Order[]>('/orders').then((r) => r.data),
}

import { http } from './http'

export interface AdminStats {
  totalUsers: number
  activeMembers: number
  totalOrders: number
  paidOrders: number
  gmvCents: number
  monthGmvCents: number
  unusedCardKeys: number
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface AdminUser {
  id: string
  email: string
  level: string
  membershipUntil: string | null
  banned: boolean
  createdAt: string
  _count: { orders: number }
}

export interface AdminOrder {
  id: string
  userId: string
  productId: string
  channel: string
  amountCents: number
  status: string
  externalRef: string | null
  paidAt: string | null
  metadata: { refund?: { refundCents: number; remainingDays: number; feePct: number } } | null
  createdAt: string
  user: { email: string }
  product: { name: string; code: string; durationDays: number }
}

export interface AdminProduct {
  id: string
  code: string
  name: string
  nameEn: string
  description: string
  priceCents: number
  durationDays: number
  level: string
  visible: boolean
  sortOrder: number
  createdAt: string
  _count: { orders: number; cardKeys: number }
}

export interface ProductInput {
  code: string
  name: string
  nameEn: string
  description: string
  priceCents: number
  durationDays: number
  level: string
  visible?: boolean
  sortOrder?: number
}

export interface CardKeyBatch {
  id: string
  productId: string
  total: number
  remark: string | null
  createdAt: string
  product: { name: string; code: string } | null
  unused: number
  used: number
  void: number
}

export interface AdminCardKey {
  id: string
  code: string
  batchId: string
  status: string
  redeemedAt: string | null
  createdAt: string
  product: { name: string; code: string }
  redeemedByUser: { email: string } | null
}

export interface SeriesPoint {
  date: string
  gmvCents: number
  orders: number
  newUsers: number
}

export interface AdminFeedback {
  id: string
  content: string
  contact: string | null
  status: string
  reply: string | null
  repliedAt: string | null
  createdAt: string
  user: { email: string }
}

export interface Me {
  id: string
  email: string
  level: string
  membershipUntil: string | null
  banned: boolean
  createdAt: string
}

export const adminApi = {
  stats: () => http.get<AdminStats>('/admin/stats/overview').then((r) => r.data),
  statsSeries: (days = 30) =>
    http.get<SeriesPoint[]>('/admin/stats/series', { params: { days } }).then((r) => r.data),

  me: () => http.get<Me>('/me').then((r) => r.data),
  changePassword: (currentPassword: string | undefined, newPassword: string) =>
    http.post('/me/password', { currentPassword, newPassword }).then((r) => r.data),

  listFeedback: (params: { status?: string; page?: number; pageSize?: number }) =>
    http.get<Page<AdminFeedback>>('/admin/feedback', { params }).then((r) => r.data),
  replyFeedback: (id: string, reply: string) =>
    http.post<AdminFeedback>(`/admin/feedback/${id}/reply`, { reply }).then((r) => r.data),

  listUsers: (params: { query?: string; page?: number; pageSize?: number }) =>
    http.get<Page<AdminUser>>('/admin/users', { params }).then((r) => r.data),
  banUser: (id: string, banned: boolean) =>
    http.patch(`/admin/users/${id}/ban`, { banned }).then((r) => r.data),

  listOrders: (params: { status?: string; page?: number; pageSize?: number }) =>
    http.get<Page<AdminOrder>>('/admin/orders', { params }).then((r) => r.data),
  markPaid: (id: string) => http.post<AdminOrder>(`/admin/orders/${id}/mark-paid`).then((r) => r.data),
  refundOrder: (id: string, reason?: string) =>
    http
      .post<{ order: AdminOrder; refundCents: number; remainingDays: number }>(
        `/admin/orders/${id}/refund`,
        { reason },
      )
      .then((r) => r.data),

  listProducts: () => http.get<AdminProduct[]>('/admin/products').then((r) => r.data),
  createProduct: (input: ProductInput) =>
    http.post<AdminProduct>('/admin/products', input).then((r) => r.data),
  updateProduct: (id: string, input: Partial<ProductInput>) =>
    http.patch<AdminProduct>(`/admin/products/${id}`, input).then((r) => r.data),
  deleteProduct: (id: string) => http.delete(`/admin/products/${id}`).then((r) => r.data),

  listBatches: () => http.get<CardKeyBatch[]>('/admin/cardkeys/batches').then((r) => r.data),
  createBatch: (input: { productId: string; count: number; remark?: string }) =>
    http
      .post<{ batch: { id: string }; codes: string[] }>('/admin/cardkeys/batches', input)
      .then((r) => r.data),
  listKeys: (params: { batchId?: string; status?: string; page?: number; pageSize?: number }) =>
    http.get<Page<AdminCardKey>>('/admin/cardkeys', { params }).then((r) => r.data),
  voidKey: (id: string) => http.post(`/admin/cardkeys/${id}/void`).then((r) => r.data),
}

export const fmtYuan = (cents: number) => `¥${(cents / 100).toFixed(2)}`
export const fmtDate = (v: string | null) => (v ? new Date(v).toLocaleString('zh-CN') : '—')

/** 与后端 computeRefundCents 同口径（§15 D3），用于退款前的预估展示 */
export function estimateRefund(order: AdminOrder) {
  const duration = order.product.durationDays
  const paidAt = new Date(order.paidAt ?? order.createdAt)
  const usedDays = Math.max(Math.ceil((Date.now() - paidAt.getTime()) / 86_400_000), 1)
  const remainingDays = Math.max(0, duration - usedDays)
  const refundCents = Math.floor((order.amountCents * remainingDays * 0.9) / duration)
  return { refundCents, remainingDays }
}

export const LEVEL_LABELS: Record<string, string> = {
  max5x: 'Max 5x',
  max20x: 'Max 20x',
  pro: 'Pro',
  free: 'Free',
}
export const levelLabel = (l: string) => LEVEL_LABELS[l] ?? l

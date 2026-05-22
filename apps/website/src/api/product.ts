import { http } from './http'

export interface Product {
  id: string
  code: string
  name: string
  nameEn: string
  description: string
  priceCents: number
  durationDays: number
  level: string
}

export const productApi = {
  list: () => http.get<Product[]>('/products').then((r) => r.data),
}

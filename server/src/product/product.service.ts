import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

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

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}
  list() {
    return this.prisma.product.findMany({
      where: { visible: true },
      orderBy: { sortOrder: 'asc' },
    })
  }
  getById(id: string) {
    return this.prisma.product.findUnique({ where: { id } })
  }

  adminList() {
    return this.prisma.product.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { orders: true, cardKeys: true } } },
    })
  }

  async create(input: ProductInput) {
    const existing = await this.prisma.product.findUnique({ where: { code: input.code } })
    if (existing) throw new ConflictException('code-taken')
    return this.prisma.product.create({ data: input })
  }

  async update(id: string, input: Partial<ProductInput>) {
    const product = await this.prisma.product.findUnique({ where: { id } })
    if (!product) throw new NotFoundException('product-not-found')
    if (input.code && input.code !== product.code) {
      const dup = await this.prisma.product.findUnique({ where: { code: input.code } })
      if (dup) throw new ConflictException('code-taken')
    }
    return this.prisma.product.update({ where: { id }, data: input })
  }

  /** 已被订单/卡密引用的套餐不允许删除（外键保护），用 visible=false 下架 */
  async remove(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { orders: true, cardKeys: true } } },
    })
    if (!product) throw new NotFoundException('product-not-found')
    if (product._count.orders > 0 || product._count.cardKeys > 0) {
      throw new ConflictException('product-in-use')
    }
    await this.prisma.product.delete({ where: { id } })
    return { ok: true }
  }
}

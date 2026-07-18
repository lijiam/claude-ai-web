import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { randomBytes } from 'node:crypto'
import { PrismaService } from '../common/prisma.service'

/** 无易混淆字符的 Base32 子集，生成形如 XXXXX-XXXXX-XXXXX 的卡密 */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function generateCode(): string {
  const bytes = randomBytes(15)
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length])
  return `${chars.slice(0, 5).join('')}-${chars.slice(5, 10).join('')}-${chars.slice(10, 15).join('')}`
}

@Injectable()
export class CardKeyService {
  constructor(private readonly prisma: PrismaService) {}

  async redeem(code: string, productId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.cardKey.updateMany({
        where: { code, status: 'unused', productId },
        data: { status: 'used', redeemedBy: userId, redeemedAt: new Date() },
      })
      if (claim.count === 0) {
        const card = await tx.cardKey.findUnique({ where: { code } })
        if (!card) throw new Error('card-not-found')
        if (card.status !== 'unused') throw new Error('card-used-or-void')
        throw new Error('card-product-mismatch')
      }
      const card = await tx.cardKey.findUnique({
        where: { code },
        include: { product: true },
      })
      return { card: card!, durationDays: card!.product.durationDays, level: card!.product.level }
    })
  }

  /** 生成批次并返回明文卡密（仅生成时返回一次完整列表，供导出 CSV） */
  async createBatch(productId: string, count: number, remark?: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } })
    if (!product) throw new NotFoundException('product-not-found')
    const codes = new Set<string>()
    while (codes.size < count) codes.add(generateCode())
    const codeList = [...codes]
    const batch = await this.prisma.$transaction(async (tx) => {
      const b = await tx.cardKeyBatch.create({ data: { productId, total: count, remark } })
      await tx.cardKey.createMany({
        data: codeList.map((code) => ({ code, batchId: b.id, productId, status: 'unused' })),
      })
      return b
    })
    return { batch, codes: codeList }
  }

  async listBatches() {
    // CardKeyBatch 与 Product 之间没有 Prisma relation（仅裸 productId 列），手动 join
    const batches = await this.prisma.cardKeyBatch.findMany({
      orderBy: { createdAt: 'desc' },
      include: { cards: { select: { status: true } } },
    })
    const productIds = [...new Set(batches.map((b) => b.productId))]
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, code: true },
    })
    const productMap = new Map(products.map((p) => [p.id, p]))
    return batches.map(({ cards, ...b }) => ({
      ...b,
      product: productMap.get(b.productId) ?? null,
      unused: cards.filter((c) => c.status === 'unused').length,
      used: cards.filter((c) => c.status === 'used').length,
      void: cards.filter((c) => c.status === 'void').length,
    }))
  }

  async listKeys(params: { batchId?: string; status?: string; page: number; pageSize: number }) {
    const where = {
      ...(params.batchId ? { batchId: params.batchId } : {}),
      ...(params.status ? { status: params.status } : {}),
    }
    const [items, total] = await this.prisma.$transaction([
      this.prisma.cardKey.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: {
          product: { select: { name: true, code: true } },
          redeemedByUser: { select: { email: true } },
        },
      }),
      this.prisma.cardKey.count({ where }),
    ])
    return { items, total, page: params.page, pageSize: params.pageSize }
  }

  /** 仅未使用的卡密可作废 */
  async voidKey(id: string) {
    const card = await this.prisma.cardKey.findUnique({ where: { id } })
    if (!card) throw new NotFoundException('card-not-found')
    if (card.status !== 'unused') throw new ConflictException('only-unused-can-void')
    return this.prisma.cardKey.update({ where: { id }, data: { status: 'void' } })
  }
}

import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// 订阅方案 v2（设计文档 §15 D2）：仅月卡两档
const items = [
  {
    code: 'max5x',
    name: '月卡 · Max 5x',
    nameEn: 'Monthly · Max 5x',
    description: 'Claude Max 5x 订阅额度 · 封号按剩余天数退款（扣 10% 手续费）',
    priceCents: 80000,
    durationDays: 30,
    level: 'max5x',
    sortOrder: 1,
  },
  {
    code: 'max20x',
    name: '月卡 · Max 20x',
    nameEn: 'Monthly · Max 20x',
    description: 'Claude Max 20x 订阅额度 · 封号按剩余天数退款（扣 10% 手续费）',
    priceCents: 160000,
    durationDays: 30,
    level: 'max20x',
    sortOrder: 2,
  },
]

// 已废弃的旧演示套餐：不删（可能被订单/卡密外键引用），仅下架
const legacyCodes = ['monthly', 'quarterly', 'yearly']

async function main() {
  for (const it of items) {
    await prisma.product.upsert({ where: { code: it.code }, update: it, create: it })
  }
  const hidden = await prisma.product.updateMany({
    where: { code: { in: legacyCodes } },
    data: { visible: false },
  })
  console.log(`seeded ${items.length} products, hid ${hidden.count} legacy products`)
}

main().finally(() => prisma.$disconnect())

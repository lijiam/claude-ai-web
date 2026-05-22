import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const items = [
    { code: 'monthly',   name: '月卡', nameEn: 'Monthly Pass',   description: '30 天会员',   priceCents: 3900,  durationDays: 30,  level: 'pro', sortOrder: 1 },
    { code: 'quarterly', name: '季卡', nameEn: 'Quarterly Pass', description: '90 天会员',   priceCents: 9900,  durationDays: 90,  level: 'pro', sortOrder: 2 },
    { code: 'yearly',    name: '年卡', nameEn: 'Yearly Pass',    description: '365 天会员',  priceCents: 29900, durationDays: 365, level: 'pro', sortOrder: 3 },
  ]
  for (const it of items) {
    await prisma.product.upsert({ where: { code: it.code }, update: it, create: it })
  }
  console.log('seeded products')
}

main().finally(() => prisma.$disconnect())

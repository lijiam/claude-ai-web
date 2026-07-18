// 全套 e2e 跑完后的清场：把所有表清空 + 清 Redis，避免最后一个 suite 的
// 测试数据残留污染 dev 库（跑完测试后需要重新 prisma:seed）。
// 用纯 JS + 手动解析 .env：globalTeardown 运行在 jest 主进程，
// 不经 ts-jest 转换链，也拿不到 worker 里 ConfigModule 注入的 process.env。
const fs = require('node:fs')
const path = require('node:path')

function readEnvValue(key) {
  if (process.env[key]) return process.env[key]
  const envPath = path.join(__dirname, '..', '.env')
  const line = fs.readFileSync(envPath, 'utf8').split('\n').find((l) => l.startsWith(`${key}=`))
  if (!line) return undefined
  return line.slice(key.length + 1).trim().replace(/^"|"$/g, '')
}

module.exports = async function globalTeardown() {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient({
    datasources: { db: { url: readEnvValue('DATABASE_URL') } },
  })
  // 顺序与 helpers.ts#bootTestApp 一致（先子表后父表，保外键）
  await prisma.feedback.deleteMany()
  await prisma.cardKey.deleteMany()
  await prisma.cardKeyBatch.deleteMany()
  await prisma.order.deleteMany()
  await prisma.emailCode.deleteMany()
  await prisma.user.deleteMany()
  await prisma.product.deleteMany()
  await prisma.$disconnect()

  const Redis = require('ioredis')
  const redis = new Redis(readEnvValue('REDIS_URL') || 'redis://127.0.0.1:6379')
  await redis.flushdb()
  redis.disconnect()
}

import { Test } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import request from 'supertest'

// 测试永远用 console mailer：.env 切到 resend 后，若不强制覆盖，
// e2e 会向 a@a.com 等假地址真实发信（烧配额且必挂）。必须在 AppModule 编译前设置。
process.env.MAILER_PROVIDER = 'console'

import { AppModule } from '../src/app.module'
import { PrismaService } from '../src/common/prisma.service'
import { RedisService } from '../src/common/redis.service'

export async function bootTestApp() {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
  const app = mod.createNestApplication()
  app.setGlobalPrefix('api', { exclude: ['health'] })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  await app.init()
  const prisma = app.get(PrismaService)
  // 测试环境的 Redis 视为一次性资源：清掉验证码发送冷却等状态，避免跨 suite 干扰
  const redis = app.get(RedisService)
  await redis.flushdb()
  await prisma.feedback.deleteMany()
  await prisma.cardKey.deleteMany()
  await prisma.cardKeyBatch.deleteMany()
  await prisma.order.deleteMany()
  await prisma.emailCode.deleteMany()
  await prisma.user.deleteMany()
  await prisma.product.deleteMany()
  return { app, prisma }
}

/** 注册测试用户：走真实「发码 → 读库取码 → 注册」链路（§15 D7） */
export async function registerTestUser(
  app: INestApplication,
  prisma: PrismaService,
  email: string,
  password = 'p4ssw0rd!',
) {
  await request(app.getHttpServer())
    .post('/api/auth/email-code')
    .send({ email, purpose: 'register' })
    .expect(201)
  const row = await prisma.emailCode.findFirst({
    where: { email, purpose: 'register' },
    orderBy: { createdAt: 'desc' },
  })
  const res = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({ email, password, code: row!.code })
    .expect(201)
  return res.body as { accessToken: string; user: { id: string; email: string } }
}

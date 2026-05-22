import { Test } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { AppModule } from '../src/app.module'
import { PrismaService } from '../src/common/prisma.service'

export async function bootTestApp() {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
  const app = mod.createNestApplication()
  app.setGlobalPrefix('api', { exclude: ['health'] })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  await app.init()
  const prisma = app.get(PrismaService)
  await prisma.cardKey.deleteMany()
  await prisma.cardKeyBatch.deleteMany()
  await prisma.order.deleteMany()
  await prisma.emailCode.deleteMany()
  await prisma.user.deleteMany()
  await prisma.product.deleteMany()
  return { app, prisma }
}

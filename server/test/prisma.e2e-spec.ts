import { Test } from '@nestjs/testing'
import { AppModule } from '../src/app.module'
import { PrismaService } from '../src/common/prisma.service'

describe('prisma', () => {
  let prisma: PrismaService
  let modRef: any
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    modRef = mod
    prisma = mod.get(PrismaService)
  })
  afterAll(async () => modRef.close())

  it('connects and counts users', async () => {
    const n = await prisma.user.count()
    expect(typeof n).toBe('number')
  })
})

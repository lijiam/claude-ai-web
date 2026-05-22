import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp } from './helpers'

describe('products', () => {
  let app: INestApplication
  let prisma: any
  beforeAll(async () => { ({ app, prisma } = await bootTestApp()) })
  afterAll(async () => app.close())

  it('lists visible products sorted', async () => {
    await prisma.product.createMany({
      data: [
        { code: 'M', name: '月卡', nameEn: 'Monthly', description: 'desc', priceCents: 3900, durationDays: 30, level: 'pro', sortOrder: 1 },
        { code: 'Y', name: '年卡', nameEn: 'Yearly', description: 'desc', priceCents: 29900, durationDays: 365, level: 'pro', sortOrder: 3 },
        { code: 'Q', name: '季卡', nameEn: 'Quarterly', description: 'desc', priceCents: 9900, durationDays: 90, level: 'pro', sortOrder: 2 },
        { code: 'H', name: '隐藏', nameEn: 'Hidden', description: 'desc', priceCents: 1, durationDays: 1, level: 'pro', visible: false, sortOrder: 0 },
      ],
    })
    const res = await request(app.getHttpServer()).get('/api/products')
    expect(res.status).toBe(200)
    expect(res.body.map((p: any) => p.code)).toEqual(['M', 'Q', 'Y'])
  })
})

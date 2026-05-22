import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp } from './helpers'

describe('orders', () => {
  let app: INestApplication
  let prisma: any
  let token: string
  let productId: string
  beforeAll(async () => {
    ({ app, prisma } = await bootTestApp())
    const reg = await request(app.getHttpServer())
      .post('/api/auth/register').send({ email: 'o@o.com', password: 'p4ssw0rd!' })
    token = reg.body.accessToken
    const p = await prisma.product.create({
      data: { code: 'OM', name: 'OM', nameEn: 'OM', description: 'd', priceCents: 3900, durationDays: 30, level: 'pro', sortOrder: 1 },
    })
    productId = p.id
  })
  afterAll(async () => app.close())

  it('creates a pending order for cardkey channel', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId, channel: 'cardkey' })
    expect(res.status).toBe(201)
    expect(res.body.status).toBe('pending')
    expect(res.body.amountCents).toBe(3900)
    expect(res.body.channel).toBe('cardkey')
  })

  it('rejects unknown product', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: 'no-such', channel: 'cardkey' })
    expect(res.status).toBe(404)
  })

  it('lists user orders', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/orders')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.length).toBeGreaterThanOrEqual(1)
  })
})

import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp } from './helpers'

describe('order — cardkey channel', () => {
  let app: INestApplication
  let prisma: any
  let token: string
  let productId: string
  beforeAll(async () => {
    ({ app, prisma } = await bootTestApp())
    const reg = await request(app.getHttpServer())
      .post('/api/auth/register').send({ email: 'k@k.com', password: 'p4ssw0rd!' })
    token = reg.body.accessToken
    const p = await prisma.product.create({
      data: { code: 'CKM', name: 'CKM', nameEn: 'CKM', description: 'd', priceCents: 3900, durationDays: 30, level: 'pro', sortOrder: 1 },
    })
    productId = p.id

    const batch = await prisma.cardKeyBatch.create({ data: { productId, total: 2 } })
    await prisma.cardKey.createMany({
      data: [
        { code: 'GOODCODE1234', batchId: batch.id, productId, status: 'unused' },
        { code: 'GOODCODE5678', batchId: batch.id, productId, status: 'unused' },
      ],
    })
  })
  afterAll(async () => app.close())

  it('rejects redeem with wrong code', async () => {
    const orderRes = await request(app.getHttpServer())
      .post('/api/orders').set('Authorization', `Bearer ${token}`)
      .send({ productId, channel: 'cardkey' })
    const orderId = orderRes.body.id
    const res = await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/pay`).set('Authorization', `Bearer ${token}`)
      .send({ cardKeyCode: 'NO-SUCH' })
    expect(res.status).toBe(400)
  })

  it('rejects card whose product mismatches', async () => {
    const otherProduct = await prisma.product.create({
      data: { code: 'CKY', name: 'CKY', nameEn: 'CKY', description: 'd', priceCents: 99, durationDays: 1, level: 'pro', sortOrder: 2 },
    })
    const orderRes = await request(app.getHttpServer())
      .post('/api/orders').set('Authorization', `Bearer ${token}`)
      .send({ productId: otherProduct.id, channel: 'cardkey' })
    const res = await request(app.getHttpServer())
      .post(`/api/orders/${orderRes.body.id}/pay`).set('Authorization', `Bearer ${token}`)
      .send({ cardKeyCode: 'GOODCODE1234' })
    expect(res.status).toBe(400)
  })

  it('redeems successfully and marks order paid', async () => {
    const orderRes = await request(app.getHttpServer())
      .post('/api/orders').set('Authorization', `Bearer ${token}`)
      .send({ productId, channel: 'cardkey' })
    const orderId = orderRes.body.id
    const res = await request(app.getHttpServer())
      .post(`/api/orders/${orderId}/pay`).set('Authorization', `Bearer ${token}`)
      .send({ cardKeyCode: 'GOODCODE1234' })
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('paid')

    const card = await prisma.cardKey.findUnique({ where: { code: 'GOODCODE1234' } })
    expect(card.status).toBe('used')
    expect(card.redeemedAt).toBeTruthy()
  })

  it('rejects already-used card', async () => {
    const orderRes = await request(app.getHttpServer())
      .post('/api/orders').set('Authorization', `Bearer ${token}`)
      .send({ productId, channel: 'cardkey' })
    const res = await request(app.getHttpServer())
      .post(`/api/orders/${orderRes.body.id}/pay`).set('Authorization', `Bearer ${token}`)
      .send({ cardKeyCode: 'GOODCODE1234' })
    expect(res.status).toBe(400)
  })
})

process.env.ADMIN_EMAILS = 'admin@example.com'

import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp, registerTestUser } from './helpers'

describe('admin module', () => {
  let app: INestApplication
  let prisma: any
  let adminToken: string
  let userToken: string
  let userId: string
  let productId: string
  let codes: string[] = []

  beforeAll(async () => {
    ({ app, prisma } = await bootTestApp())
    ;({ accessToken: adminToken } = await registerTestUser(app, prisma, 'admin@example.com'))
    const user = await registerTestUser(app, prisma, 'u@test.com')
    userToken = user.accessToken
    userId = user.user.id
  })
  afterAll(async () => app.close())

  const asAdmin = () => ({ Authorization: `Bearer ${adminToken}` })
  const asUser = () => ({ Authorization: `Bearer ${userToken}` })

  it('rejects anonymous and non-admin callers', async () => {
    await request(app.getHttpServer()).get('/api/admin/stats/overview').expect(401)
    await request(app.getHttpServer()).get('/api/admin/stats/overview').set(asUser()).expect(403)
  })

  it('serves stats overview to admin', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/stats/overview').set(asAdmin()).expect(200)
    expect(res.body).toMatchObject({ totalUsers: 2, totalOrders: 0, gmvCents: 0 })
  })

  it('creates a product and rejects duplicate code', async () => {
    const dto = {
      code: 'max5x', name: '月卡 · Max 5x', nameEn: 'Monthly · Max 5x',
      description: 'Claude Max 5x 订阅额度', priceCents: 80000, durationDays: 30, level: 'max5x',
    }
    const res = await request(app.getHttpServer())
      .post('/api/admin/products').set(asAdmin()).send(dto).expect(201)
    productId = res.body.id
    await request(app.getHttpServer())
      .post('/api/admin/products').set(asAdmin()).send(dto).expect(409)
  })

  it('validates product payload', async () => {
    await request(app.getHttpServer())
      .post('/api/admin/products').set(asAdmin())
      .send({ code: 'BAD CODE', name: 'x', nameEn: 'x', description: 'x', priceCents: -1, durationDays: 0, level: 'x' })
      .expect(400)
  })

  it('updates product and controls public visibility', async () => {
    await request(app.getHttpServer())
      .patch(`/api/admin/products/${productId}`).set(asAdmin())
      .send({ visible: false }).expect(200)
    const pub = await request(app.getHttpServer()).get('/api/products').expect(200)
    expect(pub.body.find((p: any) => p.id === productId)).toBeUndefined()

    await request(app.getHttpServer())
      .patch(`/api/admin/products/${productId}`).set(asAdmin())
      .send({ visible: true }).expect(200)
    const pub2 = await request(app.getHttpServer()).get('/api/products').expect(200)
    expect(pub2.body.find((p: any) => p.id === productId)).toBeDefined()
  })

  it('deletes an unused product, keeps in-use ones', async () => {
    const tmp = await request(app.getHttpServer())
      .post('/api/admin/products').set(asAdmin())
      .send({ code: 'tmp', name: 't', nameEn: 't', description: 't', priceCents: 100, durationDays: 1, level: 'tmp' })
      .expect(201)
    await request(app.getHttpServer())
      .delete(`/api/admin/products/${tmp.body.id}`).set(asAdmin()).expect(200)
  })

  it('generates a card key batch with unique formatted codes', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/admin/cardkeys/batches').set(asAdmin())
      .send({ productId, count: 3, remark: 'e2e' }).expect(201)
    codes = res.body.codes
    expect(codes).toHaveLength(3)
    expect(new Set(codes).size).toBe(3)
    for (const c of codes) expect(c).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}-[A-Z2-9]{5}$/)

    const batches = await request(app.getHttpServer())
      .get('/api/admin/cardkeys/batches').set(asAdmin()).expect(200)
    expect(batches.body[0]).toMatchObject({ total: 3, unused: 3, used: 0 })
  })

  it('voids an unused key exactly once', async () => {
    const list = await request(app.getHttpServer())
      .get('/api/admin/cardkeys').set(asAdmin())
      .query({ status: 'unused' }).expect(200)
    const victim = list.body.items.find((k: any) => k.code === codes[2])
    await request(app.getHttpServer())
      .post(`/api/admin/cardkeys/${victim.id}/void`).set(asAdmin()).expect(200)
    await request(app.getHttpServer())
      .post(`/api/admin/cardkeys/${victim.id}/void`).set(asAdmin()).expect(409)
  })

  let paidOrderId: string
  it('cardkey payment writes membership level from product (D4)', async () => {
    const order = await request(app.getHttpServer())
      .post('/api/orders').set(asUser())
      .send({ productId, channel: 'cardkey' }).expect(201)
    paidOrderId = order.body.id
    await request(app.getHttpServer())
      .post(`/api/orders/${paidOrderId}/pay`).set(asUser())
      .send({ cardKeyCode: codes[0] }).expect(200)

    const me = await request(app.getHttpServer())
      .get('/api/me/membership').set(asUser()).expect(200)
    expect(me.body.level).toBe('max5x')
    expect(new Date(me.body.membershipUntil).getTime()).toBeGreaterThan(Date.now())
  })

  it('blocks deleting an in-use product', async () => {
    await request(app.getHttpServer())
      .delete(`/api/admin/products/${productId}`).set(asAdmin()).expect(409)
  })

  let manualOrderId: string
  it('marks a pending order paid manually and extends membership', async () => {
    const before = await request(app.getHttpServer())
      .get('/api/me/membership').set(asUser()).expect(200)

    const order = await request(app.getHttpServer())
      .post('/api/orders').set(asUser())
      .send({ productId, channel: 'cardkey' }).expect(201)
    manualOrderId = order.body.id

    const res = await request(app.getHttpServer())
      .post(`/api/admin/orders/${manualOrderId}/mark-paid`).set(asAdmin()).expect(200)
    expect(res.body.status).toBe('paid')
    expect(res.body.externalRef).toBe('admin:admin@example.com')

    const after = await request(app.getHttpServer())
      .get('/api/me/membership').set(asUser()).expect(200)
    const gained = new Date(after.body.membershipUntil).getTime() - new Date(before.body.membershipUntil).getTime()
    expect(gained).toBeGreaterThanOrEqual(29 * 86_400_000)

    await request(app.getHttpServer())
      .post(`/api/admin/orders/${manualOrderId}/mark-paid`).set(asAdmin()).expect(403)
  })

  it('refunds a paid order per D3 (per-day, 10% fee)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/admin/orders/${manualOrderId}/refund`).set(asAdmin())
      .send({ reason: 'banned-by-upstream' }).expect(200)
    const { order, refundCents, remainingDays } = res.body
    // 刚支付：已用 1 天，剩 29 天
    expect(remainingDays).toBe(29)
    expect(refundCents).toBe(Math.floor((order.amountCents * 29 * 0.9) / 30))
    expect(order.status).toBe('refunded')
    expect(order.metadata.refund.feePct).toBe(10)
    expect(order.metadata.refund.reason).toBe('banned-by-upstream')

    await request(app.getHttpServer())
      .post(`/api/admin/orders/${manualOrderId}/refund`).set(asAdmin()).expect(403)
  })

  it('lists orders with user and product context', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/orders').set(asAdmin()).query({ status: 'paid' }).expect(200)
    expect(res.body.items.some((o: any) => o.id === paidOrderId && o.user.email === 'u@test.com')).toBe(true)
  })

  it('serves 30-day stats series with today aggregated (§15 D10)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/admin/stats/series').set(asAdmin()).expect(200)
    expect(res.body).toHaveLength(30)
    const today = res.body[res.body.length - 1]
    expect(today.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // 本 suite 里有一笔 paid 状态的卡密订单（另一笔已退款不计入）
    expect(today.orders).toBeGreaterThanOrEqual(1)
    expect(today.gmvCents).toBeGreaterThanOrEqual(80000)
    expect(today.newUsers).toBeGreaterThanOrEqual(2)
  })

  it('handles the feedback loop: user submits, admin replies (§15 D9)', async () => {
    // 校验：内容过短拒绝
    await request(app.getHttpServer())
      .post('/api/feedback').set(asUser())
      .send({ content: '短' }).expect(400)

    const created = await request(app.getHttpServer())
      .post('/api/feedback').set(asUser())
      .send({ content: '卡密兑换后会员天数好像不对', contact: 'tg:@demo' }).expect(201)
    expect(created.body.status).toBe('open')

    // 非管理员不可见后台列表
    await request(app.getHttpServer())
      .get('/api/admin/feedback').set(asUser()).expect(403)

    const list = await request(app.getHttpServer())
      .get('/api/admin/feedback').set(asAdmin()).query({ status: 'open' }).expect(200)
    const item = list.body.items.find((f: any) => f.id === created.body.id)
    expect(item.user.email).toBe('u@test.com')

    await request(app.getHttpServer())
      .post(`/api/admin/feedback/${created.body.id}/reply`).set(asAdmin())
      .send({ reply: '已核对，为你补发了 1 天' }).expect(200)

    const mine = await request(app.getHttpServer())
      .get('/api/me/feedback').set(asUser()).expect(200)
    const resolved = mine.body.find((f: any) => f.id === created.body.id)
    expect(resolved.status).toBe('resolved')
    expect(resolved.reply).toContain('补发')
    expect(resolved.repliedAt).toBeTruthy()
  })

  it('searches, bans and unbans users', async () => {
    const list = await request(app.getHttpServer())
      .get('/api/admin/users').set(asAdmin()).query({ query: 'u@test' }).expect(200)
    expect(list.body.total).toBe(1)

    await request(app.getHttpServer())
      .patch(`/api/admin/users/${userId}/ban`).set(asAdmin())
      .send({ banned: true }).expect(200)
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'u@test.com', password: 'p4ssw0rd!' }).expect(401)

    await request(app.getHttpServer())
      .patch(`/api/admin/users/${userId}/ban`).set(asAdmin())
      .send({ banned: false }).expect(200)
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'u@test.com', password: 'p4ssw0rd!' }).expect(200)
  })
})

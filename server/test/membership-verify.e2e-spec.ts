import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp } from './helpers'

describe('membership verify (public to mirror site)', () => {
  let app: INestApplication
  let prisma: any
  beforeAll(async () => { ({ app, prisma } = await bootTestApp()) })
  afterAll(async () => app.close())

  it('rejects without internal token', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/membership/verify').query({ email: 'x@x.com' })
    expect(res.status).toBe(401)
  })

  it('returns valid:false for unknown email', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/membership/verify')
      .set('X-Internal-Token', process.env.INTERNAL_API_TOKEN ?? 'change-me-too')
      .query({ email: 'unknown@x.com' })
    expect(res.status).toBe(200)
    expect(res.body.valid).toBe(false)
    expect(res.body.reason).toBe('user-not-found')
  })

  it('returns valid:true after extend', async () => {
    const user = await prisma.user.create({ data: { email: 'v@v.com' } })
    const future = new Date(Date.now() + 7 * 86400_000)
    await prisma.user.update({ where: { id: user.id }, data: { membershipUntil: future, level: 'pro' } })
    const res = await request(app.getHttpServer())
      .get('/api/membership/verify')
      .set('X-Internal-Token', process.env.INTERNAL_API_TOKEN ?? 'change-me-too')
      .query({ email: 'v@v.com' })
    expect(res.status).toBe(200)
    expect(res.body.valid).toBe(true)
    expect(res.body.level).toBe('pro')
  })
})

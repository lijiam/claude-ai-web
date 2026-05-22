import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp } from './helpers'
import { PrismaService } from '../src/common/prisma.service'

describe('auth — register & login', () => {
  let app: INestApplication
  beforeAll(async () => { ({ app } = await bootTestApp()) })
  afterAll(async () => app.close())

  it('registers a new user', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'a@a.com', password: 'p4ssw0rd!' })
    expect(res.status).toBe(201)
    expect(res.body.user.email).toBe('a@a.com')
    expect(res.body.accessToken).toEqual(expect.any(String))
  })

  it('rejects duplicate email', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'a@a.com', password: 'p4ssw0rd!' })
    expect(res.status).toBe(409)
  })

  it('logs in with password', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'a@a.com', password: 'p4ssw0rd!' })
    expect(res.status).toBe(200)
    expect(res.body.accessToken).toEqual(expect.any(String))
  })

  it('rejects wrong password', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'a@a.com', password: 'WRONG' })
    expect(res.status).toBe(401)
  })
})

describe('auth — email code', () => {
  let app: INestApplication
  let prisma: PrismaService
  beforeAll(async () => { ({ app, prisma } = await bootTestApp()) })
  afterAll(async () => app.close())

  it('sends code and logs in (auto-creates user)', async () => {
    const sendRes = await request(app.getHttpServer())
      .post('/api/auth/email-code')
      .send({ email: 'b@b.com', purpose: 'login' })
    expect(sendRes.status).toBe(201)

    const codeRow = await prisma.emailCode.findFirst({
      where: { email: 'b@b.com', purpose: 'login' },
      orderBy: { createdAt: 'desc' },
    })
    expect(codeRow).toBeTruthy()

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login-by-code')
      .send({ email: 'b@b.com', code: codeRow!.code })
    expect(loginRes.status).toBe(200)
    expect(loginRes.body.accessToken).toEqual(expect.any(String))
  })

  it('rejects wrong code', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/email-code')
      .send({ email: 'c@c.com', purpose: 'login' })
    const res = await request(app.getHttpServer())
      .post('/api/auth/login-by-code')
      .send({ email: 'c@c.com', code: '000000' })
    expect(res.status).toBe(401)
  })
})

describe('user — /me', () => {
  let app: INestApplication
  beforeAll(async () => { ({ app } = await bootTestApp()) })
  afterAll(async () => app.close())

  it('rejects no token', async () => {
    const res = await request(app.getHttpServer()).get('/api/me')
    expect(res.status).toBe(401)
  })

  it('returns current user', async () => {
    const reg = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'm@m.com', password: 'p4ssw0rd!' })
    const token = reg.body.accessToken
    const res = await request(app.getHttpServer())
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.email).toBe('m@m.com')
    expect(res.body.membershipUntil).toBeNull()
  })
})

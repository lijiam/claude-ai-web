import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp, registerTestUser } from './helpers'
import { PrismaService } from '../src/common/prisma.service'

describe('auth — register with email code (§15 D7)', () => {
  let app: INestApplication
  let prisma: PrismaService
  beforeAll(async () => { ({ app, prisma } = await bootTestApp()) })
  afterAll(async () => app.close())

  it('rejects register without a valid code', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'a@a.com', password: 'p4ssw0rd!', code: '000000' })
    expect(res.status).toBe(401)
  })

  it('rejects weak passwords by policy (8+ with letter/digit/symbol)', async () => {
    for (const weak of ['short1!', 'noDigits!!', 'nosymbol123', '12345678!']) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'weak@a.com', password: weak, code: '123456' })
      expect(res.status).toBe(400)
    }
  })

  it('registers via send-code flow', async () => {
    const { accessToken, user } = await registerTestUser(app, prisma, 'a@a.com')
    expect(user.email).toBe('a@a.com')
    expect(accessToken).toEqual(expect.any(String))
  })

  it('rejects sending register code to an existing email', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/email-code')
      .send({ email: 'a@a.com', purpose: 'register' })
    expect(res.status).toBe(409)
  })

  it('rejects duplicate register even with stale code', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email: 'a@a.com', password: 'p4ssw0rd!', code: '123456' })
    expect(res.status).toBe(409)
  })

  it('throttles repeated code sends (60s cooldown)', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/email-code')
      .send({ email: 'cd@cd.com', purpose: 'login' })
      .expect(201)
    const res = await request(app.getHttpServer())
      .post('/api/auth/email-code')
      .send({ email: 'cd@cd.com', purpose: 'login' })
    expect(res.status).toBe(400)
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

describe('auth — email code login', () => {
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

describe('auth — stale / banned identities die at the guard', () => {
  let app: INestApplication
  let prisma: PrismaService
  beforeAll(async () => { ({ app, prisma } = await bootTestApp()) })
  afterAll(async () => app.close())

  it('rejects a signed token whose user no longer exists (e.g. db reset)', async () => {
    const { accessToken, user } = await registerTestUser(app, prisma, 'ghost@g.com')
    await prisma.user.delete({ where: { id: user.id } })
    await request(app.getHttpServer())
      .get('/api/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401)
  })

  it('rejects an already-issued token after the user is banned', async () => {
    const { accessToken, user } = await registerTestUser(app, prisma, 'blocked@g.com')
    await request(app.getHttpServer())
      .get('/api/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
    await prisma.user.update({ where: { id: user.id }, data: { banned: true } })
    await request(app.getHttpServer())
      .get('/api/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(401)
  })
})

describe('user — /me & password change (§15 D10)', () => {
  let app: INestApplication
  let prisma: PrismaService
  let token: string
  beforeAll(async () => {
    ({ app, prisma } = await bootTestApp())
    ;({ accessToken: token } = await registerTestUser(app, prisma, 'm@m.com'))
  })
  afterAll(async () => app.close())

  it('rejects no token', async () => {
    const res = await request(app.getHttpServer()).get('/api/me')
    expect(res.status).toBe(401)
  })

  it('returns current user', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.email).toBe('m@m.com')
    expect(res.body.membershipUntil).toBeNull()
  })

  it('changes password with current-password check and policy', async () => {
    // 当前密码错误
    await request(app.getHttpServer())
      .post('/api/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WRONG!!!1', newPassword: 'n3wPass!word' })
      .expect(401)
    // 新密码不符合策略
    await request(app.getHttpServer())
      .post('/api/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'p4ssw0rd!', newPassword: 'weakpass' })
      .expect(400)
    // 修改成功
    await request(app.getHttpServer())
      .post('/api/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'p4ssw0rd!', newPassword: 'n3wPass!word' })
      .expect(200)
    // 旧密码失效、新密码可登录
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'm@m.com', password: 'p4ssw0rd!' })
      .expect(401)
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'm@m.com', password: 'n3wPass!word' })
      .expect(200)
  })
})

import { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { bootTestApp } from './helpers'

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

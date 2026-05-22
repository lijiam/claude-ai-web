import { Test } from '@nestjs/testing'
import { AppModule } from '../src/app.module'
import { RedisService } from '../src/common/redis.service'

describe('redis', () => {
  let redis: RedisService
  let modRef: any
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    modRef = mod
    redis = mod.get(RedisService)
  })
  afterAll(async () => modRef.close())

  it('roundtrip', async () => {
    await redis.set('test:key', 'v', 'EX', 10)
    expect(await redis.get('test:key')).toBe('v')
  })
})

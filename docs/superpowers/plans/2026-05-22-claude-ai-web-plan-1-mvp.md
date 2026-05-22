# Claude AI Web —— Plan 1：基础设施 + Auth + MVP 售卖

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭起单仓 monorepo（NestJS + 双前端 + Prisma + Redis）骨架，跑通"邮箱注册/登录 → 浏览套餐 → 下单 → 卡密兑换 → 会员期生效 → 镜像站查验会员"完整链路，且 dev 环境一键部署上线。

**Architecture:** 单仓 monorepo（pnpm workspace） + NestJS 后端 + 两套独立 React 前端（website / admin）。后端按业务模块切（auth / user / product / order / payment / cardkey / membership），支付通道走适配器模式。前端用 axios + Antd + react-i18next，admin 在本 Plan 只放骨架。部署沿用 `deploy` skill 约定：同子域，prod 在 `/` + `/api`，dev 在 `/dev` + `/api-dev`，本地 build + rsync + PM2。

**Tech Stack:** Node 20 / pnpm 9 / NestJS 10 / Prisma 5 / MySQL 8 / ioredis / React 18 / Vite 5 / TypeScript 5 / Antd 5 / axios / react-router-dom 6 / react-i18next / Jest + Supertest

---

## 总览

| Task | 内容 |
|---|---|
| 1 | Monorepo 引导 + git init |
| 2 | NestJS server 骨架 + /health |
| 3 | Prisma schema + 首次 migration |
| 4 | Redis service |
| 5 | Mailer service（dev stub + Resend impl） |
| 6 | Auth：注册 + 密码登录 |
| 7 | Auth：邮箱验证码登录 |
| 8 | User：GET /me |
| 9 | Product：列表 + seed 脚本 |
| 10 | Order：创建订单状态机 |
| 11 | Payment 适配层 + CardKey 通道 + 兑换 |
| 12 | Membership：extend + 对镜像站 verify API |
| 13 | Website 前端骨架（Vite + Antd + i18n + 路由 + auth store） |
| 14 | Website：注册 / 登录页面 |
| 15 | Website：Pricing + Checkout + 卡密兑换 UI |
| 16 | Website：Dashboard（会员 + 订单 + 卡密） |
| 17 | Admin 前端骨架（仅登录页占位） |
| 18 | 部署脚本 + PM2 ecosystem + .env 模板 |
| 19 | Dev 部署冒烟 + 端到端走通 |

---

## 文件结构

```
claude-ai-web/
├── package.json                                 # workspace 根
├── pnpm-workspace.yaml
├── .gitignore
├── .nvmrc
├── README.md
│
├── apps/
│   ├── website/                                 # 用户端 React
│   │   ├── package.json
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── index.html
│   │   └── src/
│   │       ├── main.tsx
│   │       ├── App.tsx
│   │       ├── i18n.ts
│   │       ├── api/{http,auth,product,order,cardkey,membership,user}.ts
│   │       ├── store/auth.ts
│   │       ├── routes/{Landing,Pricing,Login,Register,LoginByCode,Dashboard,DashboardOrders,DashboardCards,Checkout,CheckoutResult}.tsx
│   │       ├── components/{LanguageSwitch,ProtectedRoute,Header,Footer}.tsx
│   │       └── locales/{zh,en}.json
│   │
│   └── admin/                                   # 后台 React（Plan 1 仅占位）
│       ├── package.json
│       ├── vite.config.ts
│       ├── tsconfig.json
│       ├── index.html
│       └── src/
│           ├── main.tsx
│           ├── App.tsx
│           ├── api/http.ts
│           └── routes/{Login,Dashboard}.tsx
│
├── packages/
│   └── shared/                                  # 共享类型
│       ├── package.json
│       └── src/index.ts                         # MembershipLevel, OrderStatus 等枚举
│
├── server/                                      # NestJS 后端
│   ├── package.json
│   ├── nest-cli.json
│   ├── tsconfig.json
│   ├── tsconfig.build.json
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── migrations/
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── common/
│   │   │   ├── prisma.service.ts
│   │   │   ├── redis.service.ts
│   │   │   ├── jwt-auth.guard.ts
│   │   │   ├── current-user.decorator.ts
│   │   │   └── internal-token.guard.ts
│   │   ├── mailer/
│   │   │   ├── mailer.module.ts
│   │   │   ├── mailer.service.ts
│   │   │   ├── resend.mailer.ts
│   │   │   └── console.mailer.ts
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── jwt.strategy.ts
│   │   │   └── dto/*.ts
│   │   ├── user/
│   │   │   ├── user.module.ts
│   │   │   ├── user.controller.ts
│   │   │   └── user.service.ts
│   │   ├── product/
│   │   │   ├── product.module.ts
│   │   │   ├── product.controller.ts
│   │   │   └── product.service.ts
│   │   ├── order/
│   │   │   ├── order.module.ts
│   │   │   ├── order.controller.ts
│   │   │   ├── order.service.ts
│   │   │   └── dto/*.ts
│   │   ├── payment/
│   │   │   ├── payment.module.ts
│   │   │   ├── payment.service.ts
│   │   │   └── channels/
│   │   │       ├── payment.channel.ts          # abstract
│   │   │       └── cardkey.channel.ts
│   │   ├── cardkey/
│   │   │   ├── cardkey.module.ts
│   │   │   └── cardkey.service.ts
│   │   └── membership/
│   │       ├── membership.module.ts
│   │       ├── membership.controller.ts
│   │       ├── membership.service.ts
│   │       └── public-membership.controller.ts
│   └── test/
│       ├── auth.e2e-spec.ts
│       ├── order-cardkey.e2e-spec.ts
│       ├── membership-verify.e2e-spec.ts
│       └── helpers.ts
│
├── scripts/
│   ├── deploy-dev.sh
│   ├── deploy-prod.sh
│   └── pm2.ecosystem.cjs
│
└── docs/
    └── superpowers/
        ├── specs/2026-05-22-claude-ai-web-design.md
        └── plans/2026-05-22-claude-ai-web-plan-1-mvp.md  ← 本文件
```

---

## Task 1：Monorepo 引导 + git init

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `.gitignore`
- Create: `.nvmrc`
- Create: `README.md`

- [ ] **Step 1: 初始化目录与 git**

```bash
cd /Users/colinjames/Desktop/pluscodex/webs/claude-ai-web
git init -b main
```

- [ ] **Step 2: 写 `.nvmrc`**

```
20
```

- [ ] **Step 3: 写 `pnpm-workspace.yaml`**

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
  - 'server'
```

- [ ] **Step 4: 写根 `package.json`**

```json
{
  "name": "claude-ai-web",
  "private": true,
  "version": "0.0.0",
  "scripts": {
    "dev:server": "pnpm --filter server start:dev",
    "dev:website": "pnpm --filter website dev",
    "dev:admin": "pnpm --filter admin dev",
    "build:server": "pnpm --filter server build",
    "build:website": "pnpm --filter website build",
    "build:admin": "pnpm --filter admin build",
    "build:all": "pnpm build:server && pnpm build:website && pnpm build:admin",
    "test:server": "pnpm --filter server test"
  },
  "packageManager": "pnpm@9.0.0",
  "engines": { "node": ">=20" }
}
```

- [ ] **Step 5: 写 `.gitignore`**

```
node_modules
dist
build
.env
.env.*
!.env.example
*.log
.DS_Store
prisma/migrations/dev.db*
prod/
dev/
.pnpm-store
coverage
```

- [ ] **Step 6: 写 `README.md`**

```markdown
# Claude AI Web

Monorepo for the marketing site, user system, order system, and admin panel.

- `server/` — NestJS backend
- `apps/website/` — User-facing React app (zh/en)
- `apps/admin/` — Admin React app (zh)
- `packages/shared/` — Shared types

See `docs/superpowers/specs/` for design and `docs/superpowers/plans/` for plans.
```

- [ ] **Step 7: 提交**

```bash
git add .
git commit -m "chore: init monorepo workspace"
```

Expected: 创建 root commit。

---

## Task 2：NestJS server 骨架 + /health

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/tsconfig.build.json`
- Create: `server/nest-cli.json`
- Create: `server/src/main.ts`
- Create: `server/src/app.module.ts`
- Create: `server/src/app.controller.ts`
- Create: `server/.env.example`
- Create: `server/test/health.e2e-spec.ts`
- Create: `server/test/jest-e2e.json`

- [ ] **Step 1: 写 `server/package.json`**

```json
{
  "name": "server",
  "version": "0.0.0",
  "private": true,
  "scripts": {
    "build": "nest build",
    "start": "node dist/main.js",
    "start:dev": "nest start --watch",
    "test:e2e": "jest --config test/jest-e2e.json",
    "test": "pnpm test:e2e",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:seed": "ts-node prisma/seed.ts"
  },
  "dependencies": {
    "@nestjs/common": "^10.0.0",
    "@nestjs/core": "^10.0.0",
    "@nestjs/platform-express": "^10.0.0",
    "@nestjs/config": "^3.2.0",
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.3",
    "@prisma/client": "^5.10.0",
    "argon2": "^0.40.1",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "ioredis": "^5.3.2",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "reflect-metadata": "^0.2.0",
    "resend": "^3.2.0",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.3.0",
    "@nestjs/testing": "^10.0.0",
    "@types/jest": "^29.5.12",
    "@types/node": "^20.11.0",
    "@types/passport-jwt": "^4.0.1",
    "@types/supertest": "^6.0.2",
    "jest": "^29.7.0",
    "prisma": "^5.10.0",
    "supertest": "^6.3.4",
    "ts-jest": "^29.1.2",
    "ts-node": "^10.9.2",
    "typescript": "^5.3.0"
  }
}
```

- [ ] **Step 2: 写 `server/tsconfig.json`**

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2022",
    "moduleResolution": "node",
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "baseUrl": ".",
    "incremental": true
  },
  "include": ["src/**/*", "prisma/**/*"]
}
```

- [ ] **Step 3: 写 `server/tsconfig.build.json`**

```json
{
  "extends": "./tsconfig.json",
  "exclude": ["node_modules", "test", "dist", "**/*.spec.ts"]
}
```

- [ ] **Step 4: 写 `server/nest-cli.json`**

```json
{
  "collection": "@nestjs/schematics",
  "sourceRoot": "src"
}
```

- [ ] **Step 5: 写 `server/.env.example`**

```
# Server
PORT=3001
NODE_ENV=development
APP_BASE_URL=http://localhost:5173

# MySQL
DATABASE_URL="mysql://root:root@127.0.0.1:3306/claude_ai_web_dev"

# Redis
REDIS_URL=redis://127.0.0.1:6379

# JWT
JWT_SECRET=change-me
JWT_EXPIRES_IN=7d

# Mailer
MAILER_PROVIDER=console        # console | resend
RESEND_API_KEY=
MAIL_FROM="Claude AI Web <noreply@example.com>"

# Internal API (镜像站用)
INTERNAL_API_TOKEN=change-me-too
```

- [ ] **Step 6: 写 `server/src/main.ts`**

```ts
import { NestFactory } from '@nestjs/core'
import { ValidationPipe } from '@nestjs/common'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true })
  app.setGlobalPrefix('api', { exclude: ['health'] })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  const port = Number(process.env.PORT || 3001)
  await app.listen(port)
  console.log(`server listening on http://localhost:${port}`)
}
bootstrap()
```

- [ ] **Step 7: 写 `server/src/app.controller.ts`**

```ts
import { Controller, Get } from '@nestjs/common'

@Controller('health')
export class AppController {
  @Get()
  health() {
    return { ok: true, ts: Date.now() }
  }
}
```

- [ ] **Step 8: 写 `server/src/app.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AppController } from './app.controller'

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 9: 写 `server/test/jest-e2e.json`**

```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": { "^.+\\.(t|j)s$": "ts-jest" },
  "moduleNameMapper": { "^src/(.*)$": "<rootDir>/../src/$1" }
}
```

- [ ] **Step 10: 写 e2e 测试 `server/test/health.e2e-spec.ts`**

```ts
import { Test } from '@nestjs/testing'
import { INestApplication } from '@nestjs/common'
import * as request from 'supertest'
import { AppModule } from '../src/app.module'

describe('health', () => {
  let app: INestApplication
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = mod.createNestApplication()
    app.setGlobalPrefix('api', { exclude: ['health'] })
    await app.init()
  })
  afterAll(async () => app.close())

  it('GET /health', async () => {
    const res = await request(app.getHttpServer()).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
  })
})
```

- [ ] **Step 11: 安装依赖**

```bash
cd server && pnpm install
```

Expected: 依赖装好。

- [ ] **Step 12: 跑测试**

```bash
pnpm --filter server test:e2e
```

Expected: `health` 套件通过。

- [ ] **Step 13: 提交**

```bash
git add server/ package.json pnpm-workspace.yaml pnpm-lock.yaml
git commit -m "feat(server): NestJS skeleton + /health endpoint"
```

---

## Task 3：Prisma schema + 首次 migration

**Files:**
- Create: `server/prisma/schema.prisma`
- Modify: `server/src/app.module.ts`（注册 PrismaModule）
- Create: `server/src/common/prisma.service.ts`
- Create: `server/src/common/prisma.module.ts`

- [ ] **Step 1: 写 `server/prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id              String    @id @default(cuid())
  email           String    @unique
  passwordHash    String?
  level           String    @default("free")
  membershipUntil DateTime?
  banned          Boolean   @default(false)
  createdAt       DateTime  @default(now())
  orders          Order[]
  redeemedCards   CardKey[] @relation("RedeemedBy")
}

model EmailCode {
  id        String   @id @default(cuid())
  email     String
  code      String
  purpose   String   // 'register' | 'login' | 'reset-password'
  expiresAt DateTime
  consumed  Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([email, purpose])
}

model Product {
  id           String   @id @default(cuid())
  code         String   @unique
  name         String
  nameEn       String
  description  String   @db.Text
  priceCents   Int
  durationDays Int
  level        String
  visible      Boolean  @default(true)
  sortOrder    Int      @default(0)
  createdAt    DateTime @default(now())
  orders       Order[]
  cardKeys     CardKey[]
}

model Order {
  id          String    @id @default(cuid())
  userId      String
  productId   String
  channel     String
  amountCents Int
  status      String    // pending | paid | closed | refunded
  externalRef String?
  paidAt      DateTime?
  metadata    Json?
  createdAt   DateTime  @default(now())

  user    User    @relation(fields: [userId], references: [id])
  product Product @relation(fields: [productId], references: [id])

  @@index([userId, status])
  @@index([externalRef])
}

model CardKeyBatch {
  id        String    @id @default(cuid())
  productId String
  total     Int
  remark    String?
  createdAt DateTime  @default(now())
  cards     CardKey[]
}

model CardKey {
  id         String    @id @default(cuid())
  code       String    @unique
  batchId    String
  productId  String
  status     String    // unused | used | void
  redeemedBy String?
  redeemedAt DateTime?
  createdAt  DateTime  @default(now())

  batch       CardKeyBatch @relation(fields: [batchId], references: [id])
  product     Product      @relation(fields: [productId], references: [id])
  redeemedByUser User?     @relation("RedeemedBy", fields: [redeemedBy], references: [id])

  @@index([status])
}
```

- [ ] **Step 2: 跑 `prisma migrate dev` 创建首版迁移**

```bash
cp server/.env.example server/.env
# 修改 server/.env 里的 DATABASE_URL 指向本地 MySQL（若无，docker run -d --name mysql -e MYSQL_ROOT_PASSWORD=root -p 3306:3306 mysql:8）
mysql -uroot -proot -e "CREATE DATABASE IF NOT EXISTS claude_ai_web_dev CHARACTER SET utf8mb4"
cd server && pnpm prisma migrate dev --name init
```

Expected: `prisma/migrations/<timestamp>_init/migration.sql` 生成；表创建成功。

- [ ] **Step 3: 写 `server/src/common/prisma.service.ts`**

```ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() { await this.$connect() }
  async onModuleDestroy() { await this.$disconnect() }
}
```

- [ ] **Step 4: 写 `server/src/common/prisma.module.ts`**

```ts
import { Global, Module } from '@nestjs/common'
import { PrismaService } from './prisma.service'

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

- [ ] **Step 5: 改 `server/src/app.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './common/prisma.module'
import { AppController } from './app.controller'

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 6: 写测试 `server/test/prisma.e2e-spec.ts`**

```ts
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
```

- [ ] **Step 7: 跑测试**

```bash
pnpm --filter server test:e2e -- --testPathPattern=prisma
```

Expected: 通过。

- [ ] **Step 8: 提交**

```bash
git add server/prisma server/src/common server/src/app.module.ts server/test/prisma.e2e-spec.ts
git commit -m "feat(prisma): schema and initial migration for User/EmailCode/Product/Order/CardKey"
```

---

## Task 4：Redis service

**Files:**
- Create: `server/src/common/redis.service.ts`
- Create: `server/src/common/redis.module.ts`
- Modify: `server/src/app.module.ts`
- Create: `server/test/redis.e2e-spec.ts`

- [ ] **Step 1: 写 `server/src/common/redis.service.ts`**

```ts
import { Injectable, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import Redis from 'ioredis'

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super(config.get<string>('REDIS_URL') || 'redis://127.0.0.1:6379')
  }
  async onModuleDestroy() { await this.quit() }
}
```

- [ ] **Step 2: 写 `server/src/common/redis.module.ts`**

```ts
import { Global, Module } from '@nestjs/common'
import { RedisService } from './redis.service'

@Global()
@Module({ providers: [RedisService], exports: [RedisService] })
export class RedisModule {}
```

- [ ] **Step 3: 改 `server/src/app.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './common/prisma.module'
import { RedisModule } from './common/redis.module'
import { AppController } from './app.controller'

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, RedisModule],
  controllers: [AppController],
})
export class AppModule {}
```

- [ ] **Step 4: 写测试 `server/test/redis.e2e-spec.ts`**

```ts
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
```

- [ ] **Step 5: 跑测试（需本地 Redis；若无：`docker run -d -p 6379:6379 redis:7`）**

```bash
pnpm --filter server test:e2e -- --testPathPattern=redis
```

Expected: 通过。

- [ ] **Step 6: 提交**

```bash
git add server/src/common server/src/app.module.ts server/test/redis.e2e-spec.ts
git commit -m "feat(redis): RedisService global module"
```

---

## Task 5：Mailer service（dev stub + Resend impl）

**Files:**
- Create: `server/src/mailer/mailer.service.ts`
- Create: `server/src/mailer/console.mailer.ts`
- Create: `server/src/mailer/resend.mailer.ts`
- Create: `server/src/mailer/mailer.module.ts`
- Modify: `server/src/app.module.ts`
- Create: `server/test/mailer.spec.ts`

- [ ] **Step 1: 写 `server/src/mailer/mailer.service.ts`**

```ts
export interface MailMessage {
  to: string
  subject: string
  html: string
}

export abstract class MailerService {
  abstract send(msg: MailMessage): Promise<void>
}
```

- [ ] **Step 2: 写 `server/src/mailer/console.mailer.ts`**

```ts
import { Injectable, Logger } from '@nestjs/common'
import { MailerService, MailMessage } from './mailer.service'

@Injectable()
export class ConsoleMailer extends MailerService {
  private readonly log = new Logger('ConsoleMailer')
  async send(msg: MailMessage): Promise<void> {
    this.log.log(`[mail] to=${msg.to} subject="${msg.subject}"\n${msg.html}`)
  }
}
```

- [ ] **Step 3: 写 `server/src/mailer/resend.mailer.ts`**

```ts
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Resend } from 'resend'
import { MailerService, MailMessage } from './mailer.service'

@Injectable()
export class ResendMailer extends MailerService {
  private client: Resend
  private from: string
  constructor(config: ConfigService) {
    super()
    this.client = new Resend(config.getOrThrow<string>('RESEND_API_KEY'))
    this.from = config.getOrThrow<string>('MAIL_FROM')
  }
  async send(msg: MailMessage): Promise<void> {
    const { error } = await this.client.emails.send({
      from: this.from,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
    })
    if (error) throw new Error(`resend failed: ${error.message}`)
  }
}
```

- [ ] **Step 4: 写 `server/src/mailer/mailer.module.ts`**

```ts
import { Global, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { MailerService } from './mailer.service'
import { ConsoleMailer } from './console.mailer'
import { ResendMailer } from './resend.mailer'

@Global()
@Module({
  providers: [
    {
      provide: MailerService,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const provider = config.get<string>('MAILER_PROVIDER') ?? 'console'
        return provider === 'resend' ? new ResendMailer(config) : new ConsoleMailer()
      },
    },
  ],
  exports: [MailerService],
})
export class MailerModule {}
```

- [ ] **Step 5: 改 `server/src/app.module.ts`** 添加 `MailerModule` 到 imports。

- [ ] **Step 6: 写 `server/test/mailer.spec.ts`**

```ts
import { ConsoleMailer } from '../src/mailer/console.mailer'

describe('ConsoleMailer', () => {
  it('does not throw', async () => {
    const m = new ConsoleMailer()
    await expect(m.send({ to: 'x@x.com', subject: 's', html: '<b>hi</b>' })).resolves.toBeUndefined()
  })
})
```

注意这是 unit spec，要把 `jest-e2e.json` 的 `testRegex` 调整为支持 `.spec.ts`：

```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": "\\.(e2e-spec|spec)\\.ts$",
  "transform": { "^.+\\.(t|j)s$": "ts-jest" },
  "moduleNameMapper": { "^src/(.*)$": "<rootDir>/../src/$1" }
}
```

- [ ] **Step 7: 跑测试**

```bash
pnpm --filter server test
```

Expected: 通过。

- [ ] **Step 8: 提交**

```bash
git add server/src/mailer server/src/app.module.ts server/test
git commit -m "feat(mailer): abstract mailer + Resend and console impls"
```

---

## Task 6：Auth —— 注册 + 密码登录

**Files:**
- Create: `server/src/auth/auth.module.ts`
- Create: `server/src/auth/auth.controller.ts`
- Create: `server/src/auth/auth.service.ts`
- Create: `server/src/auth/jwt.strategy.ts`
- Create: `server/src/common/jwt-auth.guard.ts`
- Create: `server/src/common/current-user.decorator.ts`
- Create: `server/src/auth/dto/register.dto.ts`
- Create: `server/src/auth/dto/login.dto.ts`
- Modify: `server/src/app.module.ts`
- Create: `server/test/auth.e2e-spec.ts`
- Create: `server/test/helpers.ts`

- [ ] **Step 1: 写测试 `server/test/helpers.ts`**

```ts
import { Test } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { AppModule } from '../src/app.module'
import { PrismaService } from '../src/common/prisma.service'

export async function bootTestApp() {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile()
  const app = mod.createNestApplication()
  app.setGlobalPrefix('api', { exclude: ['health'] })
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  await app.init()
  const prisma = app.get(PrismaService)
  await prisma.cardKey.deleteMany()
  await prisma.cardKeyBatch.deleteMany()
  await prisma.order.deleteMany()
  await prisma.emailCode.deleteMany()
  await prisma.user.deleteMany()
  await prisma.product.deleteMany()
  return { app, prisma }
}
```

- [ ] **Step 2: 写测试 `server/test/auth.e2e-spec.ts`**（先只测注册 + 密码登录两个用例）

```ts
import { INestApplication } from '@nestjs/common'
import * as request from 'supertest'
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
```

- [ ] **Step 3: 跑测试看失败**

```bash
pnpm --filter server test
```

Expected: 全部 FAIL（路由不存在）。

- [ ] **Step 4: 写 DTOs**

`server/src/auth/dto/register.dto.ts`：
```ts
import { IsEmail, MinLength } from 'class-validator'
export class RegisterDto {
  @IsEmail() email!: string
  @MinLength(6) password!: string
}
```

`server/src/auth/dto/login.dto.ts`：
```ts
import { IsEmail, IsString } from 'class-validator'
export class LoginDto {
  @IsEmail() email!: string
  @IsString() password!: string
}
```

- [ ] **Step 5: 写 `server/src/auth/auth.service.ts`**

```ts
import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as argon2 from 'argon2'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) throw new ConflictException('email-taken')
    const passwordHash = await argon2.hash(password)
    const user = await this.prisma.user.create({ data: { email, passwordHash } })
    return this.issueTokens(user.id, user.email)
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user || !user.passwordHash) throw new UnauthorizedException('invalid-credentials')
    if (user.banned) throw new UnauthorizedException('banned')
    const ok = await argon2.verify(user.passwordHash, password)
    if (!ok) throw new UnauthorizedException('invalid-credentials')
    return this.issueTokens(user.id, user.email)
  }

  async issueTokens(userId: string, email: string) {
    const accessToken = await this.jwt.signAsync({ sub: userId, email })
    return { accessToken, user: { id: userId, email } }
  }
}
```

- [ ] **Step 6: 写 `server/src/auth/jwt.strategy.ts`**

```ts
import { Injectable } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    })
  }
  async validate(payload: { sub: string; email: string }) {
    return { id: payload.sub, email: payload.email }
  }
}
```

- [ ] **Step 7: 写 `server/src/common/jwt-auth.guard.ts`**

```ts
import { AuthGuard } from '@nestjs/passport'
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

- [ ] **Step 8: 写 `server/src/common/current-user.decorator.ts`**

```ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common'
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user,
)
```

- [ ] **Step 9: 写 `server/src/auth/auth.controller.ts`**

```ts
import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { AuthService } from './auth.service'
import { RegisterDto } from './dto/register.dto'
import { LoginDto } from './dto/login.dto'

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto.email, dto.password)
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password)
  }
}
```

- [ ] **Step 10: 写 `server/src/auth/auth.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { PassportModule } from '@nestjs/passport'
import { ConfigService } from '@nestjs/config'
import { AuthService } from './auth.service'
import { AuthController } from './auth.controller'
import { JwtStrategy } from './jwt.strategy'

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN') ?? '7d' },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
```

- [ ] **Step 11: 改 `server/src/app.module.ts`** 添加 `AuthModule`。

- [ ] **Step 12: 跑测试看通过**

```bash
pnpm --filter server test -- --testPathPattern=auth
```

Expected: 4 个测试通过。

- [ ] **Step 13: 提交**

```bash
git add server/src/auth server/src/common server/src/app.module.ts server/test/auth.e2e-spec.ts server/test/helpers.ts
git commit -m "feat(auth): register and password login with JWT"
```

---

## Task 7：Auth —— 邮箱验证码登录

**Files:**
- Modify: `server/src/auth/auth.service.ts`
- Modify: `server/src/auth/auth.controller.ts`
- Create: `server/src/auth/dto/send-code.dto.ts`
- Create: `server/src/auth/dto/login-by-code.dto.ts`
- Modify: `server/test/auth.e2e-spec.ts`（追加用例）

- [ ] **Step 1: 在 `auth.e2e-spec.ts` 追加测试**

```ts
import { PrismaService } from '../src/common/prisma.service'
// ...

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
```

- [ ] **Step 2: 写 DTOs**

`server/src/auth/dto/send-code.dto.ts`：
```ts
import { IsEmail, IsIn } from 'class-validator'
export class SendCodeDto {
  @IsEmail() email!: string
  @IsIn(['register', 'login', 'reset-password']) purpose!: string
}
```

`server/src/auth/dto/login-by-code.dto.ts`：
```ts
import { IsEmail, IsString, Length } from 'class-validator'
export class LoginByCodeDto {
  @IsEmail() email!: string
  @Length(6, 6) @IsString() code!: string
}
```

- [ ] **Step 3: 改 `auth.service.ts`，加入验证码方法**

```ts
import { MailerService } from '../mailer/mailer.service'
// ...

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mailer: MailerService,
  ) {}

  async sendEmailCode(email: string, purpose: string) {
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)
    await this.prisma.emailCode.create({ data: { email, code, purpose, expiresAt } })
    await this.mailer.send({
      to: email,
      subject: `Your verification code: ${code}`,
      html: `<p>Code: <b>${code}</b>. Expires in 10 minutes.</p>`,
    })
    return { ok: true }
  }

  async loginByCode(email: string, code: string) {
    const row = await this.prisma.emailCode.findFirst({
      where: { email, code, purpose: 'login', consumed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    })
    if (!row) throw new UnauthorizedException('invalid-code')
    await this.prisma.emailCode.update({ where: { id: row.id }, data: { consumed: true } })
    let user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) user = await this.prisma.user.create({ data: { email } })
    if (user.banned) throw new UnauthorizedException('banned')
    return this.issueTokens(user.id, user.email)
  }
```

- [ ] **Step 4: 改 `auth.controller.ts`** 增加两个路由

```ts
import { SendCodeDto } from './dto/send-code.dto'
import { LoginByCodeDto } from './dto/login-by-code.dto'
// ...

  @Post('email-code')
  sendCode(@Body() dto: SendCodeDto) {
    return this.auth.sendEmailCode(dto.email, dto.purpose)
  }

  @Post('login-by-code')
  @HttpCode(200)
  loginByCode(@Body() dto: LoginByCodeDto) {
    return this.auth.loginByCode(dto.email, dto.code)
  }
```

- [ ] **Step 5: 跑测试**

```bash
pnpm --filter server test -- --testPathPattern=auth
```

Expected: 6 个测试通过。

- [ ] **Step 6: 提交**

```bash
git add server/src/auth
git commit -m "feat(auth): email-code passwordless login"
```

---

## Task 8：User —— GET /me

**Files:**
- Create: `server/src/user/user.module.ts`
- Create: `server/src/user/user.controller.ts`
- Create: `server/src/user/user.service.ts`
- Modify: `server/src/app.module.ts`
- Modify: `server/test/auth.e2e-spec.ts`（追加 /me 用例）

- [ ] **Step 1: 加测试用例（在 auth e2e 顶层）**

```ts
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
```

- [ ] **Step 2: 写 `user.service.ts`**

```ts
import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, level: true,
        membershipUntil: true, banned: true, createdAt: true,
      },
    })
    if (!user) throw new NotFoundException()
    return user
  }
}
```

- [ ] **Step 3: 写 `user.controller.ts`**

```ts
import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { UserService } from './user.service'

@Controller('me')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get()
  me(@CurrentUser() u: { id: string }) {
    return this.users.findById(u.id)
  }
}
```

- [ ] **Step 4: 写 `user.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { UserController } from './user.controller'
import { UserService } from './user.service'

@Module({ controllers: [UserController], providers: [UserService], exports: [UserService] })
export class UserModule {}
```

- [ ] **Step 5: 注册到 `app.module.ts`，跑测试**

```bash
pnpm --filter server test -- --testPathPattern=auth
```

Expected: 8 个测试通过。

- [ ] **Step 6: 提交**

```bash
git add server/src/user server/src/app.module.ts server/test
git commit -m "feat(user): GET /me with JWT guard"
```

---

## Task 9：Product —— 列表 + seed 脚本

**Files:**
- Create: `server/src/product/product.module.ts`
- Create: `server/src/product/product.controller.ts`
- Create: `server/src/product/product.service.ts`
- Modify: `server/src/app.module.ts`
- Create: `server/prisma/seed.ts`
- Create: `server/test/product.e2e-spec.ts`

- [ ] **Step 1: 写测试 `server/test/product.e2e-spec.ts`**

```ts
import { INestApplication } from '@nestjs/common'
import * as request from 'supertest'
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
```

- [ ] **Step 2: 写 service / controller / module（标准 CRUD-list 形态）**

`product.service.ts`：
```ts
import { Injectable } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}
  list() {
    return this.prisma.product.findMany({
      where: { visible: true },
      orderBy: { sortOrder: 'asc' },
    })
  }
  getById(id: string) {
    return this.prisma.product.findUnique({ where: { id } })
  }
}
```

`product.controller.ts`：
```ts
import { Controller, Get } from '@nestjs/common'
import { ProductService } from './product.service'
@Controller('products')
export class ProductController {
  constructor(private readonly products: ProductService) {}
  @Get() list() { return this.products.list() }
}
```

`product.module.ts`：
```ts
import { Module } from '@nestjs/common'
import { ProductController } from './product.controller'
import { ProductService } from './product.service'
@Module({ controllers: [ProductController], providers: [ProductService], exports: [ProductService] })
export class ProductModule {}
```

- [ ] **Step 3: 写 seed 脚本 `server/prisma/seed.ts`**

```ts
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const items = [
    { code: 'monthly', name: '月卡', nameEn: 'Monthly Pass', description: '30 天会员', priceCents: 3900, durationDays: 30, level: 'pro', sortOrder: 1 },
    { code: 'quarterly', name: '季卡', nameEn: 'Quarterly Pass', description: '90 天会员', priceCents: 9900, durationDays: 90, level: 'pro', sortOrder: 2 },
    { code: 'yearly', name: '年卡', nameEn: 'Yearly Pass', description: '365 天会员', priceCents: 29900, durationDays: 365, level: 'pro', sortOrder: 3 },
  ]
  for (const it of items) {
    await prisma.product.upsert({ where: { code: it.code }, update: it, create: it })
  }
  console.log('seeded products')
}

main().finally(() => prisma.$disconnect())
```

- [ ] **Step 4: 注册到 `app.module.ts`，跑测试**

```bash
pnpm --filter server test -- --testPathPattern=product
pnpm --filter server prisma:seed
```

Expected: 测试通过；DB 里有 3 个套餐。

- [ ] **Step 5: 提交**

```bash
git add server/src/product server/prisma/seed.ts server/src/app.module.ts server/test
git commit -m "feat(product): public list endpoint + seed"
```

---

## Task 10：Order —— 创建订单状态机

**Files:**
- Create: `server/src/order/order.module.ts`
- Create: `server/src/order/order.controller.ts`
- Create: `server/src/order/order.service.ts`
- Create: `server/src/order/dto/create-order.dto.ts`
- Modify: `server/src/app.module.ts`
- Create: `server/test/order.e2e-spec.ts`

- [ ] **Step 1: 写测试 `server/test/order.e2e-spec.ts`**

```ts
import { INestApplication } from '@nestjs/common'
import * as request from 'supertest'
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
      data: { code: 'M', name: 'M', nameEn: 'M', description: 'd', priceCents: 3900, durationDays: 30, level: 'pro', sortOrder: 1 },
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
```

- [ ] **Step 2: 写 DTO `server/src/order/dto/create-order.dto.ts`**

```ts
import { IsIn, IsString } from 'class-validator'
export class CreateOrderDto {
  @IsString() productId!: string
  @IsIn(['cardkey', 'personal-qr', 'alipay-merchant', 'wechat-merchant', 'stripe', 'usdt']) channel!: string
}
```

- [ ] **Step 3: 写 `order.service.ts`**

```ts
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class OrderService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, productId: string, channel: string) {
    const product = await this.prisma.product.findUnique({ where: { id: productId } })
    if (!product) throw new NotFoundException('product-not-found')
    return this.prisma.order.create({
      data: {
        userId, productId, channel,
        amountCents: product.priceCents,
        status: 'pending',
      },
    })
  }

  async listMine(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { product: { select: { name: true, nameEn: true, code: true } } },
    })
  }

  async getById(orderId: string, userId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } })
    if (!order) throw new NotFoundException('order-not-found')
    if (order.userId !== userId) throw new ForbiddenException()
    return order
  }

  async markPaid(orderId: string, externalRef: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } })
    if (!order) throw new NotFoundException('order-not-found')
    if (order.status === 'paid') return order // 幂等
    if (order.status !== 'pending') throw new ForbiddenException('illegal-transition')
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'paid', paidAt: new Date(), externalRef },
    })
  }
}
```

- [ ] **Step 4: 写 `order.controller.ts`**

```ts
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { OrderService } from './order.service'
import { CreateOrderDto } from './dto/create-order.dto'

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orders: OrderService) {}

  @Post()
  create(@CurrentUser() u: { id: string }, @Body() dto: CreateOrderDto) {
    return this.orders.create(u.id, dto.productId, dto.channel)
  }

  @Get()
  listMine(@CurrentUser() u: { id: string }) {
    return this.orders.listMine(u.id)
  }

  @Get(':id')
  getOne(@CurrentUser() u: { id: string }, @Param('id') id: string) {
    return this.orders.getById(id, u.id)
  }
}
```

- [ ] **Step 5: 写 `order.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { OrderController } from './order.controller'
import { OrderService } from './order.service'
@Module({ controllers: [OrderController], providers: [OrderService], exports: [OrderService] })
export class OrderModule {}
```

- [ ] **Step 6: 注册到 `app.module.ts`，跑测试**

```bash
pnpm --filter server test -- --testPathPattern=order
```

Expected: 3 个测试通过。

- [ ] **Step 7: 提交**

```bash
git add server/src/order server/src/app.module.ts server/test
git commit -m "feat(order): create/list/get with state machine basics"
```

---

## Task 11：Payment 适配层 + CardKey 通道 + 兑换

**Files:**
- Create: `server/src/payment/channels/payment.channel.ts`
- Create: `server/src/payment/channels/cardkey.channel.ts`
- Create: `server/src/payment/payment.service.ts`
- Create: `server/src/payment/payment.module.ts`
- Create: `server/src/cardkey/cardkey.service.ts`
- Create: `server/src/cardkey/cardkey.module.ts`
- Modify: `server/src/order/order.controller.ts`（增加 pay endpoint）
- Modify: `server/src/app.module.ts`
- Create: `server/test/order-cardkey.e2e-spec.ts`

- [ ] **Step 1: 写 e2e 测试 `server/test/order-cardkey.e2e-spec.ts`**

```ts
import { INestApplication } from '@nestjs/common'
import * as request from 'supertest'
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
      data: { code: 'M', name: 'M', nameEn: 'M', description: 'd', priceCents: 3900, durationDays: 30, level: 'pro', sortOrder: 1 },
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
      data: { code: 'Y', name: 'Y', nameEn: 'Y', description: 'd', priceCents: 99, durationDays: 1, level: 'pro', sortOrder: 2 },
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
```

- [ ] **Step 2: 写 `payment.channel.ts`（抽象基类）**

```ts
export interface ChargeContext {
  orderId: string
  userId: string
  amountCents: number
  productId: string
  payload: Record<string, unknown>     // 通道特定输入（如卡密 code）
}

export interface ChargeResult {
  status: 'paid' | 'pending' | 'failed'
  externalRef?: string
  durationDaysGranted?: number
  message?: string
}

export abstract class PaymentChannel {
  abstract readonly code: string
  abstract charge(ctx: ChargeContext): Promise<ChargeResult>
}
```

- [ ] **Step 3: 写 `cardkey.service.ts`**

```ts
import { Injectable } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class CardKeyService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * 原子兑换。返回兑换到的卡密信息（含套餐时长）；
   * 失败抛错。
   */
  async redeem(code: string, productId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const card = await tx.cardKey.findUnique({
        where: { code },
        include: { product: true },
      })
      if (!card) throw new Error('card-not-found')
      if (card.status !== 'unused') throw new Error('card-used-or-void')
      if (card.productId !== productId) throw new Error('card-product-mismatch')
      const updated = await tx.cardKey.update({
        where: { id: card.id },
        data: { status: 'used', redeemedBy: userId, redeemedAt: new Date() },
      })
      return { card: updated, durationDays: card.product.durationDays }
    })
  }
}
```

- [ ] **Step 4: 写 `cardkey.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { CardKeyService } from './cardkey.service'
@Module({ providers: [CardKeyService], exports: [CardKeyService] })
export class CardKeyModule {}
```

- [ ] **Step 5: 写 `cardkey.channel.ts`**

```ts
import { Injectable, BadRequestException } from '@nestjs/common'
import { PaymentChannel, ChargeContext, ChargeResult } from './payment.channel'
import { CardKeyService } from '../../cardkey/cardkey.service'

@Injectable()
export class CardKeyChannel extends PaymentChannel {
  readonly code = 'cardkey'
  constructor(private readonly cards: CardKeyService) { super() }

  async charge(ctx: ChargeContext): Promise<ChargeResult> {
    const codeInput = String(ctx.payload?.cardKeyCode ?? '')
    if (!codeInput) throw new BadRequestException('cardKeyCode-required')
    try {
      const { card, durationDays } = await this.cards.redeem(codeInput, ctx.productId, ctx.userId)
      return { status: 'paid', externalRef: `card:${card.id}`, durationDaysGranted: durationDays }
    } catch (e) {
      throw new BadRequestException((e as Error).message)
    }
  }
}
```

- [ ] **Step 6: 写 `payment.service.ts`**（按 channel code 分发 + 入账后联动）

```ts
import { Injectable, BadRequestException } from '@nestjs/common'
import { PaymentChannel } from './channels/payment.channel'
import { CardKeyChannel } from './channels/cardkey.channel'
import { OrderService } from '../order/order.service'
import { MembershipService } from '../membership/membership.service'

@Injectable()
export class PaymentService {
  private readonly map = new Map<string, PaymentChannel>()
  constructor(
    cardKey: CardKeyChannel,
    private readonly orders: OrderService,
    private readonly membership: MembershipService,
  ) {
    this.register(cardKey)
  }

  register(ch: PaymentChannel) { this.map.set(ch.code, ch) }

  async pay(orderId: string, userId: string, payload: Record<string, unknown>) {
    const order = await this.orders.getById(orderId, userId)
    if (order.status !== 'pending') throw new BadRequestException('order-not-pending')
    const channel = this.map.get(order.channel)
    if (!channel) throw new BadRequestException('unknown-channel')

    const result = await channel.charge({
      orderId: order.id,
      userId: order.userId,
      amountCents: order.amountCents,
      productId: order.productId,
      payload,
    })

    if (result.status !== 'paid') throw new BadRequestException(result.message ?? 'pay-failed')

    const paidOrder = await this.orders.markPaid(order.id, result.externalRef ?? '')
    if (result.durationDaysGranted) {
      await this.membership.extend(userId, result.durationDaysGranted)
    }
    return paidOrder
  }
}
```

- [ ] **Step 7: 写 `payment.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { PaymentService } from './payment.service'
import { CardKeyChannel } from './channels/cardkey.channel'
import { CardKeyModule } from '../cardkey/cardkey.module'
import { OrderModule } from '../order/order.module'
import { MembershipModule } from '../membership/membership.module'

@Module({
  imports: [CardKeyModule, OrderModule, MembershipModule],
  providers: [PaymentService, CardKeyChannel],
  exports: [PaymentService],
})
export class PaymentModule {}
```

- [ ] **Step 8: 改 `order.controller.ts`** 增加 pay endpoint

```ts
// 顶部 import:
import { PaymentService } from '../payment/payment.service'
// 在构造函数注入 PaymentService:
  constructor(
    private readonly orders: OrderService,
    private readonly payments: PaymentService,
  ) {}
// 新增方法:
  @Post(':id/pay')
  @HttpCode(200)
  pay(
    @CurrentUser() u: { id: string },
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.payments.pay(id, u.id, body)
  }
```

把 `import { HttpCode }` 加上。同时改 `order.module.ts` import `PaymentModule`：

```ts
import { PaymentModule } from '../payment/payment.module'
@Module({
  imports: [PaymentModule],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService],
})
```

注意 OrderModule ↔ PaymentModule 互相依赖：`PaymentModule` 需要 `OrderService`，`OrderController` 需要 `PaymentService`。解决：让 `OrderModule` `forwardRef(() => PaymentModule)`。

```ts
// order.module.ts
import { Module, forwardRef } from '@nestjs/common'
import { PaymentModule } from '../payment/payment.module'

@Module({
  imports: [forwardRef(() => PaymentModule)],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
```

```ts
// payment.module.ts 中也对 OrderModule 用 forwardRef:
import { Module, forwardRef } from '@nestjs/common'
import { OrderModule } from '../order/order.module'
@Module({
  imports: [CardKeyModule, forwardRef(() => OrderModule), MembershipModule],
  ...
})
```

```ts
// order.controller.ts inject:
constructor(
  private readonly orders: OrderService,
  @Inject(forwardRef(() => PaymentService)) private readonly payments: PaymentService,
) {}
```

- [ ] **Step 9: 跑测试（注意此 Task 依赖 Task 12 的 MembershipService — 顺序上把 Task 12 的代码先写完再跑测试，或本步先写 stub `MembershipService.extend(){}` 占位，待 Task 12 替换）**

为了不阻塞测试，本 Task 先把 `MembershipService.extend` 实现成最小可用：见 Task 12 Step 2。

- [ ] **Step 10: 提交**（合并 Task 12 后一起提交，或者先 stub 提交）

```bash
git add server/src/payment server/src/cardkey server/src/order
git commit -m "feat(payment): adapter layer + cardkey channel"
```

---

## Task 12：Membership —— extend + 对镜像站 verify API

**Files:**
- Create: `server/src/membership/membership.service.ts`
- Create: `server/src/membership/membership.controller.ts`
- Create: `server/src/membership/public-membership.controller.ts`
- Create: `server/src/membership/membership.module.ts`
- Create: `server/src/common/internal-token.guard.ts`
- Modify: `server/src/app.module.ts`
- Create: `server/test/membership-verify.e2e-spec.ts`

- [ ] **Step 1: 写测试 `server/test/membership-verify.e2e-spec.ts`**

```ts
import { INestApplication } from '@nestjs/common'
import * as request from 'supertest'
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
```

- [ ] **Step 2: 写 `membership.service.ts`**

```ts
import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class MembershipService {
  constructor(private readonly prisma: PrismaService) {}

  async extend(userId: string, days: number, level = 'pro') {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new NotFoundException('user-not-found')
    const base = user.membershipUntil && user.membershipUntil > new Date() ? user.membershipUntil : new Date()
    const newUntil = new Date(base.getTime() + days * 86400_000)
    return this.prisma.user.update({
      where: { id: userId },
      data: { membershipUntil: newUntil, level },
    })
  }

  async getMine(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new NotFoundException()
    return {
      level: user.level,
      membershipUntil: user.membershipUntil,
      banned: user.banned,
    }
  }

  async verifyByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } })
    if (!user) return { valid: false, reason: 'user-not-found' as const }
    if (user.banned) return { valid: false, reason: 'banned' as const }
    if (!user.membershipUntil || user.membershipUntil < new Date()) {
      return { valid: false, reason: 'no-active-membership' as const }
    }
    return {
      valid: true,
      userId: user.id,
      email: user.email,
      expiresAt: user.membershipUntil,
      level: user.level,
      banned: false,
    }
  }
}
```

- [ ] **Step 3: 写 `internal-token.guard.ts`**

```ts
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class InternalTokenGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest()
    const expected = this.config.getOrThrow<string>('INTERNAL_API_TOKEN')
    if (req.headers['x-internal-token'] !== expected) throw new UnauthorizedException()
    return true
  }
}
```

- [ ] **Step 4: 写 `membership.controller.ts`**（用户端 /me/membership）

```ts
import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { MembershipService } from './membership.service'

@Controller('me/membership')
@UseGuards(JwtAuthGuard)
export class MembershipController {
  constructor(private readonly ms: MembershipService) {}
  @Get() mine(@CurrentUser() u: { id: string }) { return this.ms.getMine(u.id) }
}
```

- [ ] **Step 5: 写 `public-membership.controller.ts`**（暴露给镜像站）

```ts
import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { InternalTokenGuard } from '../common/internal-token.guard'
import { MembershipService } from './membership.service'

@Controller('membership')
@UseGuards(InternalTokenGuard)
export class PublicMembershipController {
  constructor(private readonly ms: MembershipService) {}
  @Get('verify')
  verify(@Query('email') email: string) {
    return this.ms.verifyByEmail(email)
  }
}
```

- [ ] **Step 6: 写 `membership.module.ts`**

```ts
import { Module } from '@nestjs/common'
import { MembershipService } from './membership.service'
import { MembershipController } from './membership.controller'
import { PublicMembershipController } from './public-membership.controller'

@Module({
  providers: [MembershipService],
  controllers: [MembershipController, PublicMembershipController],
  exports: [MembershipService],
})
export class MembershipModule {}
```

- [ ] **Step 7: 注册到 `app.module.ts`**（加 `MembershipModule` 到 imports）

- [ ] **Step 8: 跑全部测试**

```bash
pnpm --filter server test
```

Expected: Task 6/7/8/9/10/11/12 全部测试通过（约 20 用例）。

- [ ] **Step 9: 提交**

```bash
git add server/src/membership server/src/common/internal-token.guard.ts server/src/app.module.ts server/test/membership-verify.e2e-spec.ts
git commit -m "feat(membership): extend service + /me/membership + /api/membership/verify for mirror"
```

---

## Task 13：Website 前端骨架

**Files:**
- Create: `apps/website/package.json`
- Create: `apps/website/vite.config.ts`
- Create: `apps/website/tsconfig.json`
- Create: `apps/website/index.html`
- Create: `apps/website/src/main.tsx`
- Create: `apps/website/src/App.tsx`
- Create: `apps/website/src/i18n.ts`
- Create: `apps/website/src/locales/zh.json`
- Create: `apps/website/src/locales/en.json`
- Create: `apps/website/src/api/http.ts`
- Create: `apps/website/src/store/auth.ts`
- Create: `apps/website/src/components/{LanguageSwitch,ProtectedRoute,Header,Footer}.tsx`
- Create: `apps/website/src/routes/Landing.tsx`

- [ ] **Step 1: 写 `apps/website/package.json`**

```json
{
  "name": "website",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "antd": "^5.16.0",
    "axios": "^1.6.8",
    "i18next": "^23.10.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-i18next": "^14.1.0",
    "react-router-dom": "^6.22.0",
    "zustand": "^4.5.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.2.0"
  }
}
```

- [ ] **Step 2: 写 `apps/website/vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'dev-deploy' ? '/dev/' : '/',
  server: { port: 5173, proxy: { '/api': 'http://localhost:3001' } },
  build: { outDir: 'dist' },
}))
```

注意：`base` 在 dev 部署到 `/dev/` 子路径，prod 走 `/`。Vite build 命令用 `--mode dev-deploy` 时切换。

- [ ] **Step 3: 写 `apps/website/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "allowImportingTsExtensions": false,
    "noEmit": true,
    "resolveJsonModule": true,
    "isolatedModules": true
  },
  "include": ["src"]
}
```

- [ ] **Step 4: 写 `apps/website/index.html`**

```html
<!doctype html>
<html lang="zh">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Claude AI Web</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: 写 `apps/website/src/locales/zh.json`**

```json
{
  "nav": { "home": "首页", "pricing": "套餐", "login": "登录", "register": "注册", "dashboard": "用户中心" },
  "landing": { "hero": "用我们的 Claude，秒级开通", "cta": "查看套餐" },
  "auth": {
    "email": "邮箱", "password": "密码", "code": "验证码",
    "loginBtn": "登录", "registerBtn": "注册", "sendCode": "发送验证码",
    "loginByPwd": "密码登录", "loginByCode": "验证码登录"
  },
  "pricing": { "title": "套餐", "buyNow": "立即购买", "duration": "天数", "level": "等级" },
  "checkout": { "title": "结算", "channel": "支付方式", "channelCardkey": "卡密", "cardKeyCode": "卡密兑换码", "submit": "提交", "paid": "支付成功" },
  "dashboard": { "title": "用户中心", "membership": "会员状态", "validUntil": "到期日", "noMembership": "暂无会员" }
}
```

- [ ] **Step 6: 写 `apps/website/src/locales/en.json`**

```json
{
  "nav": { "home": "Home", "pricing": "Pricing", "login": "Login", "register": "Sign up", "dashboard": "Dashboard" },
  "landing": { "hero": "Your Claude, instant access", "cta": "See Pricing" },
  "auth": {
    "email": "Email", "password": "Password", "code": "Code",
    "loginBtn": "Login", "registerBtn": "Sign up", "sendCode": "Send code",
    "loginByPwd": "Password login", "loginByCode": "Code login"
  },
  "pricing": { "title": "Pricing", "buyNow": "Buy now", "duration": "Days", "level": "Level" },
  "checkout": { "title": "Checkout", "channel": "Payment", "channelCardkey": "Card Key", "cardKeyCode": "Redeem code", "submit": "Submit", "paid": "Paid" },
  "dashboard": { "title": "Dashboard", "membership": "Membership", "validUntil": "Valid until", "noMembership": "No membership" }
}
```

- [ ] **Step 7: 写 `apps/website/src/i18n.ts`**

```ts
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import zh from './locales/zh.json'
import en from './locales/en.json'

i18n.use(initReactI18next).init({
  resources: { zh: { translation: zh }, en: { translation: en } },
  lng: localStorage.getItem('lng') ?? (navigator.language.startsWith('zh') ? 'zh' : 'en'),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export default i18n
```

- [ ] **Step 8: 写 `apps/website/src/api/http.ts`**

```ts
import axios from 'axios'

function resolveApiBase(): string {
  const { origin, pathname } = window.location
  // dev 部署在 /dev/，prod 在 /
  return pathname.startsWith('/dev') ? `${origin}/api-dev` : `${origin}/api`
}

export const http = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : resolveApiBase(),
  timeout: 15000,
})

http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('accessToken')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

http.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('accessToken')
    }
    return Promise.reject(err)
  },
)
```

- [ ] **Step 9: 写 `apps/website/src/store/auth.ts`**

```ts
import { create } from 'zustand'

interface User { id: string; email: string }
interface State {
  token: string | null
  user: User | null
  setSession: (t: string, u: User) => void
  clear: () => void
}

export const useAuth = create<State>((set) => ({
  token: localStorage.getItem('accessToken'),
  user: JSON.parse(localStorage.getItem('user') ?? 'null'),
  setSession: (token, user) => {
    localStorage.setItem('accessToken', token)
    localStorage.setItem('user', JSON.stringify(user))
    set({ token, user })
  },
  clear: () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    set({ token: null, user: null })
  },
}))
```

- [ ] **Step 10: 写 `apps/website/src/components/LanguageSwitch.tsx`**

```tsx
import { Select } from 'antd'
import { useTranslation } from 'react-i18next'

export function LanguageSwitch() {
  const { i18n } = useTranslation()
  return (
    <Select
      size="small"
      value={i18n.language.startsWith('zh') ? 'zh' : 'en'}
      onChange={(v) => { i18n.changeLanguage(v); localStorage.setItem('lng', v) }}
      options={[{ value: 'zh', label: '中文' }, { value: 'en', label: 'EN' }]}
    />
  )
}
```

- [ ] **Step 11: 写 `apps/website/src/components/ProtectedRoute.tsx`**

```tsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { PropsWithChildren } from 'react'

export function ProtectedRoute({ children }: PropsWithChildren) {
  const token = useAuth((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}
```

- [ ] **Step 12: 写 `apps/website/src/components/Header.tsx` 和 `Footer.tsx`**

`Header.tsx`：
```tsx
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from 'antd'
import { useAuth } from '../store/auth'
import { LanguageSwitch } from './LanguageSwitch'

export function Header() {
  const { t } = useTranslation()
  const { token, clear } = useAuth()
  return (
    <header style={{ display: 'flex', alignItems: 'center', padding: '12px 24px', borderBottom: '1px solid #eee' }}>
      <Link to="/" style={{ marginRight: 24, fontWeight: 700 }}>Claude AI Web</Link>
      <nav style={{ display: 'flex', gap: 16, flex: 1 }}>
        <Link to="/">{t('nav.home')}</Link>
        <Link to="/pricing">{t('nav.pricing')}</Link>
        {token && <Link to="/dashboard">{t('nav.dashboard')}</Link>}
      </nav>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <LanguageSwitch />
        {token ? (
          <Button onClick={clear}>Logout</Button>
        ) : (
          <>
            <Link to="/login"><Button>{t('nav.login')}</Button></Link>
            <Link to="/register"><Button type="primary">{t('nav.register')}</Button></Link>
          </>
        )}
      </div>
    </header>
  )
}
```

`Footer.tsx`：
```tsx
export function Footer() {
  return (
    <footer style={{ padding: 24, color: '#888', textAlign: 'center' }}>
      © {new Date().getFullYear()} Claude AI Web
    </footer>
  )
}
```

- [ ] **Step 13: 写 `apps/website/src/routes/Landing.tsx`**

```tsx
import { Button } from 'antd'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export function Landing() {
  const { t } = useTranslation()
  return (
    <main style={{ padding: '80px 24px', textAlign: 'center' }}>
      <h1 style={{ fontSize: 48 }}>{t('landing.hero')}</h1>
      <Link to="/pricing">
        <Button type="primary" size="large" style={{ marginTop: 24 }}>
          {t('landing.cta')}
        </Button>
      </Link>
    </main>
  )
}
```

- [ ] **Step 14: 写 `apps/website/src/App.tsx`**

```tsx
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Landing } from './routes/Landing'

export function App() {
  const basename = window.location.pathname.startsWith('/dev') ? '/dev' : '/'
  return (
    <BrowserRouter basename={basename}>
      <Header />
      <Routes>
        <Route path="/" element={<Landing />} />
        {/* 后续 Task 添加其他路由 */}
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}
```

- [ ] **Step 15: 写 `apps/website/src/main.tsx`**

```tsx
import { createRoot } from 'react-dom/client'
import { ConfigProvider } from 'antd'
import { App } from './App'
import './i18n'

createRoot(document.getElementById('root')!).render(
  <ConfigProvider>
    <App />
  </ConfigProvider>,
)
```

- [ ] **Step 16: 安装、跑 dev、看页面**

```bash
pnpm install
pnpm --filter website dev
```

打开 `http://localhost:5173` 应看到 Landing 页与中英切换可工作。

- [ ] **Step 17: 提交**

```bash
git add apps/website
git commit -m "feat(website): React+Vite+Antd+i18n skeleton with landing page"
```

---

## Task 14：Website 注册 / 登录页面

**Files:**
- Create: `apps/website/src/api/auth.ts`
- Create: `apps/website/src/routes/Login.tsx`
- Create: `apps/website/src/routes/Register.tsx`
- Create: `apps/website/src/routes/LoginByCode.tsx`
- Modify: `apps/website/src/App.tsx`

- [ ] **Step 1: 写 `apps/website/src/api/auth.ts`**

```ts
import { http } from './http'

export const authApi = {
  register: (email: string, password: string) =>
    http.post('/auth/register', { email, password }).then((r) => r.data),
  login: (email: string, password: string) =>
    http.post('/auth/login', { email, password }).then((r) => r.data),
  sendCode: (email: string, purpose = 'login') =>
    http.post('/auth/email-code', { email, purpose }).then((r) => r.data),
  loginByCode: (email: string, code: string) =>
    http.post('/auth/login-by-code', { email, code }).then((r) => r.data),
}
```

- [ ] **Step 2: 写 `Register.tsx`**

```tsx
import { Form, Input, Button, Card, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../api/auth'
import { useAuth } from '../store/auth'

export function Register() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)

  async function onFinish(v: { email: string; password: string }) {
    try {
      const data = await authApi.register(v.email, v.password)
      setSession(data.accessToken, data.user)
      message.success('OK')
      nav('/dashboard')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Card style={{ maxWidth: 420, margin: '60px auto' }} title={t('nav.register')}>
      <Form layout="vertical" onFinish={onFinish}>
        <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="password" label={t('auth.password')} rules={[{ required: true, min: 6 }]}>
          <Input.Password />
        </Form.Item>
        <Button type="primary" htmlType="submit" block>{t('auth.registerBtn')}</Button>
      </Form>
    </Card>
  )
}
```

- [ ] **Step 3: 写 `Login.tsx`**

```tsx
import { Form, Input, Button, Card, message, Tabs } from 'antd'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { authApi } from '../api/auth'
import { useAuth } from '../store/auth'

export function Login() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)

  async function loginPwd(v: { email: string; password: string }) {
    try {
      const data = await authApi.login(v.email, v.password)
      setSession(data.accessToken, data.user)
      nav('/dashboard')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Card style={{ maxWidth: 420, margin: '60px auto' }} title={t('nav.login')}>
      <Tabs items={[
        { key: 'pwd', label: t('auth.loginByPwd'), children: (
          <Form layout="vertical" onFinish={loginPwd}>
            <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
            <Form.Item name="password" label={t('auth.password')} rules={[{ required: true }]}><Input.Password /></Form.Item>
            <Button type="primary" htmlType="submit" block>{t('auth.loginBtn')}</Button>
            <div style={{ marginTop: 12, textAlign: 'center' }}>
              <Link to="/register">→ {t('nav.register')}</Link>
            </div>
          </Form>
        )},
        { key: 'code', label: t('auth.loginByCode'), children: <LoginByCode /> },
      ]} />
    </Card>
  )
}

function LoginByCode() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const setSession = useAuth((s) => s.setSession)
  const [form] = Form.useForm()
  async function sendCode() {
    const email = form.getFieldValue('email')
    if (!email) return message.warning('email required')
    await authApi.sendCode(email, 'login')
    message.success('code sent')
  }
  async function onFinish(v: { email: string; code: string }) {
    try {
      const data = await authApi.loginByCode(v.email, v.code)
      setSession(data.accessToken, data.user)
      nav('/dashboard')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Form layout="vertical" form={form} onFinish={onFinish}>
      <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
      <Form.Item name="code" label={t('auth.code')} rules={[{ required: true, len: 6 }]}>
        <Input addonAfter={<a onClick={sendCode}>{t('auth.sendCode')}</a>} />
      </Form.Item>
      <Button type="primary" htmlType="submit" block>{t('auth.loginBtn')}</Button>
    </Form>
  )
}
```

- [ ] **Step 4: 改 `App.tsx`** 加上 `/login` 和 `/register` 路由

```tsx
import { Login } from './routes/Login'
import { Register } from './routes/Register'
// ...
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
```

- [ ] **Step 5: 手测**

启动后端：
```bash
pnpm --filter server start:dev
```
启动前端：
```bash
pnpm --filter website dev
```
访问 `http://localhost:5173/register`，注册一个账号，刷新看 Header 显示登录态。

- [ ] **Step 6: 提交**

```bash
git add apps/website
git commit -m "feat(website): register and login pages (password + email-code)"
```

---

## Task 15：Website Pricing + Checkout + 卡密兑换 UI

**Files:**
- Create: `apps/website/src/api/product.ts`
- Create: `apps/website/src/api/order.ts`
- Create: `apps/website/src/routes/Pricing.tsx`
- Create: `apps/website/src/routes/Checkout.tsx`
- Create: `apps/website/src/routes/CheckoutResult.tsx`
- Modify: `apps/website/src/App.tsx`

- [ ] **Step 1: 写 `api/product.ts` 和 `api/order.ts`**

```ts
// api/product.ts
import { http } from './http'
export interface Product {
  id: string; code: string; name: string; nameEn: string;
  description: string; priceCents: number; durationDays: number; level: string
}
export const productApi = {
  list: () => http.get<Product[]>('/products').then((r) => r.data),
}
```

```ts
// api/order.ts
import { http } from './http'
export interface Order {
  id: string; productId: string; channel: string;
  amountCents: number; status: string; createdAt: string; paidAt: string | null
}
export const orderApi = {
  create: (productId: string, channel: string) =>
    http.post<Order>('/orders', { productId, channel }).then((r) => r.data),
  pay: (orderId: string, payload: Record<string, unknown>) =>
    http.post<Order>(`/orders/${orderId}/pay`, payload).then((r) => r.data),
  getOne: (orderId: string) => http.get<Order>(`/orders/${orderId}`).then((r) => r.data),
  listMine: () => http.get<Order[]>('/orders').then((r) => r.data),
}
```

- [ ] **Step 2: 写 `Pricing.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { Card, Button, Row, Col, Tag } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { productApi, Product } from '../api/product'
import { useAuth } from '../store/auth'

export function Pricing() {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState<Product[]>([])
  const token = useAuth((s) => s.token)
  const nav = useNavigate()
  useEffect(() => { productApi.list().then(setItems) }, [])

  function buy(p: Product) {
    if (!token) return nav('/login')
    nav(`/checkout/${p.id}`)
  }

  return (
    <div style={{ padding: 32 }}>
      <h2>{t('pricing.title')}</h2>
      <Row gutter={16}>
        {items.map((p) => (
          <Col span={8} key={p.id}>
            <Card title={i18n.language === 'zh' ? p.name : p.nameEn} bordered>
              <p>{p.description}</p>
              <p><Tag>{t('pricing.duration')}: {p.durationDays}</Tag> <Tag>{t('pricing.level')}: {p.level}</Tag></p>
              <p style={{ fontSize: 28, fontWeight: 700 }}>¥{(p.priceCents / 100).toFixed(2)}</p>
              <Button type="primary" block onClick={() => buy(p)}>{t('pricing.buyNow')}</Button>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  )
}
```

- [ ] **Step 3: 写 `Checkout.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { Card, Radio, Input, Button, message } from 'antd'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { orderApi } from '../api/order'
import { productApi, Product } from '../api/product'

export function Checkout() {
  const { productId = '' } = useParams()
  const nav = useNavigate()
  const { t, i18n } = useTranslation()
  const [product, setProduct] = useState<Product | null>(null)
  const [channel, setChannel] = useState('cardkey')
  const [cardKeyCode, setCardKeyCode] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    productApi.list().then((items) => setProduct(items.find((p) => p.id === productId) ?? null))
  }, [productId])

  async function submit() {
    if (!product) return
    setLoading(true)
    try {
      const order = await orderApi.create(product.id, channel)
      if (channel === 'cardkey') {
        const paid = await orderApi.pay(order.id, { cardKeyCode })
        message.success(t('checkout.paid'))
        nav(`/checkout/result/${paid.id}`)
      }
      // 其他通道 Plan 2 / Plan 4 实现
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    } finally { setLoading(false) }
  }

  if (!product) return <div style={{ padding: 32 }}>Loading...</div>
  return (
    <Card style={{ maxWidth: 600, margin: '32px auto' }} title={t('checkout.title')}>
      <p><b>{i18n.language === 'zh' ? product.name : product.nameEn}</b> · ¥{(product.priceCents/100).toFixed(2)}</p>
      <div style={{ marginBottom: 16 }}>
        <div style={{ marginBottom: 8 }}>{t('checkout.channel')}</div>
        <Radio.Group value={channel} onChange={(e) => setChannel(e.target.value)}>
          <Radio.Button value="cardkey">{t('checkout.channelCardkey')}</Radio.Button>
        </Radio.Group>
      </div>
      {channel === 'cardkey' && (
        <Input placeholder={t('checkout.cardKeyCode')} value={cardKeyCode} onChange={(e) => setCardKeyCode(e.target.value)} />
      )}
      <Button type="primary" block loading={loading} onClick={submit} style={{ marginTop: 16 }}>
        {t('checkout.submit')}
      </Button>
    </Card>
  )
}
```

- [ ] **Step 4: 写 `CheckoutResult.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Card, Result } from 'antd'
import { orderApi, Order } from '../api/order'
import { useTranslation } from 'react-i18next'

export function CheckoutResult() {
  const { orderId = '' } = useParams()
  const { t } = useTranslation()
  const [order, setOrder] = useState<Order | null>(null)
  useEffect(() => { orderApi.getOne(orderId).then(setOrder) }, [orderId])

  if (!order) return <div style={{ padding: 32 }}>Loading...</div>
  return (
    <Card style={{ maxWidth: 600, margin: '32px auto' }}>
      <Result
        status={order.status === 'paid' ? 'success' : 'info'}
        title={order.status === 'paid' ? t('checkout.paid') : order.status}
        extra={<Link to="/dashboard">→ {t('nav.dashboard')}</Link>}
      />
    </Card>
  )
}
```

- [ ] **Step 5: 改 `App.tsx`** 加路由（用 `ProtectedRoute`）

```tsx
import { Pricing } from './routes/Pricing'
import { Checkout } from './routes/Checkout'
import { CheckoutResult } from './routes/CheckoutResult'
import { ProtectedRoute } from './components/ProtectedRoute'
// ...
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/checkout/:productId" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
        <Route path="/checkout/result/:orderId" element={<ProtectedRoute><CheckoutResult /></ProtectedRoute>} />
```

- [ ] **Step 6: 手测**

提前在后端 DB 插一个卡密：
```bash
cd server
pnpm prisma:seed
# 然后用 prisma studio 或 SQL 在 monthly 套餐下加一个 batch + 一张 cardkey 'TESTCARD0001'
```

或快速 SQL：
```sql
INSERT INTO CardKeyBatch (id, productId, total) VALUES ('b1', (SELECT id FROM Product WHERE code='monthly'), 1);
INSERT INTO CardKey (id, code, batchId, productId, status) VALUES ('c1', 'TESTCARD0001', 'b1', (SELECT id FROM Product WHERE code='monthly'), 'unused');
```

浏览器走流程：注册 → /pricing → 月卡 → 选卡密 → 输 `TESTCARD0001` → 成功。

- [ ] **Step 7: 提交**

```bash
git add apps/website
git commit -m "feat(website): pricing/checkout pages with cardkey channel"
```

---

## Task 16：Website Dashboard

**Files:**
- Create: `apps/website/src/api/membership.ts`
- Create: `apps/website/src/routes/Dashboard.tsx`
- Modify: `apps/website/src/App.tsx`

- [ ] **Step 1: 写 `api/membership.ts`**

```ts
import { http } from './http'

export interface Membership {
  level: string; membershipUntil: string | null; banned: boolean
}
export const membershipApi = {
  mine: () => http.get<Membership>('/me/membership').then((r) => r.data),
}
```

- [ ] **Step 2: 写 `Dashboard.tsx`**

```tsx
import { useEffect, useState } from 'react'
import { Card, Tag, Table } from 'antd'
import { useTranslation } from 'react-i18next'
import { membershipApi, Membership } from '../api/membership'
import { orderApi, Order } from '../api/order'

export function Dashboard() {
  const { t } = useTranslation()
  const [m, setM] = useState<Membership | null>(null)
  const [orders, setOrders] = useState<Order[]>([])

  useEffect(() => {
    membershipApi.mine().then(setM)
    orderApi.listMine().then(setOrders)
  }, [])

  return (
    <div style={{ padding: 32 }}>
      <h2>{t('dashboard.title')}</h2>
      <Card style={{ marginBottom: 16 }} title={t('dashboard.membership')}>
        {m?.membershipUntil ? (
          <p>
            <Tag color="green">{m.level}</Tag>
            {t('dashboard.validUntil')}: {new Date(m.membershipUntil).toLocaleDateString()}
          </p>
        ) : <p>{t('dashboard.noMembership')}</p>}
      </Card>
      <Card title="Orders">
        <Table
          rowKey="id"
          dataSource={orders}
          columns={[
            { title: 'ID', dataIndex: 'id' },
            { title: 'Amount', dataIndex: 'amountCents', render: (v: number) => `¥${(v/100).toFixed(2)}` },
            { title: 'Channel', dataIndex: 'channel' },
            { title: 'Status', dataIndex: 'status' },
            { title: 'Created', dataIndex: 'createdAt', render: (v: string) => new Date(v).toLocaleString() },
          ]}
        />
      </Card>
    </div>
  )
}
```

- [ ] **Step 3: 改 `App.tsx`** 加 `/dashboard`

```tsx
import { Dashboard } from './routes/Dashboard'
// ...
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
```

- [ ] **Step 4: 手测**：注册 → 充卡密 → 进 dashboard 看到会员到期日 + 订单列表

- [ ] **Step 5: 提交**

```bash
git add apps/website
git commit -m "feat(website): dashboard with membership status and orders"
```

---

## Task 17：Admin 前端骨架（占位）

**Files:**
- Create: `apps/admin/package.json`
- Create: `apps/admin/vite.config.ts`
- Create: `apps/admin/tsconfig.json`
- Create: `apps/admin/index.html`
- Create: `apps/admin/src/main.tsx`
- Create: `apps/admin/src/App.tsx`
- Create: `apps/admin/src/api/http.ts`
- Create: `apps/admin/src/routes/Login.tsx`
- Create: `apps/admin/src/routes/Dashboard.tsx`

> Plan 1 admin 只做"能登录、能看到一句话占位"。真正的 CRUD 在 Plan 2。

- [ ] **Step 1: 写 `apps/admin/package.json`**

```json
{
  "name": "admin",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": { "dev": "vite --port 5174", "build": "tsc -b && vite build", "preview": "vite preview" },
  "dependencies": {
    "antd": "^5.16.0", "axios": "^1.6.8",
    "react": "^18.2.0", "react-dom": "^18.2.0",
    "react-router-dom": "^6.22.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0", "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0", "typescript": "^5.3.0", "vite": "^5.2.0"
  }
}
```

- [ ] **Step 2: 写 `apps/admin/vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'dev-deploy' ? '/dev/admin/' : '/admin/',
  server: { port: 5174, proxy: { '/api': 'http://localhost:3001' } },
}))
```

- [ ] **Step 3: 复制 `tsconfig.json` 与 website 一致；写 `index.html`（title 改 Admin）；写 `api/http.ts`（与 website 同；token key 用 `adminAccessToken`）**

`apps/admin/src/api/http.ts`：
```ts
import axios from 'axios'
function resolveApiBase(): string {
  const { origin, pathname } = window.location
  return pathname.startsWith('/dev') ? `${origin}/api-dev` : `${origin}/api`
}
export const http = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : resolveApiBase(),
  timeout: 15000,
})
http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('adminAccessToken')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})
```

- [ ] **Step 4: 写 `routes/Login.tsx` 和 `routes/Dashboard.tsx`**（Plan 1 仅占位 + 后端登录复用 user JWT，Plan 2 再补 admin 专用 role/guard）

```tsx
// Login.tsx
import { Form, Input, Button, Card, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { http } from '../api/http'

export function Login() {
  const nav = useNavigate()
  async function onFinish(v: { email: string; password: string }) {
    try {
      const { data } = await http.post('/auth/login', v)
      localStorage.setItem('adminAccessToken', data.accessToken)
      nav('/')
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    }
  }
  return (
    <Card style={{ maxWidth: 420, margin: '60px auto' }} title="Admin Login">
      <Form layout="vertical" onFinish={onFinish}>
        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
        <Form.Item name="password" label="Password" rules={[{ required: true }]}><Input.Password /></Form.Item>
        <Button type="primary" htmlType="submit" block>Login</Button>
      </Form>
    </Card>
  )
}
```

```tsx
// Dashboard.tsx
export function Dashboard() {
  return <div style={{ padding: 32 }}>Admin dashboard placeholder (Plan 2 fills this).</div>
}
```

- [ ] **Step 5: 写 `App.tsx` 和 `main.tsx`**（标准 BrowserRouter，basename 根据 path 解析；token 不存在跳 /login）

```tsx
// App.tsx
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import { Login } from './routes/Login'
import { Dashboard } from './routes/Dashboard'

export function App() {
  const basename = window.location.pathname.startsWith('/dev/admin') ? '/dev/admin'
                 : window.location.pathname.startsWith('/admin') ? '/admin' : '/'
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={localStorage.getItem('adminAccessToken') ? <Dashboard /> : <Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
```

```tsx
// main.tsx
import { createRoot } from 'react-dom/client'
import { ConfigProvider } from 'antd'
import { App } from './App'
createRoot(document.getElementById('root')!).render(<ConfigProvider><App /></ConfigProvider>)
```

- [ ] **Step 6: 跑 dev 看页面**

```bash
pnpm --filter admin dev
```

打开 `http://localhost:5174` 可见 admin login。

- [ ] **Step 7: 提交**

```bash
git add apps/admin
git commit -m "feat(admin): React skeleton with placeholder dashboard"
```

---

## Task 18：部署脚本 + PM2 ecosystem + .env 模板

**Files:**
- Create: `scripts/deploy-dev.sh`
- Create: `scripts/deploy-prod.sh`
- Create: `scripts/pm2.ecosystem.cjs`
- Create: `server/.env.prod.example`
- Create: `server/.env.dev.example`
- Create: `nginx.example.conf`

按 `web-team-conventions` + `deploy` skill 约定：同一子域，prod `/` + `/api`，dev `/dev` + `/api-dev`，本地 build + rsync + PM2。

- [ ] **Step 1: 写 `scripts/pm2.ecosystem.cjs`**

```js
module.exports = {
  apps: [
    {
      name: 'claude-ai-web-backend-prod',
      cwd: '/var/www/claude-ai-web/prod/backend',
      script: 'dist/main.js',
      env: { NODE_ENV: 'production', PORT: 3001 },
      exec_mode: 'fork',
      instances: 1,
    },
    {
      name: 'claude-ai-web-backend-dev',
      cwd: '/var/www/claude-ai-web/dev/backend',
      script: 'dist/main.js',
      env: { NODE_ENV: 'development', PORT: 3011 },
      exec_mode: 'fork',
      instances: 1,
    },
  ],
}
```

- [ ] **Step 2: 写 `scripts/deploy-dev.sh`**

```bash
#!/usr/bin/env bash
set -euo pipefail

# 环境变量必填：DEPLOY_HOST=user@host
: "${DEPLOY_HOST:?DEPLOY_HOST not set}"
REMOTE_BASE=${REMOTE_BASE:-/var/www/claude-ai-web}

echo "==> build server"
pnpm --filter server prisma:generate
pnpm --filter server build

echo "==> build frontends (dev mode)"
pnpm --filter website build -- --mode dev-deploy
pnpm --filter admin build -- --mode dev-deploy

echo "==> rsync backend"
rsync -az --delete \
  --exclude node_modules \
  server/dist/ server/package.json server/pnpm-lock.yaml server/prisma \
  "$DEPLOY_HOST:$REMOTE_BASE/dev/backend/"

echo "==> rsync frontends"
rsync -az --delete apps/website/dist/ "$DEPLOY_HOST:$REMOTE_BASE/dev/frontend/website/"
rsync -az --delete apps/admin/dist/   "$DEPLOY_HOST:$REMOTE_BASE/dev/frontend/admin/"

echo "==> install backend deps & reload pm2"
ssh "$DEPLOY_HOST" "cd $REMOTE_BASE/dev/backend && pnpm install --prod && pnpm prisma migrate deploy && pm2 reload claude-ai-web-backend-dev || pm2 start /var/www/claude-ai-web/scripts/pm2.ecosystem.cjs --only claude-ai-web-backend-dev"

echo "done."
```

- [ ] **Step 3: 写 `scripts/deploy-prod.sh`**（同上但去掉 dev-deploy mode、走 prod 目录、PM2 进程名 prod）

```bash
#!/usr/bin/env bash
set -euo pipefail

: "${DEPLOY_HOST:?DEPLOY_HOST not set}"
REMOTE_BASE=${REMOTE_BASE:-/var/www/claude-ai-web}

read -p "Deploy to PRODUCTION? type 'yes': " confirm
[[ "$confirm" == "yes" ]] || { echo aborted; exit 1; }

echo "==> build server"
pnpm --filter server prisma:generate
pnpm --filter server build

echo "==> build frontends (prod mode)"
pnpm --filter website build
pnpm --filter admin build

echo "==> rsync backend"
rsync -az --delete \
  --exclude node_modules \
  server/dist/ server/package.json server/pnpm-lock.yaml server/prisma \
  "$DEPLOY_HOST:$REMOTE_BASE/prod/backend/"

rsync -az --delete apps/website/dist/ "$DEPLOY_HOST:$REMOTE_BASE/prod/frontend/website/"
rsync -az --delete apps/admin/dist/   "$DEPLOY_HOST:$REMOTE_BASE/prod/frontend/admin/"

ssh "$DEPLOY_HOST" "cd $REMOTE_BASE/prod/backend && pnpm install --prod && pnpm prisma migrate deploy && pm2 reload claude-ai-web-backend-prod || pm2 start /var/www/claude-ai-web/scripts/pm2.ecosystem.cjs --only claude-ai-web-backend-prod"

echo "done."
```

- [ ] **Step 4: chmod**

```bash
chmod +x scripts/deploy-dev.sh scripts/deploy-prod.sh
```

- [ ] **Step 5: 写 `server/.env.prod.example` 和 `.env.dev.example`**（同 `.env.example`，PORT 不同：dev 3011 / prod 3001，DATABASE_URL 各自 schema）

- [ ] **Step 6: 写 `nginx.example.conf`**（参考用，最终在服务器侧维护）

```nginx
server {
  listen 443 ssl http2;
  server_name <sub>.pluscodex.com;

  ssl_certificate     /etc/letsencrypt/live/<sub>.pluscodex.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/<sub>.pluscodex.com/privkey.pem;

  # ----- PROD -----
  location /api/ {
    proxy_pass http://127.0.0.1:3001/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
  location /admin/ {
    alias /var/www/claude-ai-web/prod/frontend/admin/;
    try_files $uri $uri/ /admin/index.html;
  }
  location / {
    root /var/www/claude-ai-web/prod/frontend/website;
    try_files $uri $uri/ /index.html;
  }

  # ----- DEV -----
  location /api-dev/ {
    rewrite ^/api-dev/(.*)$ /api/$1 break;
    proxy_pass http://127.0.0.1:3011;
    proxy_set_header Host $host;
  }
  location /dev/admin/ {
    alias /var/www/claude-ai-web/dev/frontend/admin/;
    try_files $uri $uri/ /dev/admin/index.html;
  }
  location /dev/ {
    alias /var/www/claude-ai-web/dev/frontend/website/;
    try_files $uri $uri/ /dev/index.html;
  }
}
```

- [ ] **Step 7: 提交**

```bash
git add scripts server/.env.prod.example server/.env.dev.example nginx.example.conf
git commit -m "chore(deploy): rsync+pm2 scripts and nginx template"
```

---

## Task 19：Dev 部署冒烟 + 端到端走通

**前置条件（用户提供，不在代码中）：**
- 服务器 IP（写入 `DEPLOY_HOST=user@host`）
- 服务器已装 Node 20、pnpm、PM2、Nginx、MySQL 8、Redis 7
- 子域已解析到服务器；SSL 证书已签
- 服务器上已创建 `/var/www/claude-ai-web/{dev,prod}/{backend,frontend/{website,admin}}` 目录并 chown 当前用户
- 服务器 `/var/www/claude-ai-web/dev/backend/.env` 已按 `.env.dev.example` 填好

- [ ] **Step 1: 服务器端 nginx 配置就位 + reload**（按 Task 18 nginx.example.conf）

- [ ] **Step 2: 本地跑部署**

```bash
DEPLOY_HOST=user@server.ip ./scripts/deploy-dev.sh
```

Expected: 三个 rsync 完成，PM2 进程 `claude-ai-web-backend-dev` 启动。

- [ ] **Step 3: 服务器端跑 seed**

```bash
ssh user@server "cd /var/www/claude-ai-web/dev/backend && pnpm exec prisma db seed"
# 或：直接拷贝 prisma/seed.ts 后 ts-node 跑一次
```

或本地：把 seed.ts 编译进 dist 也可。简便做法：本地连 dev DB 跑一次 `DATABASE_URL=<dev db url> pnpm --filter server prisma:seed`。

- [ ] **Step 4: 端到端测试（浏览器）**

访问 `https://<sub>.pluscodex.com/dev/`：
1. 点 Pricing → 看到 3 个套餐 ✓
2. 点"立即购买" → 跳 /login → 注册一个 `e2e@e2e.com` ✓
3. 在服务器 mysql 里手动插一张卡密：
   ```sql
   USE claude_ai_web_dev;
   INSERT INTO CardKeyBatch(id, productId, total) VALUES ('b_e2e', (SELECT id FROM Product WHERE code='monthly'), 1);
   INSERT INTO CardKey(id, code, batchId, productId, status) VALUES ('c_e2e', 'E2EE2EE2EE2E', 'b_e2e', (SELECT id FROM Product WHERE code='monthly'), 'unused');
   ```
4. /checkout/<monthly-id> → 输入 `E2EE2EE2EE2E` → 提交 → "Paid" ✓
5. /dashboard → 看到会员到期日 ≈ 30 天后 ✓

- [ ] **Step 5: 验证镜像站校验 API**

```bash
curl -H "X-Internal-Token: <填 .env 里 INTERNAL_API_TOKEN>" \
  "https://<sub>.pluscodex.com/api-dev/membership/verify?email=e2e@e2e.com"
```

Expected:
```json
{ "valid": true, "userId": "...", "email": "e2e@e2e.com", "expiresAt": "...", "level": "pro", "banned": false }
```

- [ ] **Step 6: 收尾提交**

如果有改动（修配置等）：
```bash
git add .
git commit -m "chore: dev smoke test verified"
```

打 tag：
```bash
git tag plan-1-done
```

---

## Self-Review

### 1. Spec 覆盖

| spec 章节 | 任务覆盖 |
|---|---|
| §2 技术栈 | Task 2/3/4/13/17 |
| §3 仓库结构 | Task 1（root）+ 2（server）+ 13（website）+ 17（admin） |
| §4 模块 `auth` | Task 6/7 ✓ |
| §4 模块 `user` | Task 8 ✓ |
| §4 模块 `membership` | Task 12 ✓ |
| §4 模块 `product` | Task 9 ✓ |
| §4 模块 `order` | Task 10 ✓ |
| §4 模块 `payment` | Task 11（仅 cardkey 通道，其他通道在 Plan 2/4） |
| §4 模块 `cardkey` | Task 11 ✓（Plan 1 只做 redeem，批次生成 admin 在 Plan 2） |
| §4 模块 `referral` `ticket` `announcement` `coupon` `stats` | **Plan 3/4，Plan 1 不覆盖**（spec 明确） |
| §4 模块 `notification` | Task 5 mailer + Task 7 验证码使用 |
| §5 支付适配层 | Task 11 抽象 + cardkey 实现 ✓ |
| §6 数据流 | Task 10/11/12 共同实现卡密通道这一支 ✓ |
| §7 对镜像站 API | Task 12 ✓ |
| §8 数据模型（Plan 1 部分） | Task 3 Prisma schema 含 User/EmailCode/Product/Order/CardKey/CardKeyBatch ✓；其余表（Commission/Withdrawal/Ticket/Announcement/Coupon）在 Plan 3 |
| §9 前端 website 页面 | Landing/Pricing/Login/Register/LoginByCode 嵌入/Dashboard/Checkout/CheckoutResult Task 13-16 ✓；DashboardOrders/DashboardCards 合并入 Dashboard；Docs/FAQ/公告页 Plan 3/5 |
| §9 前端 admin | Task 17 仅骨架占位，CRUD 全在 Plan 2 |
| §10 部署 | Task 18 ✓ |

**Plan 1 范围内无 spec 缺口。** 进阶模块按 spec 在 Plan 3+ 推进。

### 2. Placeholder 扫描

- 没有 "TODO" / "implement later" 等字样。
- "Plan 2 fills this" 等是**明确边界**，不算占位（Admin Dashboard 是 placeholder UI 但内容明确：一行文字）。
- DTO、Service、Controller、测试代码全部完整。

### 3. 类型 / 命名一致性

- `MembershipService.extend(userId, days, level)` —— Task 11 调用、Task 12 定义，签名一致 ✓
- `PaymentChannel.charge(ctx)` —— Task 11 定义和实现一致 ✓
- `OrderService.markPaid(orderId, externalRef)` —— Task 10 定义、Task 11 调用一致 ✓
- `CardKeyService.redeem(code, productId, userId)` —— Task 11 定义和 channel 调用一致 ✓
- channel code 字符串 `'cardkey'` —— DTO 校验、Service map key、前端 Radio.Button value 一致 ✓

### 4. 已知交叉模块依赖

`OrderModule ↔ PaymentModule` 互相依赖，Task 11 Step 8 用 `forwardRef` 解决，已在步骤里明示。

---

## 执行说明

Plan 1 完成后：
- dev 环境跑通完整链路：注册 → 卡密充值 → 会员到期日生效 → 镜像站可调 verify API
- prod 环境部署脚本已就绪（用户拿到证书 + 备案后即可一键上 prod，本 Plan 不强制做 prod 上线，留给 Plan 5）
- 进入 **Plan 2**：后台 CRUD + 个人收款码 + 易支付（支付宝/微信商户版）

# Claude AI Web —— 设计文档

> 状态：实施中；最新决策见 §15 决策记录（2026-07-16 订阅方案 v2 + admin 数据模块）
> 日期：2026-05-22
> 范围：官网 + 用户系统 + 订单 + 后台 + 进阶模块（不含 Claude 镜像服务本身）

---

## 1. 系统定位

`<品牌名待定>` 官网 + 会员管理平台。

**做什么**

- 营销官网（Landing / Pricing / FAQ / Docs / Contact），中英双语
- 用户注册登录、个人中心、会员有效期管理
- 订阅方案（2026-07-16 v2，见 §15 D2）：**仅月卡两档** —— Max 5x ¥800/月、Max 20x ¥1600/月
- 封号保障（§15 D3）：按剩余天数退款，扣 10% 手续费（后台记账动作，无自动打款）
- 多通道收款：卡密 / 个人收款码 / 支付宝商户版 / 微信商户版 / Stripe / USDT
- 订单后台、对账、退款、补发
- 卡密批次生成、发放、使用追踪
- 套餐 CRUD
- 分销 / 推广员 / 多级返佣 / 提现审核
- 工单系统（用户提单 + 后台回复）
- 数据看板（GMV / 活跃用户 / 转化漏斗 / 套餐销售构成）
- 公告 / 登录后弹窗 / 优惠券

**不做**

- Claude 镜像服务本身（账号池、反代 claude.ai、对话 UI 等均**另外部署**）
- 本系统仅维护"用户 → 会员有效期"映射，并对外暴露 `GET /api/membership/verify` 给镜像站调用

---

## 2. 技术栈

沿用 `web-team-conventions`：

| 层 | 选型 |
|---|---|
| 后端 | NestJS 10 + Prisma 5 + MySQL 8 + ioredis |
| 前端 | React 18 + TypeScript + Vite + **Tailwind CSS v4 + shadcn 风格自有组件（Radix 原语）** + axios + echarts |
| 动画 | [react-bits](https://github.com/DavidHDev/react-bits) |
| 国际化 | react-i18next（中文 / 英文） |
| UI 设计 | 走 `ui-ux-pro-max` + `frontend-design` skill，仅以 reclaude.ai 为竞品参考，**视觉全原创** |
| 邮件 | Resend（推荐）/ 阿里云邮件推送（国内备用），抽象 `MailerService` 切换 |
| 部署 | 本地 build + rsync + PM2，沿用 `deploy` skill 约定 |

> **决策记录（2026-07-16）**：组件库由 Antd 5 改为 Tailwind CSS v4 + shadcn 风格自有组件（Radix 原语 + cva + lucide-react + sonner）。原因：用户显式要求"不用 antd，用目前最主流的 UI 组件"。website 与 admin 统一使用同一套；图表约定仍为 echarts。详见 `2026-07-16-ui-revamp-tailwind-shadcn-design.md`。

---

## 3. 仓库结构（单仓 monorepo）

```
claude-ai-web/
├── apps/
│   ├── website/             # 官网（落地、定价、FAQ、文档）+ 登录注册 + 用户中心（中英双语）
│   └── admin/               # 管理后台（仅中文）
├── server/                  # NestJS 后端（公开 API + 后台 API + 对镜像站 API）
├── packages/
│   └── shared/              # 共享 TS 类型 / 常量
├── scripts/
│   ├── deploy-dev.sh
│   └── deploy-prod.sh
└── docs/superpowers/specs/  # 本文件所在
```

部署后产物路径（按 `deploy` skill 约定）：

```
<projectDir>/{prod,dev}/
  ├── backend/                  # NestJS 打包产物
  └── frontend/
      ├── website/              # 用户端静态资源
      └── admin/                # 后台静态资源
```

URL 路由（同一子域 `<TBD>.pluscodex.com`）：

| 环境 | 用户端 | 后台 | 后端 API |
|---|---|---|---|
| prod | `/` | `/admin` | `/api` |
| dev | `/dev` | `/dev/admin` | `/api-dev` |

---

## 4. 后端模块清单

| 模块 | 职责 | 关键接口 |
|---|---|---|
| `auth` | 邮箱+密码 / 邮箱验证码登录 / JWT 签发与刷新；注册需验证码（§15 D7） | `POST /auth/register`（含 code） `POST /auth/login` `POST /auth/email-code` `POST /auth/refresh` |
| `user` | 用户档案、修改密码、绑定邮箱 | `GET/PATCH /me` `POST /me/password` `GET /admin/users` `PATCH /admin/users/:id/ban` |
| `membership` | 会员等级 + 到期日 + 对镜像站校验接口 | `GET /me/membership` `GET /api/membership/verify` |
| `product` | 套餐 CRUD（admin） + 套餐列表（public） | `GET /products` `POST/PATCH/DELETE /admin/products` |
| `order` | 订单状态机；创建/查询/取消 | `POST /orders` `GET /orders` `POST /orders/:id/cancel` `GET /admin/orders` `POST /admin/orders/:id/mark-paid` `POST /admin/orders/:id/refund`（按 §15 D3 计算） |
| `payment` | 通道适配层；统一发起 + webhook 路由 | `POST /orders/:id/pay` `POST /webhook/:channel` |
| `cardkey` | 卡密生成（批次）/ 兑换 / 作废 / 使用追踪 | `POST /cardkey/redeem` `POST /admin/cardkey/batches` |
| `referral` | 邀请码、佣金记录、提现 | `GET /me/referral` `POST /me/withdraw` `POST /admin/withdraw/:id/approve` |
| `feedback` | 问题反馈（工单精简版，§15 D9）：用户提交 + 后台单条回复 | `POST /feedback` `GET /me/feedback` `GET /admin/feedback` `POST /admin/feedback/:id/reply` |
| `ticket` | 工单（用户开单/留言；后台回复）——D9 落地后的多回合增强 | `POST /tickets` `POST /tickets/:id/replies` |
| `announcement` | 公告 + 全站弹窗 | `GET /announcements` `POST /admin/announcements` |
| `coupon` | 优惠券：发放、领取、核销 | `POST /coupons/:code/claim` `POST /orders（结算时校验）` |
| `stats` | 看板数据汇总 | `GET /admin/stats/overview` `GET /admin/stats/series` |
| `notification` | 邮件/站内信抽象 | 内部 service |

---

## 5. 支付通道适配层（关键设计）

```ts
abstract class PaymentChannel {
  abstract code: string  // 'cardkey' | 'personal-qr' | 'alipay-merchant' | 'wechat-merchant' | 'stripe' | 'usdt'
  abstract createCharge(order: Order, ctx: ChargeCtx): Promise<ChargeResult>
  // ChargeResult: { type: 'redirect'|'qrcode'|'input'|'manual', payload }
  abstract handleCallback?(payload: unknown): Promise<{ orderId: string; status: 'paid'|'failed' }>
}
```

实现类：

| 通道 | 入账方式 | 备注 |
|---|---|---|
| `CardKeyChannel` | 用户输入卡密 → 同步校验 → 即时标记 paid | 卡密表里有 productId / durationDays |
| `PersonalQRChannel` | 用户付款后上传截图 → 进入待审核 → 后台标记 paid | 半人工；订单保存截图路径 |
| `AlipayMerchantChannel` | 易支付 / PayJS 跳转 → webhook 回调 | 需要商户号、签名密钥 |
| `WechatMerchantChannel` | 同上 | 同上 |
| `StripeChannel` | Stripe Checkout Session → webhook | 海外用户 |
| `UsdtChannel` | 生成收款地址 → 后台监听服务上链监听 → webhook 内部触发 | TRC20 优先；地址池或一址一单 |

**统一规则**

- 所有通道入账后调 `OrderService.markPaid(orderId, channel, externalRef)`
- `markPaid` 内部走幂等检查（externalRef 已处理过的直接返回）
- 成功后调 `MembershipService.extend(userId, durationDays)`，并触发 `ReferralService.commission(orderId)` 与邮件通知

---

## 6. 核心数据流（用户购买）

```
[官网套餐页]
   │
   │ 用户选套餐
   ▼
[结算页：选支付通道 + 可填优惠券/邀请码]
   │
   │ POST /orders { productId, channel, couponCode? }
   ▼
[Order(pending) 创建]
   │
   ├── 卡密：弹窗输码 → 即时校验 → markPaid
   ├── 个人码：展示收款码 + 截图上传 → 待审核 → 后台 markPaid
   ├── 商户版：302 跳易支付 → webhook → markPaid
   ├── Stripe：Checkout Session → webhook → markPaid
   └── USDT：展示链上地址 + 金额 → 监听 → markPaid
   ▼
[Order(paid) → MembershipService.extend()]
   │
   ├── ReferralService.commission()  // 给上级累计佣金
   ├── MailerService.sendOrderPaid() // 发邮件
   └── Stats hook                     // 用于看板
```

---

## 7. 对镜像站的校验 API

```
GET /api/membership/verify
  Header:
    X-Internal-Token: <共享密钥，配置在 env>
  Query:
    email=xxx (或 userId=xxx)
  Response 200:
    {
      "valid": true,
      "userId": "u_xxx",
      "email": "xxx@xxx.com",
      "expiresAt": "2026-12-31T00:00:00Z",
      "level": "pro",
      "banned": false
    }
  Response 200（无会员）:
    { "valid": false, "reason": "no-active-membership" | "banned" | "user-not-found" }
```

镜像站凭此判定用户是否放行。Redis 缓存 `verify:email:<hash>` 60 秒减压。

---

## 8. 数据模型（Prisma 草案）

```prisma
model User {
  id              String   @id @default(cuid())
  email           String   @unique
  passwordHash    String?
  level           String   @default("free")     // free / basic / pro / ...
  membershipUntil DateTime?
  banned          Boolean  @default(false)
  referredById    String?
  referredBy      User?    @relation("Refer", fields: [referredById], references: [id])
  referrals       User[]   @relation("Refer")
  createdAt       DateTime @default(now())
}

model Product {
  id          String  @id @default(cuid())
  code        String  @unique
  name        String
  nameEn      String
  description String  @db.Text
  priceCents  Int
  durationDays Int
  level       String
  visible     Boolean @default(true)
  sortOrder   Int     @default(0)
}

model Order {
  id           String   @id @default(cuid())
  userId       String
  productId    String
  channel      String   // 'cardkey' | 'personal-qr' | ...
  amountCents  Int
  couponCode   String?
  status       String   // 'pending' | 'paid' | 'closed' | 'refunded'
  externalRef  String?  // 第三方交易号 / 卡密 ID / 链上 txid
  paidAt       DateTime?
  metadata     Json?    // 通道特定字段（如截图路径）
  createdAt    DateTime @default(now())
}

model CardKey {
  id          String   @id @default(cuid())
  code        String   @unique
  batchId     String
  productId   String
  status      String   // 'unused' | 'used' | 'void'
  redeemedBy  String?
  redeemedAt  DateTime?
  createdAt   DateTime @default(now())
}

model CardKeyBatch {
  id          String   @id @default(cuid())
  productId   String
  total       Int
  remark      String?
  createdAt   DateTime @default(now())
}

model Commission {
  id          String   @id @default(cuid())
  userId      String   // 受益人（上级）
  fromOrderId String
  amountCents Int
  status      String   // 'pending' | 'available' | 'withdrawn'
  createdAt   DateTime @default(now())
}

model Withdrawal {
  id          String   @id @default(cuid())
  userId      String
  amountCents Int
  method      String   // 'alipay' | 'wechat' | 'usdt'
  account     String   // 收款账号
  status      String   // 'pending' | 'approved' | 'rejected' | 'paid'
  reviewedBy  String?
  createdAt   DateTime @default(now())
}

model Ticket {
  id        String   @id @default(cuid())
  userId    String
  subject   String
  status    String   // 'open' | 'pending-user' | 'pending-admin' | 'closed'
  createdAt DateTime @default(now())
}

model TicketReply {
  id        String   @id @default(cuid())
  ticketId  String
  fromAdmin Boolean
  content   String   @db.Text
  createdAt DateTime @default(now())
}

model Announcement {
  id         String   @id @default(cuid())
  title      String
  titleEn    String?
  content    String   @db.Text
  contentEn  String?  @db.Text
  popup      Boolean  @default(false)   // 是否弹窗
  startAt    DateTime
  endAt      DateTime?
  enabled    Boolean  @default(true)
}

model Coupon {
  id           String   @id @default(cuid())
  code         String   @unique
  discountType String   // 'percent' | 'fixed'
  discountValue Int
  productIds   Json?    // null = 全部套餐
  startAt      DateTime
  endAt        DateTime?
  maxUses      Int?
  usedCount    Int      @default(0)
  enabled      Boolean  @default(true)
}

model Feedback {
  id        String    @id @default(cuid())
  userId    String
  content   String    @db.Text
  contact   String?
  status    String    @default("open")   // 'open' | 'resolved'
  reply     String?   @db.Text
  repliedAt DateTime?
  createdAt DateTime  @default(now())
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
```

索引、外键关系在迁移阶段补全。

---

## 9. 前端页面清单

### website（中英双语）

公开页：
- `/` Landing（hero + 功能 + 套餐对比 + 用户评价 + FAQ + footer）
- `/pricing` 套餐详情
- `/docs` 使用文档（MDX）
- `/faq` FAQ
- `/announcement/:id` 公告详情
- `/login` `/register` `/reset-password`

登录后：
- `/dashboard` 用户中心首页（会员状态、最近订单、邀请概览）
- `/dashboard/orders` 订单列表
- `/dashboard/cards` 兑换码
- `/dashboard/referral` 邀请与佣金（可生成邀请链接、提现）
- `/feedback` 问题反馈（提交 + 查看回复）✅（§15 D9）
- `/dashboard/tickets` 工单（多回合，后续）
- `/dashboard/profile` 账号设置

结算流：
- `/checkout/:productId` 选支付通道
- `/checkout/result/:orderId` 支付结果页

### admin（中文）

- 仪表盘（看板）✅ 统计卡 + echarts 近 30 天趋势（§15 D10）
- 用户管理 ✅（查询 / 封禁）
- 订单管理（含人工标记已付款、退款、补发）✅（标记已付款 / 按日退款）
- 卡密管理（批次生成、CSV 导出、作废、查询使用）✅
- 套餐管理 ✅（CRUD / 上下架，admin 可调整套餐配置）
- 问题反馈 ✅（列表 / 回复，§15 D9）
- 系统设置 ✅（账号信息 + 修改密码，§15 D10；支付通道密钥等配置后续）
- 优惠券管理
- 公告管理
- 工单管理
- 分销管理（佣金、提现审核）
- 系统设置（支付通道密钥、邮件 SMTP、内部 token）

---

## 10. 部署 / 环境

按 `deploy` skill：

- 子域：`<品牌待定>.pluscodex.com`
- prod：`https://<sub>.pluscodex.com/`（前端）+ `/api`（后端）
- dev：`https://<sub>.pluscodex.com/dev`（前端）+ `/api-dev`（后端）
- PM2 进程名：`<sub>-backend-prod` / `<sub>-backend-dev`
- 环境变量分层：`.env.prod` / `.env.dev`，仅服务器持有
- 数据库：prod / dev 各一个 schema，分库不分实例
- 部署脚本：`scripts/deploy-{dev,prod}.sh`（rsync + pm2 reload）

---

## 11. 暂时占位（待用户后续提供）

- 品牌名 / 域名 / Logo / 主色
- ~~套餐内容（先 mock 三档：月卡 / 季卡 / 年卡）~~ → 已定（§15 D2）：月卡两档 Max 5x ¥800 / Max 20x ¥1600
- Stripe 公钥/私钥、Webhook secret
- 易支付 / PayJS 商户号、签名密钥
- USDT 收款地址（TRC20）
- 个人收款码图片
- 邮件服务商 API key（Resend or 阿里云）
- 客服 TG / 微信二维码
- 用户协议、隐私政策正式文本
- 备案号（如果用国内服务器）

---

## 12. 风险与已知问题

1. **Anthropic ToS 风险**：本项目本身不直接违反 ToS（只是会员管理），但下游镜像站违反。若 Anthropic 法务追溯，本站作为售卖入口可能连带受影响。
2. **支付通道合规**：个人收款码长期高频收款存在被风控冻结风险，建议金额分散 + 监控。商户版需正规营业执照，挂靠第三方需评估第三方稳定性。
3. **视觉版权**：已确认走全原创，避开 1:1 抄袭 reclaude.ai 的版权风险。
4. **品牌相似性**：起名时避开 "ReClaude" / "Claude" 直接命名，规避 Anthropic 商标。

---

## 13. 不做（YAGNI）

明确排除：
- Claude 镜像反代服务本身
- 移动端 App
- 团队协作 / 企业版分子账号
- 国际化超过中/英两种
- 实时聊天客服（用工单替代）
- 自建支付网关（全部走第三方或人工）

---

## 14. 下一步

- 用户 review 本 spec
- 通过后进入 `writing-plans` skill，输出按阶段拆分的 implementation plan
- implementation plan 至少分阶段：脚手架 → auth/user → product/order/payment 基础三通道 → 后台 → 进阶模块（referral/ticket/coupon/announcement/stats）→ Stripe/USDT 国际化通道 → 部署上线

---

## 15. 决策记录

| # | 日期 | 决策点 | 结论 | 落点 |
|---|---|---|---|---|
| D1 | 2026-07-16 | 前端组件库 | 弃 Antd，改 Tailwind v4 + shadcn 风格自有组件（用户显式决策） | §2 技术栈；`2026-07-16-ui-revamp-tailwind-shadcn-design.md` |
| D2 | 2026-07-16 | 订阅方案 v2 | **仅月卡两档**：Max 5x ¥800/月（level=`max5x`）、Max 20x ¥1600/月（level=`max20x`）；废弃"按量/拼车/独享"与"月卡/季卡/年卡"三档 mock，旧套餐置 `visible=false` 不删除（保外键） | §1；seed 脚本；官网文案 |
| D3 | 2026-07-16 | 封号保障 | 按剩余天数退款、扣 10% 手续费：`退款 = floor(订单金额 × 剩余天数 / 套餐天数 × 0.9)`；剩余天数 = max(0, 套餐天数 − ceil((now − paidAt)/天))；退款是后台记账（Order.status→refunded，明细存 Order.metadata.refund），不做自动打款；替代旧"质保一月/无限换号/续费立减 10%"承诺 | §1；OrderService/admin 接口；官网文案 |
| D4 | 2026-07-16 | 会员档位语义 | `User.level` = 所购套餐 `Product.level`（max5x/max20x），支付成功时随 `membershipUntil` 一并写入；`GET /api/membership/verify` **响应形状不变**，镜像站用 `level` 字段区分档位 | membership.extend；§7 |
| D5 | 2026-07-16 | admin 鉴权 | 环境变量 `ADMIN_EMAILS`（逗号分隔白名单）+ `AdminGuard`（JWT email ∈ 白名单）；正式 RBAC 留待后续 | server/common；`.env.example` |
| D6 | 2026-07-16 | admin 数据模块 | 补齐五模块：仪表盘统计（overview）、用户（查询/封禁）、订单（人工标记已付款/按 D3 退款）、卡密（批次生成/导出/作废）、套餐（CRUD/上下架，被引用的套餐禁删改用隐藏）；系统设置仍占位 | server `admin/*` 接口；apps/admin 各页面 |
| D7 | 2026-07-16 | 注册安全 | 注册必须携带邮箱验证码（purpose=register，10 分钟有效，同邮箱 60s 发送冷却）；密码策略：≥8 位且字母/数字/符号至少各一，注册页二次确认；策略同样约束改密码 | auth 模块；website 注册页 |
| D8 | 2026-07-16 | 邮件发件人 | `MAIL_FROM = "Claude AI Web <service@fullapikey.com>"`；dev 用 console provider，生产切 `MAILER_PROVIDER=resend` 并配置 `RESEND_API_KEY`（fullapikey.com 域名需在 Resend 完成验证） | mailer；`.env*` |
| D9 | 2026-07-16 | 问题反馈（工单精简版） | 新增 Feedback 模型（单条回复制：content/contact/status/reply），用户端 `/feedback` 提交与查看，admin 列表+回复（回复即 resolved）；完整多回合工单（§4 ticket）留作后续增强。**2026-07-17 补充：admin 回复时同步邮件通知用户**（模板含原反馈引用 + 回复内容 + 查看链接，链接基于 `APP_BASE_URL`；发信为 best-effort，失败只记日志不阻断回复落库） | prisma schema；feedback 模块；两端页面；mailer templates |
| D10 | 2026-07-16 | admin 仪表盘图表 + 系统设置 | 仪表盘接 echarts 近 30 天 GMV/订单/新用户趋势（`GET /admin/stats/series`）；系统设置 = 当前账号信息 + 修改密码（`POST /me/password`，遵循 D7 策略） | admin 仪表盘/系统设置页；stats/user 接口 |

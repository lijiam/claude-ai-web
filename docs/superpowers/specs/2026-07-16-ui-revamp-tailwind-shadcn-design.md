# UI 重构：去 antd，迁移 Tailwind CSS v4 + shadcn 风格组件 —— 设计文档

> 状态：已实施（本次会话为自主模式，用户不在线；关键决策依据用户显式指令"全面优化UI，不用antd，用目前最主流的UI组件"直接落地，事后由用户复核）
> 日期：2026-07-16
> 范围：apps/website 全部非营销页 + Header/Footer/Pricing；apps/admin 全部；不含后端

---

## 0. 决策记录（tech-stack 例外）

团队约定栈（`tech-stack` skill）规定后台前端组件库为 **Ant Design 5**。本次用户在对话中**显式要求**"不用 antd，用目前最主流的 UI 组件"，走约定的例外通道：

- **不使用**：Ant Design 5（组件库层）
- **改用**：Tailwind CSS v4 + shadcn/ui 风格自有组件（Radix UI 原语 + class-variance-authority + lucide-react + sonner）
- **原因**：用户显式决策；shadcn/ui + Tailwind 是当前（2025–2026）React 生态最主流的 UI 方案，组件以源码形式复制进仓库，与本仓库 react-bits 的 vendoring 模式一致
- **不受影响的约定**：React 18 + Vite + axios + React Router + Zustand 照旧；后续图表仍用 echarts + echarts-for-react；两个子前端（website / admin）统一用同一套新栈，不允许混搭

本例外已按约定同步登记到根 README.md。

## 1. 方案对比

| 方案 | 优点 | 缺点 | 结论 |
|---|---|---|---|
| **A. Tailwind v4 + shadcn 风格 vendored 组件（Radix 原语）** | 当前事实标准；完全掌控视觉（贴合已有暗色品牌）；无运行时 CSS-in-JS；bundle 显著小于 antd；与 react-bits vendoring 习惯一致 | 组件代码进仓库需自己维护 | ✅ 采用 |
| B. Mantine / HeroUI | 开箱全；自带主题 | 又一层别人的设计语言，覆写成本高；主流度低于 shadcn | ✗ |
| C. 保留 antd 换主题 | 改动最小 | 用户明确否决 | ✗ |

## 2. 设计方向

延续 landing 已确立的品牌语言（landing 本身**不改设计**，是最近刚重构的成果）：

- **基调**：深空暗色 `#0a0a14`，卡片 `#14141f`，白色 8% 描边
- **品牌色**：粉 `#FF94B4`；CTA 渐变 `#FF94B4 → #FF3232`；品牌渐变 `#3A29FF → #FF94B4`
- **形态**：pill 按钮（rounded-full）、rounded-2xl 卡片、Aurora/径向光晕氛围
- **排版**：新增自托管 Latin 显示字体 **Bricolage Grotesque**（@fontsource-variable，仅用于标题/价格/数字，约几十 KB；中文回退系统字体栈，不引外部 CDN——国内访问 Google Fonts 不可靠）；表格与金额用 `tabular-nums`
- **动效**：150–300ms、只动 transform/opacity、入场 stagger 30–50ms、respect `prefers-reduced-motion`
- 网站为暗色单主题（营销站定位），不做亮暗切换（YAGNI）

## 3. Token（CSS 变量，shadcn 语义命名）

`--background/--foreground/--card/--muted/--muted-foreground/--primary(#FF94B4)/--secondary/--accent/--destructive/--border/--input/--ring(#FF94B4)/--radius(0.75rem)`，经 Tailwind v4 `@theme inline` 映射为 `bg-background` 等语义类。组件内**不写裸 hex**。对比度：正文 ≥4.5:1，次要文字 ≥3:1（`#9a9aac` on `#0a0a14` ≈ 6.6:1 ✓）。

## 4. 组件清单（src/components/ui/）

button（default/gradient/outline/ghost/link/destructive；pill 造型；loading 态）、input（h-11 ≥44px）、password-input（可见性切换）、label、card、badge（含 success/warning 语义）、table、tabs（Radix）、radio-group（Radix，结算通道选卡样式）、skeleton、separator、sonner（Toaster，替代 antd message）。

website 与 admin 各自持有一份（admin 取子集）。暂不建 packages/ui —— 两份拷贝在当前规模下成本最低，待 Plan 2 admin 铺开后再评估抽包。

## 5. 页面改造

| 页面 | 方案 |
|---|---|
| Login / Register | 居中卡片 + 背景径向光晕；Tabs 切换密码/验证码登录；验证码发送 60s 倒计时；密码可见性切换；语义 autocomplete/inputmode；行内校验（blur 触发）+ 服务端错误 toast |
| Dashboard | 标题行（含用户邮箱）；会员卡片（等级 badge、到期日、剩余天数进度、无会员时空态引导去 /pricing）；订单卡片（shadcn table、状态 badge、金额 tabular-nums、空态、加载 skeleton） |
| Checkout | 桌面双栏：左支付方式（RadioGroup 卡片，现仅卡密）+ 卡密输入；右订单摘要（含时长/等级/合计）；移动端纵向堆叠；返回套餐链接；提交按钮 loading |
| CheckoutResult | 图标圈（成功/失败/处理中）+ 标题 + 订单元信息（编号/金额/通道/时间）+ 双 CTA（用户中心 / 再逛套餐） |
| Header | 保留现有 sticky 缩 pill 交互与 .nav-* CSS（近期成果）；补首页/套餐导航链接、**zh/EN 语言切换**（i18n 早已就绪但无入口，选择持久化到 localStorage） |
| Footer | Tailwind 重写：品牌 + 链接 + 版权 |
| Pricing | 保留 SpotlightCard/FadeContent/GradientText 动效框架，卡片内部用 Tailwind + Badge + 渐变 Button 重排版式；删除 index.css 中 .pricing-* 旧样式 |
| Landing | **不动**（仅承受 Tailwind preflight，已核对其样式均显式声明） |

## 6. Admin 骨架

同一套 token 与组件；`仪表盘` 布局升级为正式后台外壳：左侧边栏（品牌 + 导航：仪表盘激活，用户/订单/卡密/套餐/设置 置灰标注 Plan 2）+ 顶栏（标题 + 退出登录）+ 内容区（4 个占位统计卡 + 空态说明）。Login 页与 website 同风格居中卡片（纯中文）。

## 7. i18n

所有新增文案 zh/en 双写；补齐 en.json 缺失键（nav.logout/nav.quote/nav.brand）；新增 auth/dashboard/checkout/footer/common 键位。语言切换持久化 localStorage，初始化读取。

## 8. 依赖变更

- 两 app 移除：`antd`
- 两 app 新增：`tailwindcss` `@tailwindcss/vite`（v4）、`class-variance-authority` `clsx` `tailwind-merge`、`lucide-react`、`sonner`、`@radix-ui/react-slot` `@radix-ui/react-label`、`@fontsource-variable/bricolage-grotesque`
- 仅 website 追加：`@radix-ui/react-tabs` `@radix-ui/react-radio-group`

## 9. 不做（YAGNI）

亮色主题、react-hook-form/zod（表单极小，控制组件即可）、packages/ui 抽包、Landing 视觉改版、echarts 接入（admin Plan 2 再说）、移动端汉堡菜单重构（沿用现有 <720px 隐藏导航策略）。

## 10. 验证

`tsc -b && vite build` 两 app 全绿；dev server 浏览器逐页走查：zh/en 切换、375px 移动宽度、登录→兑换→结果→用户中心 UI 链路、空态/加载态/错误 toast；对照 ui-ux-pro-max §1–§3 清单（对比度、触达尺寸、加载反馈）。

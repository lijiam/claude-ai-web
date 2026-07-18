# Claude AI Web

> ⚠️ **技术栈例外**：本仓库前端**不使用**团队约定的 Ant Design，改用 Tailwind CSS v4 + shadcn/ui 风格自有组件（Radix 原语）。原因：用户显式决策（2026-07-16），详见 `docs/superpowers/specs/2026-07-16-ui-revamp-tailwind-shadcn-design.md`。其余约定（React/Vite/axios/Zustand，图表 echarts）不变。

Monorepo for the marketing site, user system, order system, and admin panel.

- `server/` — NestJS backend
- `apps/website/` — User-facing React app (zh/en)
- `apps/admin/` — Admin React app (zh)
- `packages/shared/` — Shared types

See `docs/superpowers/specs/` for design and `docs/superpowers/plans/` for plans.

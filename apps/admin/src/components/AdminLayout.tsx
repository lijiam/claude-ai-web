import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  KeyRound, LayoutDashboard, LogOut, MessageSquareText, Package, ReceiptText, Settings, Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: '仪表盘', icon: LayoutDashboard, end: true },
  { to: '/users', label: '用户管理', icon: Users },
  { to: '/orders', label: '订单管理', icon: ReceiptText },
  { to: '/cardkeys', label: '卡密管理', icon: KeyRound },
  { to: '/products', label: '套餐管理', icon: Package },
  { to: '/feedback', label: '问题反馈', icon: MessageSquareText },
  { to: '/settings', label: '系统设置', icon: Settings },
]

export function AdminLayout() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const current = NAV_ITEMS.find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)))

  function logout() {
    localStorage.removeItem('adminAccessToken')
    nav('/login')
  }

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card/50 p-4 md:flex">
        <div className="flex items-center gap-2.5 px-2 py-3">
          <span
            aria-hidden
            className="size-5 rounded-md bg-gradient-to-br from-brand-pink to-brand-blue shadow-[0_4px_16px_rgba(255,148,180,0.4)]"
          />
          <span className="font-display text-sm font-extrabold tracking-wide">Claude AI Web</span>
        </div>
        <Separator className="my-3" />
        <nav className="grid gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )
              }
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border px-6">
          <h1 className="font-display text-lg font-bold">{current?.label ?? '管理后台'}</h1>
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut aria-hidden />
            退出登录
          </Button>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

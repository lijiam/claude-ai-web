import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Search, UsersRound } from 'lucide-react'
import { adminApi, AdminUser, fmtDate, levelLabel } from '../api/admin'
import { getApiErrorMessage } from '../api/http'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Pager } from '@/components/Pager'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const PAGE_SIZE = 20

export function UsersPage() {
  const [query, setQuery] = useState('')
  const [committedQuery, setCommittedQuery] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<{ items: AdminUser[]; total: number }>({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [target, setTarget] = useState<AdminUser | null>(null)
  const [acting, setActing] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listUsers({ query: committedQuery || undefined, page, pageSize: PAGE_SIZE })
      .then(setData)
      .catch((err) => toast.error(getApiErrorMessage(err, '加载失败')))
      .finally(() => setLoading(false))
  }, [committedQuery, page])

  useEffect(load, [load])

  function search(e: React.FormEvent) {
    e.preventDefault()
    setPage(1)
    setCommittedQuery(query.trim())
  }

  async function toggleBan() {
    if (!target) return
    setActing(true)
    try {
      await adminApi.banUser(target.id, !target.banned)
      toast.success(target.banned ? '已解封' : '已封禁')
      setTarget(null)
      load()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '操作失败'))
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="grid content-start gap-4">
      <form onSubmit={search} className="flex max-w-md gap-2">
        <Input
          placeholder="按邮箱搜索"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1"
        />
        <Button type="submit" variant="secondary" className="h-11 shrink-0 rounded-xl px-4">
          <Search aria-hidden />
          搜索
        </Button>
      </form>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : data.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center text-muted-foreground">
              <UsersRound className="size-8 opacity-50" aria-hidden />
              <p className="text-sm">{committedQuery ? '没有匹配的用户' : '暂无用户'}</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>邮箱</TableHead>
                    <TableHead>档位</TableHead>
                    <TableHead>会员到期</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>订单数</TableHead>
                    <TableHead>注册时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((u) => {
                    const active = u.membershipUntil && new Date(u.membershipUntil) > new Date()
                    return (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{levelLabel(u.level)}</Badge>
                        </TableCell>
                        <TableCell className={active ? 'tabular-nums' : 'text-muted-foreground tabular-nums'}>
                          {u.membershipUntil ? new Date(u.membershipUntil).toLocaleDateString('zh-CN') : '—'}
                        </TableCell>
                        <TableCell>
                          {u.banned ? (
                            <Badge variant="destructive">已封禁</Badge>
                          ) : (
                            <Badge variant="success">正常</Badge>
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">{u._count.orders}</TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">{fmtDate(u.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant={u.banned ? 'secondary' : 'ghost'}
                            size="sm"
                            className={u.banned ? '' : 'text-destructive hover:bg-destructive/10'}
                            onClick={() => setTarget(u)}
                          >
                            {u.banned ? '解封' : '封禁'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <Pager page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!target}
        onOpenChange={(o) => !o && setTarget(null)}
        title={target?.banned ? '解封用户' : '封禁用户'}
        description={
          target?.banned
            ? `解封后 ${target?.email} 可正常登录并通过镜像站校验。`
            : `封禁后 ${target?.email} 将无法登录，镜像站校验返回 banned。若需退款请到订单管理执行。`
        }
        confirmText={target?.banned ? '解封' : '封禁'}
        destructive={!target?.banned}
        loading={acting}
        onConfirm={toggleBan}
      />
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ReceiptText } from 'lucide-react'
import { adminApi, AdminOrder, estimateRefund, fmtDate, fmtYuan } from '../api/admin'
import { getApiErrorMessage } from '../api/http'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Pager } from '@/components/Pager'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const PAGE_SIZE = 20

const STATUS_META: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
  paid: { label: '已支付', variant: 'success' },
  pending: { label: '待支付', variant: 'warning' },
  closed: { label: '已关闭', variant: 'secondary' },
  refunded: { label: '已退款', variant: 'destructive' },
}

type Action = { kind: 'mark-paid' | 'refund'; order: AdminOrder }

export function OrdersPage() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<{ items: AdminOrder[]; total: number }>({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState<Action | null>(null)
  const [acting, setActing] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listOrders({ status: status || undefined, page, pageSize: PAGE_SIZE })
      .then(setData)
      .catch((err) => toast.error(getApiErrorMessage(err, '加载失败')))
      .finally(() => setLoading(false))
  }, [status, page])

  useEffect(load, [load])

  async function runAction() {
    if (!action) return
    setActing(true)
    try {
      if (action.kind === 'mark-paid') {
        await adminApi.markPaid(action.order.id)
        toast.success('已标记为已支付，会员已延长')
      } else {
        const res = await adminApi.refundOrder(action.order.id)
        toast.success(`已退款：${fmtYuan(res.refundCents)}（剩余 ${res.remainingDays} 天，扣 10% 手续费）`)
      }
      setAction(null)
      load()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '操作失败'))
    } finally {
      setActing(false)
    }
  }

  const est = action?.kind === 'refund' ? estimateRefund(action.order) : null

  return (
    <div className="grid content-start gap-4">
      <div className="max-w-52">
        <Select
          value={status || 'all'}
          onValueChange={(v) => {
            setPage(1)
            setStatus(v === 'all' ? '' : v)
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部状态</SelectItem>
            <SelectItem value="pending">待支付</SelectItem>
            <SelectItem value="paid">已支付</SelectItem>
            <SelectItem value="refunded">已退款</SelectItem>
            <SelectItem value="closed">已关闭</SelectItem>
          </SelectContent>
        </Select>
      </div>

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
              <ReceiptText className="size-8 opacity-50" aria-hidden />
              <p className="text-sm">暂无订单</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>订单号</TableHead>
                    <TableHead>用户</TableHead>
                    <TableHead>套餐</TableHead>
                    <TableHead>金额</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((o) => {
                    const meta = STATUS_META[o.status] ?? { label: o.status, variant: 'secondary' as const }
                    return (
                      <TableRow key={o.id}>
                        <TableCell className="font-mono text-xs text-muted-foreground" title={o.id}>
                          {o.id.slice(0, 10)}…
                        </TableCell>
                        <TableCell>{o.user.email}</TableCell>
                        <TableCell className="text-muted-foreground">{o.product.name}</TableCell>
                        <TableCell className="font-medium tabular-nums">{fmtYuan(o.amountCents)}</TableCell>
                        <TableCell>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">{fmtDate(o.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          {o.status === 'pending' && (
                            <Button variant="ghost" size="sm" onClick={() => setAction({ kind: 'mark-paid', order: o })}>
                              标记已付款
                            </Button>
                          )}
                          {o.status === 'paid' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => setAction({ kind: 'refund', order: o })}
                            >
                              退款
                            </Button>
                          )}
                          {o.status === 'refunded' && o.metadata?.refund && (
                            <span className="text-xs text-muted-foreground tabular-nums">
                              已退 {fmtYuan(o.metadata.refund.refundCents)}
                            </span>
                          )}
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
        open={!!action}
        onOpenChange={(o) => !o && setAction(null)}
        title={action?.kind === 'mark-paid' ? '人工标记已付款' : '封号退款'}
        description={
          action?.kind === 'mark-paid' ? (
            `确认将订单标记为已支付？将为 ${action.order.user.email} 延长 ${action.order.product.durationDays} 天会员。`
          ) : action ? (
            <div className="grid gap-1.5">
              <p>
                订单金额 {fmtYuan(action.order.amountCents)}，预计退款
                <b className="px-1 text-foreground tabular-nums">{fmtYuan(est!.refundCents)}</b>
                （剩余 {est!.remainingDays} 天，扣 10% 手续费）。
              </p>
              <p className="text-xs">实际金额以服务端按支付时间计算为准；退款打款需线下完成，此操作仅记账。</p>
            </div>
          ) : undefined
        }
        confirmText={action?.kind === 'mark-paid' ? '标记已付款' : '确认退款'}
        destructive={action?.kind === 'refund'}
        loading={acting}
        onConfirm={runAction}
      />
    </div>
  )
}

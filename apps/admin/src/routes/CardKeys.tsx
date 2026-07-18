import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Copy, Download, KeyRound, Plus } from 'lucide-react'
import {
  adminApi, AdminCardKey, AdminProduct, CardKeyBatch, fmtDate,
} from '../api/admin'
import { getApiErrorMessage } from '../api/http'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Pager } from '@/components/Pager'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

const PAGE_SIZE = 20

const KEY_STATUS: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
  unused: { label: '未使用', variant: 'success' },
  used: { label: '已使用', variant: 'secondary' },
  void: { label: '已作废', variant: 'destructive' },
}

export function CardKeysPage() {
  const [batches, setBatches] = useState<CardKeyBatch[]>([])
  const [batchesLoading, setBatchesLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  const [keyFilter, setKeyFilter] = useState<{ batchId: string; status: string }>({ batchId: '', status: '' })
  const [page, setPage] = useState(1)
  const [keys, setKeys] = useState<{ items: AdminCardKey[]; total: number }>({ items: [], total: 0 })
  const [keysLoading, setKeysLoading] = useState(true)
  const [voiding, setVoiding] = useState<AdminCardKey | null>(null)
  const [acting, setActing] = useState(false)

  const loadBatches = useCallback(() => {
    setBatchesLoading(true)
    adminApi
      .listBatches()
      .then(setBatches)
      .catch((err) => toast.error(getApiErrorMessage(err, '加载失败')))
      .finally(() => setBatchesLoading(false))
  }, [])

  const loadKeys = useCallback(() => {
    setKeysLoading(true)
    adminApi
      .listKeys({
        batchId: keyFilter.batchId || undefined,
        status: keyFilter.status || undefined,
        page,
        pageSize: PAGE_SIZE,
      })
      .then(setKeys)
      .catch((err) => toast.error(getApiErrorMessage(err, '加载失败')))
      .finally(() => setKeysLoading(false))
  }, [keyFilter, page])

  useEffect(loadBatches, [loadBatches])
  useEffect(loadKeys, [loadKeys])

  async function voidKey() {
    if (!voiding) return
    setActing(true)
    try {
      await adminApi.voidKey(voiding.id)
      toast.success('已作废')
      setVoiding(null)
      loadKeys()
      loadBatches()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '操作失败'))
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="grid content-start gap-6">
      {/* 批次 */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base text-muted-foreground">卡密批次</CardTitle>
          <Button variant="gradient" size="sm" onClick={() => setCreating(true)}>
            <Plus aria-hidden />
            生成批次
          </Button>
        </CardHeader>
        <CardContent>
          {batchesLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : batches.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">还没有批次，点「生成批次」开始</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>创建时间</TableHead>
                  <TableHead>套餐</TableHead>
                  <TableHead>总数</TableHead>
                  <TableHead>未用 / 已用 / 作废</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="text-muted-foreground tabular-nums">{fmtDate(b.createdAt)}</TableCell>
                    <TableCell>{b.product?.name ?? b.productId}</TableCell>
                    <TableCell className="tabular-nums">{b.total}</TableCell>
                    <TableCell className="tabular-nums">
                      <span className="text-emerald-300">{b.unused}</span>
                      <span className="text-muted-foreground"> / {b.used} / {b.void}</span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{b.remark ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setPage(1)
                          setKeyFilter({ batchId: b.id, status: '' })
                        }}
                      >
                        查看卡密
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 卡密列表 */}
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <CardTitle className="text-base text-muted-foreground">卡密列表</CardTitle>
          <div className="flex items-center gap-2">
            <Select
              value={keyFilter.batchId || 'all'}
              onValueChange={(v) => {
                setPage(1)
                setKeyFilter((f) => ({ ...f, batchId: v === 'all' ? '' : v }))
              }}
            >
              <SelectTrigger size="sm" className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部批次</SelectItem>
                {batches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {(b.product?.name ?? b.productId).slice(0, 12)} · {fmtDate(b.createdAt).slice(0, 9)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={keyFilter.status || 'all'}
              onValueChange={(v) => {
                setPage(1)
                setKeyFilter((f) => ({ ...f, status: v === 'all' ? '' : v }))
              }}
            >
              <SelectTrigger size="sm" className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="unused">未使用</SelectItem>
                <SelectItem value="used">已使用</SelectItem>
                <SelectItem value="void">已作废</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {keysLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : keys.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center text-muted-foreground">
              <KeyRound className="size-8 opacity-50" aria-hidden />
              <p className="text-sm">没有符合条件的卡密</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>卡密</TableHead>
                    <TableHead>套餐</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>兑换人</TableHead>
                    <TableHead>兑换时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {keys.items.map((k) => {
                    const meta = KEY_STATUS[k.status] ?? { label: k.status, variant: 'secondary' as const }
                    return (
                      <TableRow key={k.id}>
                        <TableCell className="font-mono text-xs">{k.code}</TableCell>
                        <TableCell className="text-muted-foreground">{k.product.name}</TableCell>
                        <TableCell>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{k.redeemedByUser?.email ?? '—'}</TableCell>
                        <TableCell className="text-muted-foreground tabular-nums">{fmtDate(k.redeemedAt)}</TableCell>
                        <TableCell className="text-right">
                          {k.status === 'unused' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:bg-destructive/10"
                              onClick={() => setVoiding(k)}
                            >
                              作废
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <Pager page={page} pageSize={PAGE_SIZE} total={keys.total} onPage={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      {creating && (
        <CreateBatchDialog
          onClose={() => setCreating(false)}
          onCreated={() => {
            loadBatches()
            loadKeys()
          }}
        />
      )}

      <ConfirmDialog
        open={!!voiding}
        onOpenChange={(o) => !o && setVoiding(null)}
        title="作废卡密"
        description={`确认作废 ${voiding?.code}？作废后不可兑换、不可恢复。`}
        confirmText="作废"
        destructive
        loading={acting}
        onConfirm={voidKey}
      />
    </div>
  )
}

function CreateBatchDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [productId, setProductId] = useState('')
  const [count, setCount] = useState('10')
  const [remark, setRemark] = useState('')
  const [saving, setSaving] = useState(false)
  const [codes, setCodes] = useState<string[] | null>(null)

  useEffect(() => {
    adminApi
      .listProducts()
      .then((list) => {
        setProducts(list)
        if (list.length > 0) setProductId(list[0].id)
      })
      .catch((err) => toast.error(getApiErrorMessage(err, '加载套餐失败')))
  }, [])

  const product = products.find((p) => p.id === productId)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const n = parseInt(count, 10)
    if (!productId) return toast.error('请选择套餐')
    if (!Number.isInteger(n) || n < 1 || n > 1000) return toast.error('数量需在 1–1000 之间')
    setSaving(true)
    try {
      const res = await adminApi.createBatch({ productId, count: n, remark: remark || undefined })
      setCodes(res.codes)
      onCreated()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '生成失败'))
    } finally {
      setSaving(false)
    }
  }

  function copyAll() {
    navigator.clipboard
      .writeText(codes!.join('\n'))
      .then(() => toast.success('已复制全部卡密'))
      .catch(() => toast.error('复制失败，请手动选择复制'))
  }

  function downloadCsv() {
    const header = 'code,product\n'
    const body = codes!.map((c) => `${c},${product?.code ?? ''}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cardkeys-${product?.code ?? 'batch'}-${Date.now()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        {codes ? (
          <>
            <DialogHeader>
              <DialogTitle>已生成 {codes.length} 张卡密</DialogTitle>
              <DialogDescription>
                请立即复制或导出 CSV 妥善保存；也可稍后在卡密列表中查询。
              </DialogDescription>
            </DialogHeader>
            <pre className="max-h-64 overflow-y-auto rounded-xl border border-border bg-black/25 p-4 font-mono text-xs leading-6">
              {codes.join('\n')}
            </pre>
            <DialogFooter>
              <Button variant="secondary" size="sm" onClick={copyAll}>
                <Copy aria-hidden />
                复制全部
              </Button>
              <Button variant="secondary" size="sm" onClick={downloadCsv}>
                <Download aria-hidden />
                下载 CSV
              </Button>
              <Button variant="gradient" size="sm" onClick={onClose}>
                完成
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>生成卡密批次</DialogTitle>
              <DialogDescription>卡密为一次性兑换码，仅可兑换所绑定的套餐。</DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="b-product">套餐</Label>
                <Select value={productId} onValueChange={setProductId}>
                  <SelectTrigger id="b-product">
                    <SelectValue placeholder="选择套餐" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}（{p.code}）{p.visible ? '' : ' · 已下架'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="b-count">数量（1–1000）</Label>
                  <Input id="b-count" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="b-remark">备注（可选）</Label>
                  <Input id="b-remark" value={remark} onChange={(e) => setRemark(e.target.value)} />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="secondary" size="sm" onClick={onClose}>
                  取消
                </Button>
                <Button type="submit" variant="gradient" size="sm" loading={saving}>
                  生成
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

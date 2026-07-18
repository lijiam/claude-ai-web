import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Package, Plus } from 'lucide-react'
import { adminApi, AdminProduct, fmtYuan, levelLabel, ProductInput } from '../api/admin'
import { getApiErrorMessage } from '../api/http'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'

export function ProductsPage() {
  const [items, setItems] = useState<AdminProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<'new' | AdminProduct | null>(null)
  const [deleting, setDeleting] = useState<AdminProduct | null>(null)
  const [acting, setActing] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listProducts()
      .then(setItems)
      .catch((err) => toast.error(getApiErrorMessage(err, '加载失败')))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  async function toggleVisible(p: AdminProduct) {
    try {
      await adminApi.updateProduct(p.id, { visible: !p.visible })
      toast.success(p.visible ? '已下架' : '已上架')
      load()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '操作失败'))
    }
  }

  async function remove() {
    if (!deleting) return
    setActing(true)
    try {
      await adminApi.deleteProduct(deleting.id)
      toast.success('已删除')
      setDeleting(null)
      load()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '删除失败'))
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="grid content-start gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          官网套餐页展示「上架」中的套餐；被订单 / 卡密引用的套餐不可删除，只能下架。
        </p>
        <Button variant="gradient" size="sm" onClick={() => setEditing('new')}>
          <Plus aria-hidden />
          新建套餐
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center text-muted-foreground">
              <Package className="size-8 opacity-50" aria-hidden />
              <p className="text-sm">还没有套餐，点右上角「新建套餐」</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>排序</TableHead>
                  <TableHead>代码</TableHead>
                  <TableHead>名称</TableHead>
                  <TableHead>价格</TableHead>
                  <TableHead>天数</TableHead>
                  <TableHead>档位</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead>引用</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((p) => {
                  const inUse = p._count.orders > 0 || p._count.cardKeys > 0
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="text-muted-foreground tabular-nums">{p.sortOrder}</TableCell>
                      <TableCell className="font-mono text-xs">{p.code}</TableCell>
                      <TableCell>
                        <span className="font-medium">{p.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{p.nameEn}</span>
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">{fmtYuan(p.priceCents)}</TableCell>
                      <TableCell className="tabular-nums">{p.durationDays}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{levelLabel(p.level)}</Badge>
                      </TableCell>
                      <TableCell>
                        {p.visible ? <Badge variant="success">上架</Badge> : <Badge variant="secondary">已下架</Badge>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        订单 {p._count.orders} · 卡密 {p._count.cardKeys}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Button variant="ghost" size="sm" onClick={() => setEditing(p)}>
                          编辑
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggleVisible(p)}>
                          {p.visible ? '下架' : '上架'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 disabled:opacity-40"
                          disabled={inUse}
                          title={inUse ? '已被订单/卡密引用，只能下架' : undefined}
                          onClick={() => setDeleting(p)}
                        >
                          删除
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {editing && (
        <ProductDialog
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="删除套餐"
        description={`确认删除「${deleting?.name}」？该操作不可撤销。`}
        confirmText="删除"
        destructive
        loading={acting}
        onConfirm={remove}
      />
    </div>
  )
}

function ProductDialog({
  initial, onClose, onSaved,
}: {
  initial: AdminProduct | null
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    code: initial?.code ?? '',
    name: initial?.name ?? '',
    nameEn: initial?.nameEn ?? '',
    description: initial?.description ?? '',
    priceYuan: initial ? String(initial.priceCents / 100) : '',
    durationDays: initial ? String(initial.durationDays) : '30',
    level: initial?.level ?? '',
    sortOrder: initial ? String(initial.sortOrder) : '0',
    visible: initial?.visible ?? true,
  })
  const [saving, setSaving] = useState(false)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const priceCents = Math.round(parseFloat(form.priceYuan) * 100)
    const durationDays = parseInt(form.durationDays, 10)
    if (!form.code || !form.name || !form.nameEn || !form.description || !form.level) {
      return toast.error('请完整填写各字段')
    }
    if (!/^[a-z0-9-]+$/.test(form.code)) return toast.error('代码只能是小写字母、数字、连字符')
    if (!/^[a-z0-9-]+$/.test(form.level)) return toast.error('档位只能是小写字母、数字、连字符')
    if (!Number.isFinite(priceCents) || priceCents < 0) return toast.error('价格不合法')
    if (!Number.isInteger(durationDays) || durationDays < 1) return toast.error('天数不合法')

    const input: ProductInput = {
      code: form.code,
      name: form.name,
      nameEn: form.nameEn,
      description: form.description,
      priceCents,
      durationDays,
      level: form.level,
      visible: form.visible,
      sortOrder: parseInt(form.sortOrder, 10) || 0,
    }
    setSaving(true)
    try {
      if (initial) await adminApi.updateProduct(initial.id, input)
      else await adminApi.createProduct(input)
      toast.success(initial ? '已保存' : '已创建')
      onSaved()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? '编辑套餐' : '新建套餐'}</DialogTitle>
          <DialogDescription>价格以元填写，保存时换算为分；档位写入用户会员 level（如 max5x）。</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="p-code">代码</Label>
              <Input id="p-code" placeholder="max5x" value={form.code} onChange={set('code')} className="font-mono" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-level">档位（level）</Label>
              <Input id="p-level" placeholder="max5x" value={form.level} onChange={set('level')} className="font-mono" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="p-name">名称（中）</Label>
              <Input id="p-name" placeholder="月卡 · Max 5x" value={form.name} onChange={set('name')} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-name-en">名称（英）</Label>
              <Input id="p-name-en" placeholder="Monthly · Max 5x" value={form.nameEn} onChange={set('nameEn')} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-desc">描述</Label>
            <Textarea id="p-desc" value={form.description} onChange={set('description')} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="p-price">价格（元）</Label>
              <Input id="p-price" inputMode="decimal" placeholder="800" value={form.priceYuan} onChange={set('priceYuan')} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-days">天数</Label>
              <Input id="p-days" inputMode="numeric" value={form.durationDays} onChange={set('durationDays')} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-sort">排序</Label>
              <Input id="p-sort" inputMode="numeric" value={form.sortOrder} onChange={set('sortOrder')} />
            </div>
          </div>
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.visible}
              onChange={(e) => setForm((f) => ({ ...f, visible: e.target.checked }))}
              className="size-4 accent-[var(--primary)]"
            />
            上架（在官网套餐页展示）
          </label>
          <DialogFooter>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" variant="gradient" size="sm" loading={saving}>
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

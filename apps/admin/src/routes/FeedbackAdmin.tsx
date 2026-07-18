import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { MessageSquareText } from 'lucide-react'
import { adminApi, AdminFeedback, fmtDate } from '../api/admin'
import { getApiErrorMessage } from '../api/http'
import { Pager } from '@/components/Pager'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'

const PAGE_SIZE = 20

export function FeedbackAdminPage() {
  const [status, setStatus] = useState('open')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<{ items: AdminFeedback[]; total: number }>({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [replying, setReplying] = useState<AdminFeedback | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listFeedback({ status: status || undefined, page, pageSize: PAGE_SIZE })
      .then(setData)
      .catch((err) => toast.error(getApiErrorMessage(err, '加载失败')))
      .finally(() => setLoading(false))
  }, [status, page])

  useEffect(load, [load])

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
            <SelectItem value="open">待处理</SelectItem>
            <SelectItem value="resolved">已回复</SelectItem>
            <SelectItem value="all">全部</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="grid gap-4 pt-6">
          {loading ? (
            <>
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </>
          ) : data.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center text-muted-foreground">
              <MessageSquareText className="size-8 opacity-50" aria-hidden />
              <p className="text-sm">{status === 'open' ? '没有待处理的反馈' : '暂无反馈'}</p>
            </div>
          ) : (
            <>
              {data.items.map((f) => (
                <div key={f.id} className="rounded-xl border border-border bg-black/15 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {f.status === 'resolved' ? (
                        <Badge variant="success">已回复</Badge>
                      ) : (
                        <Badge variant="warning">待处理</Badge>
                      )}
                      <span className="text-sm font-medium">{f.user.email}</span>
                      {f.contact && (
                        <span className="text-xs text-muted-foreground">联系：{f.contact}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground tabular-nums">{fmtDate(f.createdAt)}</span>
                      <Button variant={f.status === 'open' ? 'gradient' : 'outline'} size="sm" onClick={() => setReplying(f)}>
                        {f.status === 'open' ? '回复' : '修改回复'}
                      </Button>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap">{f.content}</p>
                  {f.reply && (
                    <div className="mt-3 rounded-lg border-l-2 border-primary/50 bg-primary/[0.06] p-3">
                      <p className="text-xs font-medium text-primary">
                        已回复
                        {f.repliedAt && (
                          <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                            {fmtDate(f.repliedAt)}
                          </span>
                        )}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap">{f.reply}</p>
                    </div>
                  )}
                </div>
              ))}
              <Pager page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} />
            </>
          )}
        </CardContent>
      </Card>

      {replying && (
        <ReplyDialog
          feedback={replying}
          onClose={() => setReplying(null)}
          onReplied={() => {
            setReplying(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function ReplyDialog({
  feedback, onClose, onReplied,
}: {
  feedback: AdminFeedback
  onClose: () => void
  onReplied: () => void
}) {
  const [reply, setReply] = useState(feedback.reply ?? '')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!reply.trim()) return toast.error('回复内容不能为空')
    setSaving(true)
    try {
      await adminApi.replyFeedback(feedback.id, reply.trim())
      toast.success('已回复，并已邮件通知用户')
      onReplied()
    } catch (err) {
      toast.error(getApiErrorMessage(err, '回复失败'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>回复反馈</DialogTitle>
          <DialogDescription>
            来自 {feedback.user.email} · {fmtDate(feedback.createdAt)}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-32 overflow-y-auto rounded-xl border border-border bg-black/25 p-3 text-sm leading-relaxed whitespace-pre-wrap">
          {feedback.content}
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <Textarea
            rows={4}
            placeholder="输入回复内容（回复后状态将标记为已处理）"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
          <DialogFooter>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" variant="gradient" size="sm" loading={saving}>
              发送回复
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

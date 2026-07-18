import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { MessageSquareText } from 'lucide-react'
import { feedbackApi, Feedback as FeedbackItem } from '../api/feedback'
import { localizeApiError } from '@/lib/api-errors'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'

export function Feedback() {
  const { t, i18n } = useTranslation()
  const [content, setContent] = useState('')
  const [contact, setContact] = useState('')
  const [contentError, setContentError] = useState<string>()
  const [submitting, setSubmitting] = useState(false)
  const [items, setItems] = useState<FeedbackItem[]>([])
  const [loading, setLoading] = useState(true)

  const locale = i18n.language === 'zh' ? 'zh-CN' : 'en-US'
  const fmt = (v: string) => new Date(v).toLocaleString(locale)

  const load = useCallback(() => {
    feedbackApi
      .listMine()
      .then(setItems)
      .catch((err) => toast.error(localizeApiError(t, err, t('common.failed'))))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(load, [load])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (content.trim().length < 5) return setContentError(t('feedback.contentMin'))
    setSubmitting(true)
    try {
      await feedbackApi.create(content.trim(), contact.trim() || undefined)
      toast.success(t('feedback.submitted'))
      setContent('')
      setContact('')
      load()
    } catch (err) {
      toast.error(localizeApiError(t, err, t('common.failed')))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-12">
      <h1 className="font-display text-3xl font-bold">{t('feedback.title')}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t('feedback.subtitle')}</p>

      <Card className="mt-8">
        <CardContent className="pt-6">
          <form onSubmit={onSubmit} noValidate className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="fb-content">{t('feedback.contentLabel')}</Label>
              <Textarea
                id="fb-content"
                rows={4}
                placeholder={t('feedback.contentPlaceholder')}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onFocus={() => setContentError(undefined)}
                aria-invalid={!!contentError}
                aria-describedby="fb-content-error"
              />
              {contentError && (
                <p id="fb-content-error" role="alert" className="text-xs text-destructive">
                  {contentError}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="fb-contact">{t('feedback.contactLabel')}</Label>
              <Input
                id="fb-contact"
                placeholder={t('feedback.contactPlaceholder')}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                maxLength={100}
              />
            </div>
            <Button type="submit" variant="gradient" loading={submitting} className="justify-self-end">
              {t('feedback.submit')}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base text-muted-foreground">{t('feedback.mine')}</CardTitle>
          <CardDescription className="sr-only">{t('feedback.mine')}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {loading ? (
            <>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-muted-foreground">
              <MessageSquareText className="size-8 opacity-50" aria-hidden />
              <p className="text-sm">{t('feedback.empty')}</p>
            </div>
          ) : (
            items.map((f) => (
              <div key={f.id} className="rounded-xl border border-border bg-black/15 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {f.status === 'resolved' ? (
                    <Badge variant="success">{t('feedback.statusResolved')}</Badge>
                  ) : (
                    <Badge variant="warning">{t('feedback.statusOpen')}</Badge>
                  )}
                  <span className="text-xs text-muted-foreground tabular-nums">{fmt(f.createdAt)}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed whitespace-pre-wrap">{f.content}</p>
                {f.reply && (
                  <div className="mt-3 rounded-lg border-l-2 border-primary/50 bg-primary/[0.06] p-3">
                    <p className="text-xs font-medium text-primary">
                      {t('feedback.replyLabel')}
                      {f.repliedAt && (
                        <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                          {fmt(f.repliedAt)}
                        </span>
                      )}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap">{f.reply}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}

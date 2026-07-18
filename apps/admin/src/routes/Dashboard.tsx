import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { ShieldAlert } from 'lucide-react'

echarts.use([LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer])
import { adminApi, AdminStats, fmtYuan, SeriesPoint } from '../api/admin'
import { getApiErrorMessage, isForbidden } from '../api/http'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

/** 图表系列色：品牌色经 dataviz 校验器对暗面 #14141f 修正后的可用档（CVD ΔE 52，对比 ≥3:1） */
const CHART_PINK = '#E25887'
const CHART_BLUE = '#7C83FF'
const AXIS_TEXT = '#9a9aac'
const GRID_LINE = 'rgba(255,255,255,0.06)'
const AXIS_LINE = 'rgba(255,255,255,0.12)'

const baseAxis = {
  axisLine: { lineStyle: { color: AXIS_LINE } },
  axisTick: { show: false },
  axisLabel: { color: AXIS_TEXT, fontSize: 11 },
}

function gmvOption(series: SeriesPoint[]) {
  return {
    grid: { left: 8, right: 8, top: 16, bottom: 0, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#161622',
      borderColor: 'rgba(255,255,255,0.1)',
      textStyle: { color: '#e6e6ee', fontSize: 12 },
      valueFormatter: (v: number) => `¥${Number(v).toFixed(2)}`,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: series.map((p) => p.date.slice(5)),
      ...baseAxis,
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: GRID_LINE } },
      axisLabel: { color: AXIS_TEXT, fontSize: 11, formatter: (v: number) => `¥${v}` },
    },
    series: [
      {
        name: 'GMV',
        type: 'line',
        data: series.map((p) => Math.round(p.gmvCents) / 100),
        lineStyle: { width: 2, color: CHART_PINK },
        itemStyle: { color: CHART_PINK },
        showSymbol: false,
        emphasis: { itemStyle: { borderWidth: 2 }, scale: 1.4 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(226,88,135,0.28)' },
              { offset: 1, color: 'rgba(226,88,135,0)' },
            ],
          },
        },
      },
    ],
  }
}

function countsOption(series: SeriesPoint[]) {
  return {
    grid: { left: 8, right: 8, top: 32, bottom: 0, containLabel: true },
    legend: {
      top: 0,
      right: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: AXIS_TEXT, fontSize: 12 },
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#161622',
      borderColor: 'rgba(255,255,255,0.1)',
      textStyle: { color: '#e6e6ee', fontSize: 12 },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: series.map((p) => p.date.slice(5)),
      ...baseAxis,
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: GRID_LINE } },
      axisLabel: { color: AXIS_TEXT, fontSize: 11 },
    },
    series: [
      {
        name: '订单',
        type: 'line',
        data: series.map((p) => p.orders),
        lineStyle: { width: 2, color: CHART_PINK },
        itemStyle: { color: CHART_PINK },
        showSymbol: false,
      },
      {
        name: '新用户',
        type: 'line',
        data: series.map((p) => p.newUsers),
        lineStyle: { width: 2, color: CHART_BLUE },
        itemStyle: { color: CHART_BLUE },
        showSymbol: false,
      },
    ],
  }
}

export function Dashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [series, setSeries] = useState<SeriesPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [seriesLoading, setSeriesLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    adminApi
      .stats()
      .then(setStats)
      .catch((err) => {
        if (isForbidden(err)) setForbidden(true)
        else toast.error(getApiErrorMessage(err, '加载失败'))
      })
      .finally(() => setLoading(false))
    adminApi
      .statsSeries(30)
      .then(setSeries)
      .catch((err) => {
        if (!isForbidden(err)) toast.error(getApiErrorMessage(err, '趋势加载失败'))
      })
      .finally(() => setSeriesLoading(false))
  }, [])

  if (forbidden) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" aria-hidden />
          </div>
          <p className="font-medium">当前账号没有管理员权限</p>
          <p className="max-w-md text-sm text-muted-foreground">
            请将该登录邮箱加入服务端 <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">.env</code> 的
            <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">ADMIN_EMAILS</code>（逗号分隔）后重启后端。
          </p>
        </CardContent>
      </Card>
    )
  }

  const cards = [
    { label: '总用户', value: stats?.totalUsers, hint: '注册用户数' },
    { label: '活跃会员', value: stats?.activeMembers, hint: '会员期内且未封禁' },
    { label: '累计订单', value: stats?.totalOrders, hint: `已支付 ${stats?.paidOrders ?? 0} 单` },
    {
      label: '本月 GMV',
      value: stats ? fmtYuan(stats.monthGmvCents) : undefined,
      hint: `累计 ${stats ? fmtYuan(stats.gmvCents) : '—'}（不含已退款）`,
    },
  ]

  return (
    <div className="grid content-start gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{c.label}</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-9 w-24" />
              ) : (
                <p className="font-display text-3xl font-extrabold tabular-nums">{c.value ?? '—'}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">{c.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">近 30 天 GMV（¥）</CardTitle>
          </CardHeader>
          <CardContent>
            {seriesLoading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <ReactEChartsCore echarts={echarts} option={gmvOption(series)} style={{ height: 260 }} notMerge />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">近 30 天订单与新用户</CardTitle>
          </CardHeader>
          <CardContent>
            {seriesLoading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <ReactEChartsCore echarts={echarts} option={countsOption(series)} style={{ height: 260 }} notMerge />
            )}
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        未使用卡密 {stats?.unusedCardKeys ?? '—'} 张 · GMV 口径不含已退款订单 · 按 UTC 日期分桶
      </p>
    </div>
  )
}

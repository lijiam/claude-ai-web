import { useEffect, useState } from 'react'
import { Card, Radio, Input, Button, message } from 'antd'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { orderApi } from '../api/order'
import { productApi, Product } from '../api/product'

export function Checkout() {
  const { productId = '' } = useParams<{ productId?: string }>()
  const nav = useNavigate()
  const { t, i18n } = useTranslation()
  const [product, setProduct] = useState<Product | null>(null)
  const [channel, setChannel] = useState('cardkey')
  const [cardKeyCode, setCardKeyCode] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    productApi.list().then((items) => setProduct(items.find((p) => p.id === productId) ?? null))
  }, [productId])

  async function submit() {
    if (!product) return
    setLoading(true)
    try {
      const order = await orderApi.create(product.id, channel)
      if (channel === 'cardkey') {
        const paid = await orderApi.pay(order.id, { cardKeyCode })
        message.success(t('checkout.paid'))
        nav(`/checkout/result/${paid.id}`)
      }
      // 其他通道 Plan 2 / Plan 4 实现
    } catch (e: any) {
      message.error(e.response?.data?.message ?? 'failed')
    } finally {
      setLoading(false)
    }
  }

  if (!product) return <div style={{ padding: 32 }}>Loading...</div>
  return (
    <Card style={{ maxWidth: 600, margin: '32px auto' }} title={t('checkout.title')}>
      <p>
        <b>{i18n.language === 'zh' ? product.name : product.nameEn}</b> · ¥
        {(product.priceCents / 100).toFixed(2)}
      </p>
      <div style={{ marginBottom: 16 }}>
        <div style={{ marginBottom: 8 }}>{t('checkout.channel')}</div>
        <Radio.Group value={channel} onChange={(e) => setChannel(e.target.value)}>
          <Radio.Button value="cardkey">{t('checkout.channelCardkey')}</Radio.Button>
        </Radio.Group>
      </div>
      {channel === 'cardkey' && (
        <Input
          placeholder={t('checkout.cardKeyCode')}
          value={cardKeyCode}
          onChange={(e) => setCardKeyCode(e.target.value)}
        />
      )}
      <Button
        type="primary"
        block
        loading={loading}
        onClick={submit}
        style={{ marginTop: 16 }}
      >
        {t('checkout.submit')}
      </Button>
    </Card>
  )
}

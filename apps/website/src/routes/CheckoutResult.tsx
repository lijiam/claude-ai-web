import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Card, Result } from 'antd'
import { orderApi, Order } from '../api/order'
import { useTranslation } from 'react-i18next'

type ResultStatus = 'success' | 'info' | 'error' | 'warning'

function mapStatus(orderStatus: string): ResultStatus {
  if (orderStatus === 'paid') return 'success'
  if (orderStatus === 'failed' || orderStatus === 'cancelled') return 'error'
  return 'info'
}

export function CheckoutResult() {
  const { orderId = '' } = useParams<{ orderId?: string }>()
  const { t } = useTranslation()
  const [order, setOrder] = useState<Order | null>(null)

  useEffect(() => {
    orderApi.getOne(orderId).then(setOrder)
  }, [orderId])

  if (!order) return <div style={{ padding: 32 }}>Loading...</div>
  return (
    <Card style={{ maxWidth: 600, margin: '32px auto' }}>
      <Result
        status={mapStatus(order.status)}
        title={order.status === 'paid' ? t('checkout.paid') : order.status}
        extra={<Link to="/dashboard">→ {t('nav.dashboard')}</Link>}
      />
    </Card>
  )
}

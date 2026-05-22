import { useEffect, useState } from 'react'
import { Card, Button, Row, Col, Tag } from 'antd'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { productApi, Product } from '../api/product'
import { useAuth } from '../store/auth'

export function Pricing() {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState<Product[]>([])
  const token = useAuth((s) => s.token)
  const nav = useNavigate()

  useEffect(() => {
    productApi.list().then(setItems)
  }, [])

  function buy(p: Product) {
    if (!token) return nav('/login')
    nav(`/checkout/${p.id}`)
  }

  return (
    <div style={{ padding: 32 }}>
      <h2>{t('pricing.title')}</h2>
      <Row gutter={16}>
        {items.map((p) => (
          <Col span={8} key={p.id}>
            <Card title={i18n.language === 'zh' ? p.name : p.nameEn} bordered>
              <p>{p.description}</p>
              <p>
                <Tag>{t('pricing.duration')}: {p.durationDays}</Tag>{' '}
                <Tag>{t('pricing.level')}: {p.level}</Tag>
              </p>
              <p style={{ fontSize: 28, fontWeight: 700 }}>¥{(p.priceCents / 100).toFixed(2)}</p>
              <Button type="primary" block onClick={() => buy(p)}>
                {t('pricing.buyNow')}
              </Button>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  )
}

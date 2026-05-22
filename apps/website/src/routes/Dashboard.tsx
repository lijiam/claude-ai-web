import { useEffect, useState } from 'react'
import { Card, Tag, Table } from 'antd'
import { useTranslation } from 'react-i18next'
import { membershipApi, Membership } from '../api/membership'
import { orderApi, Order } from '../api/order'

export function Dashboard() {
  const { t } = useTranslation()
  const [m, setM] = useState<Membership | null>(null)
  const [orders, setOrders] = useState<Order[]>([])

  useEffect(() => {
    membershipApi.mine().then(setM)
    orderApi.listMine().then(setOrders)
  }, [])

  return (
    <div style={{ padding: 32 }}>
      <h2>{t('dashboard.title')}</h2>
      <Card style={{ marginBottom: 16 }} title={t('dashboard.membership')}>
        {m?.membershipUntil ? (
          <p>
            <Tag color="green">{m.level}</Tag>
            {t('dashboard.validUntil')}: {new Date(m.membershipUntil).toLocaleDateString()}
          </p>
        ) : (
          <p>{t('dashboard.noMembership')}</p>
        )}
      </Card>
      <Card title="Orders">
        <Table
          rowKey="id"
          dataSource={orders}
          columns={[
            { title: 'ID', dataIndex: 'id' },
            {
              title: 'Amount',
              dataIndex: 'amountCents',
              render: (v: number) => `¥${(v / 100).toFixed(2)}`,
            },
            { title: 'Channel', dataIndex: 'channel' },
            { title: 'Status', dataIndex: 'status' },
            {
              title: 'Created',
              dataIndex: 'createdAt',
              render: (v: string) => new Date(v).toLocaleString(),
            },
          ]}
        />
      </Card>
    </div>
  )
}

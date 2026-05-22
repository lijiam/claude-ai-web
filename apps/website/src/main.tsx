import { createRoot } from 'react-dom/client'
import { ConfigProvider } from 'antd'
import { App } from './App'
import './i18n'

createRoot(document.getElementById('root')!).render(
  <ConfigProvider>
    <App />
  </ConfigProvider>,
)

import { PropsWithChildren } from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import { AdminLayout } from './components/AdminLayout'
import { Login } from './routes/Login'
import { Dashboard } from './routes/Dashboard'
import { UsersPage } from './routes/Users'
import { OrdersPage } from './routes/Orders'
import { CardKeysPage } from './routes/CardKeys'
import { ProductsPage } from './routes/Products'
import { FeedbackAdminPage } from './routes/FeedbackAdmin'
import { SettingsPage } from './routes/Settings'

/**
 * 守卫必须在组件 render 体内读 token：写在 <Route element={...}> 的三元表达式
 * 只在 App 挂载时求值一次，登录后 nav('/') 会渲染到过期的 <Navigate>，弹回登录页。
 */
function RequireAdmin({ children }: PropsWithChildren) {
  if (!localStorage.getItem('adminAccessToken')) return <Navigate to="/login" replace />
  return <>{children}</>
}

function LoginRoute() {
  if (localStorage.getItem('adminAccessToken')) return <Navigate to="/" replace />
  return <Login />
}

export function App() {
  const basename = window.location.pathname.startsWith('/dev/admin') ? '/dev/admin'
                 : window.location.pathname.startsWith('/admin') ? '/admin' : '/'
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route path="/" element={<Dashboard />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/cardkeys" element={<CardKeysPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/feedback" element={<FeedbackAdminPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

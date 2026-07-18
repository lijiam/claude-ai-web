import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Landing } from './routes/Landing'
import { Login } from './routes/Login'
import { Register } from './routes/Register'
import { Pricing } from './routes/Pricing'
import { Checkout } from './routes/Checkout'
import { CheckoutResult } from './routes/CheckoutResult'
import { Dashboard } from './routes/Dashboard'
import { Feedback } from './routes/Feedback'
import { ProtectedRoute } from './components/ProtectedRoute'

export function App() {
  const basename = window.location.pathname.startsWith('/dev') ? '/dev' : '/'
  return (
    <BrowserRouter basename={basename}>
      <Header />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route
          path="/checkout/:productId"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout/result/:orderId"
          element={
            <ProtectedRoute>
              <CheckoutResult />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/feedback"
          element={
            <ProtectedRoute>
              <Feedback />
            </ProtectedRoute>
          }
        />
        {/* 后续 Task 添加其他路由 */}
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}

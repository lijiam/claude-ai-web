import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Landing } from './routes/Landing'
import { Login } from './routes/Login'
import { Register } from './routes/Register'

export function App() {
  const basename = window.location.pathname.startsWith('/dev') ? '/dev' : '/'
  return (
    <BrowserRouter basename={basename}>
      <Header />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        {/* 后续 Task 添加其他路由 */}
      </Routes>
      <Footer />
    </BrowserRouter>
  )
}

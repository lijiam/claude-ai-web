import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import { Login } from './routes/Login'
import { Dashboard } from './routes/Dashboard'

export function App() {
  const basename = window.location.pathname.startsWith('/dev/admin') ? '/dev/admin'
                 : window.location.pathname.startsWith('/admin') ? '/admin' : '/'
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={localStorage.getItem('adminAccessToken') ? <Dashboard /> : <Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

import { Navigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { PropsWithChildren } from 'react'

export function ProtectedRoute({ children }: PropsWithChildren) {
  const token = useAuth((s) => s.token)
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

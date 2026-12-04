import { Navigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

export default function ProtectedAdminRoute({ children }) {
  const { user, isAuthenticated } = useAuth()
  if (!isAuthenticated || !user || user.role?.toLowerCase() !== 'admin') {
    return <Navigate to="/auth/login" replace />
  }
  return children
}
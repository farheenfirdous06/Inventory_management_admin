import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { getAuthenticatedHomePath } from '@/utils/validation'

export function PublicOnlyRoute() {
  const { isAuthenticated, user } = useAuth()

  if (isAuthenticated && user) {
    return <Navigate to={getAuthenticatedHomePath(user)} replace />
  }

  return <Outlet />
}

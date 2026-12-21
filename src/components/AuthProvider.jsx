import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from '@/hooks/authContext'
import {
  getCurrentSessionUser,
  loginUser,
  logoutUser,
  registerUser,
} from '@/services/authService'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getCurrentSessionUser())

  useEffect(() => {
    const refreshSessionRole = () => {
      const refreshed = getCurrentSessionUser()
      setUser(refreshed)
    }
    window.addEventListener('stockflow:roles-updated', refreshSessionRole)
    window.addEventListener('stockflow:users-updated', refreshSessionRole)
    return () => {
      window.removeEventListener('stockflow:roles-updated', refreshSessionRole)
      window.removeEventListener('stockflow:users-updated', refreshSessionRole)
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const authenticatedUser = await loginUser(credentials)
    setUser(authenticatedUser)
    return authenticatedUser
  }, [])

  const register = useCallback(async (payload) => {
    return registerUser(payload)
  }, [])

  const logout = useCallback(() => {
    logoutUser()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [user, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

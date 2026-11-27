import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiRequest, ApiError } from '../lib/api'
import { adminApi, type AdminApi, type AdminUser } from './adminApi'

const TOKEN_KEY = 'gojerzy.admin.token'

interface AuthValue {
  user: AdminUser | null
  token: string | null
  api: AdminApi | null
  checking: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  handleError: (err: unknown) => string
}

const AuthContext = createContext<AuthValue | null>(null)

const readToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

/** Admin session. The token lives in sessionStorage and is dropped when the tab closes. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(readToken)
  const [user, setUser] = useState<AdminUser | null>(null)
  const [checking, setChecking] = useState(Boolean(token))

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    if (!token) return
    let active = true
    adminApi(token)
      .me()
      .then((r) => active && setUser(r.user))
      .catch(() => active && logout())
      .finally(() => active && setChecking(false))
    return () => {
      active = false
    }
  }, [token, logout])

  const login = useCallback(async (email: string, password: string) => {
    const r = await apiRequest<{ token: string; user: AdminUser }>('/admin/auth/login', { method: 'POST', body: { email, password } })
    try {
      sessionStorage.setItem(TOKEN_KEY, r.token)
    } catch {
      /* keep in memory only */
    }
    setUser(r.user)
    setChecking(false)
    setToken(r.token)
  }, [])

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        logout()
        return 'Your session has expired. Please sign in again.'
      }
      return err instanceof Error ? err.message : 'Something went wrong.'
    },
    [logout],
  )

  const value = useMemo<AuthValue>(
    () => ({ user, token, api: token ? adminApi(token) : null, checking, login, logout, handleError }),
    [user, token, checking, login, logout, handleError],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

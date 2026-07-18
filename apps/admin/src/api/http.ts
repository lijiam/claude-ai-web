import axios from 'axios'

function resolveApiBase(): string {
  const { origin, pathname } = window.location
  return pathname.startsWith('/dev') ? `${origin}/api-dev` : `${origin}/api`
}

export const http = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : resolveApiBase(),
  timeout: 15000,
})

http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('adminAccessToken')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

http.interceptors.response.use(
  (r) => r,
  (err) => {
    // 会话失效（过期 / 用户被删或封禁）：清 token 回登录页，避免页面停留在半错误状态
    if (err.response?.status === 401 && localStorage.getItem('adminAccessToken')) {
      localStorage.removeItem('adminAccessToken')
      const base = window.location.pathname.startsWith('/dev/admin')
        ? '/dev/admin'
        : window.location.pathname.startsWith('/admin') ? '/admin' : ''
      window.location.assign(`${base}/login`)
    }
    return Promise.reject(err)
  },
)

/** class-validator 可能返回 string[]，统一折叠成一条可展示的消息 */
export function getApiErrorMessage(err: unknown, fallback: string): string {
  const msg = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data
    ?.message
  if (Array.isArray(msg)) return msg.join('；')
  if (typeof msg === 'string' && msg) return msg
  return fallback
}

export function isForbidden(err: unknown): boolean {
  return (err as { response?: { status?: number } })?.response?.status === 403
}

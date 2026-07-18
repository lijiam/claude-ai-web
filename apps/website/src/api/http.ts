import axios from 'axios'

function resolveApiBase(): string {
  const { origin, pathname } = window.location
  // dev 部署在 /dev/，prod 在 /
  return pathname.startsWith('/dev') ? `${origin}/api-dev` : `${origin}/api`
}

export const http = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : resolveApiBase(),
  timeout: 15000,
})

http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('accessToken')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

http.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err.response?.status === 401 && localStorage.getItem('accessToken')) {
      // 动态引入避免 http ↔ store 循环依赖；clear() 会同步清 zustand 与 localStorage，
      // ProtectedRoute 随之把用户送回登录页
      const { useAuth } = await import('../store/auth')
      useAuth.getState().clear()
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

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
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('accessToken')
    }
    return Promise.reject(err)
  },
)

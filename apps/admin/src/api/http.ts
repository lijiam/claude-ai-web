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

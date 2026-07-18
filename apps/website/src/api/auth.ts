import { http } from './http'

export const authApi = {
  register: (email: string, password: string, code: string) =>
    http.post('/auth/register', { email, password, code }).then((r) => r.data),
  login: (email: string, password: string) =>
    http.post('/auth/login', { email, password }).then((r) => r.data),
  sendCode: (email: string, purpose = 'login') =>
    http.post('/auth/email-code', { email, purpose }).then((r) => r.data),
  loginByCode: (email: string, code: string) =>
    http.post('/auth/login-by-code', { email, code }).then((r) => r.data),
}

import { create } from 'zustand'

interface User { id: string; email: string }
interface State {
  token: string | null
  user: User | null
  setSession: (t: string, u: User) => void
  clear: () => void
}

export const useAuth = create<State>((set) => ({
  token: localStorage.getItem('accessToken'),
  user: JSON.parse(localStorage.getItem('user') ?? 'null'),
  setSession: (token, user) => {
    localStorage.setItem('accessToken', token)
    localStorage.setItem('user', JSON.stringify(user))
    set({ token, user })
  },
  clear: () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    set({ token: null, user: null })
  },
}))

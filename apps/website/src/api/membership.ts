import { http } from './http'

export interface Membership {
  level: string
  membershipUntil: string | null
  banned: boolean
}

export const membershipApi = {
  mine: () => http.get<Membership>('/me/membership').then((r) => r.data),
}

import { http } from './http'

export interface Feedback {
  id: string
  content: string
  contact: string | null
  status: string
  reply: string | null
  repliedAt: string | null
  createdAt: string
}

export const feedbackApi = {
  create: (content: string, contact?: string) =>
    http.post<Feedback>('/feedback', { content, contact: contact || undefined }).then((r) => r.data),
  listMine: () => http.get<Feedback[]>('/me/feedback').then((r) => r.data),
}

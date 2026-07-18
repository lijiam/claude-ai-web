import type { TFunction } from 'i18next'
import { getApiErrorMessage } from '../api/http'

/** 后端错误码 → i18n 键；未命中时回退到服务端原始消息或调用方兜底文案 */
const ERROR_KEYS: Record<string, string> = {
  'email-taken': 'auth.emailTaken',
  'invalid-code': 'auth.codeInvalid',
  'code-too-frequent': 'auth.codeTooFrequent',
  'password-too-weak': 'auth.passwordPolicy',
  'invalid-credentials': 'auth.invalidCredentials',
  banned: 'auth.banned',
}

export function localizeApiError(t: TFunction, err: unknown, fallback: string): string {
  const raw = getApiErrorMessage(err, fallback)
  const key = ERROR_KEYS[raw]
  return key ? t(key) : raw
}

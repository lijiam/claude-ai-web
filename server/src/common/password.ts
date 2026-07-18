/** 密码策略（设计文档 §15 D7）：≥8 位，字母 / 数字 / 符号至少各一 */
export const PASSWORD_POLICY = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/
export const PASSWORD_POLICY_MESSAGE = 'password-too-weak'

import { IsOptional, IsString, Matches } from 'class-validator'
import { PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE } from '../../common/password'

export class ChangePasswordDto {
  /** 账号已有密码时必填；验证码登录创建的无密码账号可直接设置 */
  @IsOptional() @IsString()
  currentPassword?: string

  @Matches(PASSWORD_POLICY, { message: PASSWORD_POLICY_MESSAGE })
  newPassword!: string
}

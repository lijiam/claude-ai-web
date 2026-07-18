import { IsEmail, IsString, Length, Matches } from 'class-validator'
import { PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE } from '../../common/password'

export class RegisterDto {
  @IsEmail() email!: string

  @Matches(PASSWORD_POLICY, { message: PASSWORD_POLICY_MESSAGE })
  password!: string

  @IsString() @Length(6, 6)
  code!: string
}

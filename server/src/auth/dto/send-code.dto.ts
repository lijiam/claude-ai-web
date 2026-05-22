import { IsEmail, IsIn } from 'class-validator'
export class SendCodeDto {
  @IsEmail() email!: string
  @IsIn(['register', 'login', 'reset-password']) purpose!: string
}

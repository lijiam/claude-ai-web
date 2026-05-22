import { IsEmail, IsString, Length } from 'class-validator'
export class LoginByCodeDto {
  @IsEmail() email!: string
  @Length(6, 6) @IsString() code!: string
}

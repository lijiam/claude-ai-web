import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { AuthService } from './auth.service'
import { RegisterDto } from './dto/register.dto'
import { LoginDto } from './dto/login.dto'
import { SendCodeDto } from './dto/send-code.dto'
import { LoginByCodeDto } from './dto/login-by-code.dto'

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto.email, dto.password, dto.code)
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.email, dto.password)
  }

  @Post('email-code')
  sendCode(@Body() dto: SendCodeDto) {
    return this.auth.sendEmailCode(dto.email, dto.purpose)
  }

  @Post('login-by-code')
  @HttpCode(200)
  loginByCode(@Body() dto: LoginByCodeDto) {
    return this.auth.loginByCode(dto.email, dto.code)
  }
}

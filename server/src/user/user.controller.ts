import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { UserService } from './user.service'
import { ChangePasswordDto } from './dto/change-password.dto'

@Controller('me')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get()
  me(@CurrentUser() u: { id: string }) {
    return this.users.findById(u.id)
  }

  @Post('password')
  @HttpCode(200)
  changePassword(@CurrentUser() u: { id: string }, @Body() dto: ChangePasswordDto) {
    return this.users.changePassword(u.id, dto.currentPassword, dto.newPassword)
  }
}

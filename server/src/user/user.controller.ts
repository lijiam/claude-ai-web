import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { UserService } from './user.service'

@Controller('me')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get()
  me(@CurrentUser() u: { id: string }) {
    return this.users.findById(u.id)
  }
}

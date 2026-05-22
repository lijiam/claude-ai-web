import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, email: true, level: true,
        membershipUntil: true, banned: true, createdAt: true,
      },
    })
    if (!user) throw new NotFoundException()
    return user
  }
}

import { Injectable } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'

@Injectable()
export class ProductService {
  constructor(private readonly prisma: PrismaService) {}
  list() {
    return this.prisma.product.findMany({
      where: { visible: true },
      orderBy: { sortOrder: 'asc' },
    })
  }
  getById(id: string) {
    return this.prisma.product.findUnique({ where: { id } })
  }
}

import { Controller, Get } from '@nestjs/common'
import { ProductService } from './product.service'

@Controller('products')
export class ProductController {
  constructor(private readonly products: ProductService) {}
  @Get() list() { return this.products.list() }
}

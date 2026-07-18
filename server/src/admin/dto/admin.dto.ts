import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'

export class BanDto {
  @IsBoolean()
  banned!: boolean
}

export class CreateBatchDto {
  @IsString()
  productId!: string

  @IsInt() @Min(1) @Max(1000)
  count!: number

  @IsOptional() @IsString() @MaxLength(200)
  remark?: string
}

export class RefundDto {
  @IsOptional() @IsString() @MaxLength(200)
  reason?: string
}

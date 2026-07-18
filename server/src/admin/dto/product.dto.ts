import { IsBoolean, IsInt, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator'

export class CreateProductDto {
  @IsString() @Matches(/^[a-z0-9-]+$/) @MaxLength(40)
  code!: string

  @IsString() @MaxLength(80)
  name!: string

  @IsString() @MaxLength(80)
  nameEn!: string

  @IsString() @MaxLength(500)
  description!: string

  @IsInt() @Min(0)
  priceCents!: number

  @IsInt() @Min(1)
  durationDays!: number

  @IsString() @Matches(/^[a-z0-9-]+$/) @MaxLength(20)
  level!: string

  @IsOptional() @IsBoolean()
  visible?: boolean

  @IsOptional() @IsInt()
  sortOrder?: number
}

export class UpdateProductDto {
  @IsOptional() @IsString() @Matches(/^[a-z0-9-]+$/) @MaxLength(40)
  code?: string

  @IsOptional() @IsString() @MaxLength(80)
  name?: string

  @IsOptional() @IsString() @MaxLength(80)
  nameEn?: string

  @IsOptional() @IsString() @MaxLength(500)
  description?: string

  @IsOptional() @IsInt() @Min(0)
  priceCents?: number

  @IsOptional() @IsInt() @Min(1)
  durationDays?: number

  @IsOptional() @IsString() @Matches(/^[a-z0-9-]+$/) @MaxLength(20)
  level?: string

  @IsOptional() @IsBoolean()
  visible?: boolean

  @IsOptional() @IsInt()
  sortOrder?: number
}

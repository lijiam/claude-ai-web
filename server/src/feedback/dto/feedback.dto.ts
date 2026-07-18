import { IsOptional, IsString, Length, MaxLength } from 'class-validator'

export class CreateFeedbackDto {
  @IsString() @Length(5, 2000)
  content!: string

  @IsOptional() @IsString() @MaxLength(100)
  contact?: string
}

export class ReplyFeedbackDto {
  @IsString() @Length(1, 2000)
  reply!: string
}

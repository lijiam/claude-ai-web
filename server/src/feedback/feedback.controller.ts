import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/jwt-auth.guard'
import { CurrentUser } from '../common/current-user.decorator'
import { FeedbackService } from './feedback.service'
import { CreateFeedbackDto } from './dto/feedback.dto'

@Controller('feedback')
@UseGuards(JwtAuthGuard)
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post()
  create(@CurrentUser() u: { id: string }, @Body() dto: CreateFeedbackDto) {
    return this.feedback.create(u.id, dto.content, dto.contact)
  }
}

@Controller('me/feedback')
@UseGuards(JwtAuthGuard)
export class MyFeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Get()
  listMine(@CurrentUser() u: { id: string }) {
    return this.feedback.listMine(u.id)
  }
}

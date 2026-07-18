import { Module } from '@nestjs/common'
import { FeedbackController, MyFeedbackController } from './feedback.controller'
import { FeedbackService } from './feedback.service'

@Module({
  controllers: [FeedbackController, MyFeedbackController],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackModule {}

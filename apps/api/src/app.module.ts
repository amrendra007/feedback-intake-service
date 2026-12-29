import { Module } from '@nestjs/common';
import { FeedbackExtractor } from './ai/feedback-extractor';
import { createFeedbackExtractor } from './ai/feedback-extractor.factory';
import { FeedbackRepository } from './feedback/feedback.repository';
import { FeedbackController } from './feedback/feedback.controller';
import { FeedbackService } from './feedback/feedback.service';

@Module({
  controllers: [FeedbackController],
  providers: [
    FeedbackRepository,
    FeedbackService,
    {
      provide: FeedbackExtractor,
      useFactory: () => createFeedbackExtractor(),
    },
  ],
})
export class AppModule {}

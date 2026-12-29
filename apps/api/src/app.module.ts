import { Module } from '@nestjs/common';
import { FeedbackExtractor } from './ai/feedback-extractor';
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
      // Placeholder until the AI provider is implemented.
      useValue: {
        async extract(): Promise<unknown> {
          throw new Error('AI extractor is not configured');
        },
      } satisfies FeedbackExtractor,
    },
  ],
})
export class AppModule {}

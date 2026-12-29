import { Module } from '@nestjs/common';
import { FeedbackExtractor } from './ai/feedback-extractor';
import { FeedbackRepository } from './feedback/feedback.repository';

@Module({
  providers: [
    FeedbackRepository,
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

import { randomUUID } from 'node:crypto';
import {
  BadGatewayException,
  GatewayTimeoutException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  FeedbackExtractionSchema,
  FeedbackRecordSchema,
  type FeedbackRecord,
} from '@feedback/contracts';
import {
  FeedbackExtractor,
  FeedbackExtractorTimeoutError,
} from '../ai/feedback-extractor';
import { FeedbackRepository } from './feedback.repository';

@Injectable()
export class FeedbackService {
  constructor(
    private readonly feedbackExtractor: FeedbackExtractor,
    private readonly feedbackRepository: FeedbackRepository,
  ) {}

  async submit(text: string): Promise<FeedbackRecord> {
    let response: unknown;

    try {
      response = await this.feedbackExtractor.extract(text);
    } catch (error: unknown) {
      if (error instanceof FeedbackExtractorTimeoutError) {
        throw new GatewayTimeoutException({
          statusCode: 504,
          code: 'AI_PROVIDER_TIMEOUT',
          message: 'Feedback processing timed out. Please try again.',
        });
      }

      // Hide upstream diagnostics from the client.
      throw new BadGatewayException({
        statusCode: 502,
        code: 'AI_PROVIDER_FAILURE',
        message: 'Unable to process feedback. Please try again.',
      });
    }

    const extraction = FeedbackExtractionSchema.safeParse(response);

    if (!extraction.success) {
      throw new BadGatewayException({
        statusCode: 502,
        code: 'INVALID_AI_OUTPUT',
        message: 'Unable to process feedback. Please try again.',
      });
    }

    const record = FeedbackRecordSchema.parse({
      ...extraction.data,
      id: randomUUID(),
      submittedAt: new Date().toISOString(),
      status: 'new',
    });

    this.feedbackRepository.save(record);
    return record;
  }

  list(): FeedbackRecord[] {
    return FeedbackRecordSchema.array().parse(
      this.feedbackRepository.findAll(),
    );
  }

  getById(id: string): FeedbackRecord {
    const record = this.feedbackRepository.findById(id);

    if (!record) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'FEEDBACK_NOT_FOUND',
        message: 'Feedback record not found.',
      });
    }

    return FeedbackRecordSchema.parse(record);
  }
}

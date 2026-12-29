import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FeedbackRecordSchema } from '@feedback/contracts';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { FeedbackExtractor } from '../src/ai/feedback-extractor';
import { FeedbackRepository } from '../src/feedback/feedback.repository';

describe('Feedback intake acceptance criteria', () => {
  let app: INestApplication;
  let repository: FeedbackRepository;
  let extract: jest.MockedFunction<FeedbackExtractor['extract']>;

  const feedbackText = 'The application crashes when uploading a large PDF.';
  const existingRecord = FeedbackRecordSchema.parse({
    id: 'a1b2c3d4-1234-4567-8abc-123456789abc',
    submittedAt: '2026-06-29T10:00:00.000Z',
    category: 'praise',
    sentiment: 'positive',
    severity: 'low',
    summary: 'Search works well.',
    suggestedAction: 'Share with the product team.',
    status: 'new',
  });

  beforeEach(async () => {
    extract = jest.fn();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(FeedbackExtractor)
      .useValue({ extract })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
    repository = moduleRef.get(FeedbackRepository);
    repository.save(structuredClone(existingRecord));
  });

  afterEach(async () => {
    await app?.close();
  });

  it('Invalid AI output is rejected', async () => {
    // Given valid feedback and an AI response violating the contract.
    extract.mockResolvedValue({
      category: 'technical_issue', // unsupported enum
      sentiment: 'negative',
      severity: 'critical', // unsupported enum
      summary: 'PDF upload crashes.',
      suggestedAction: 'Investigate the upload functionality.',
    });
    const before = structuredClone(repository.findAll());

    // When the feedback is submitted through the API.
    const response = await request(app.getHttpServer())
      .post('/feedback')
      .send({ text: feedbackText });

    // Then the invalid output is rejected and storage remains unchanged.
    expect(response.status).toBe(502);
    expect(response.body).toMatchObject({
      statusCode: 502,
      code: 'INVALID_AI_OUTPUT',
      message: 'Unable to process feedback. Please try again.',
    });
    expect(extract).toHaveBeenCalledTimes(1);
    expect(extract).toHaveBeenCalledWith(feedbackText);
    expect(repository.findAll()).toEqual(before);
  });
});

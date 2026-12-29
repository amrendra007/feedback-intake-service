import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FeedbackRecordSchema, MAX_FEEDBACK_LENGTH } from '@feedback/contracts';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { FeedbackExtractor, FeedbackExtractorTimeoutError } from '../src/ai/feedback-extractor';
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

  it('Valid feedback produces a conforming record', async () => {
    // Given valid feedback and a conforming AI response.
    const extraction = {
      category: 'bug',
      sentiment: 'negative',
      severity: 'high',
      summary: 'PDF upload crashes.',
      suggestedAction: 'Investigate the upload functionality.',
    };
    extract.mockResolvedValue(extraction);
    const before = structuredClone(repository.findAll());
    const earliestTimestamp = Date.now();

    // When the feedback is submitted through the API.
    const response = await request(app.getHttpServer())
      .post('/feedback')
      .send({ text: feedbackText });

    // Then a conforming record is created and stored.
    expect(response.status).toBe(201);
    const record = FeedbackRecordSchema.parse(response.body);
    expect(record).toMatchObject(extraction);
    expect(record.id).not.toBe(existingRecord.id);
    expect(record.status).toBe('new');
    const submittedAt = Date.parse(record.submittedAt);
    expect(submittedAt).toBeGreaterThanOrEqual(earliestTimestamp);
    expect(submittedAt).toBeLessThanOrEqual(Date.now());
    expect(extract).toHaveBeenCalledTimes(1);
    expect(extract).toHaveBeenCalledWith(feedbackText);
    expect(repository.findAll()).toEqual([...before, record]);

    // And the same record can be retrieved through the API.
    const listResponse = await request(app.getHttpServer()).get('/feedback');
    expect(listResponse.status).toBe(200);
    const records = FeedbackRecordSchema.array().parse(listResponse.body);
    expect(records).toHaveLength(before.length + 1);
    expect(records).toEqual(expect.arrayContaining([...before, record]));

    const getResponse = await request(app.getHttpServer()).get(
      `/feedback/${record.id}`,
    );
    expect(getResponse.status).toBe(200);
    expect(getResponse.body).toEqual(record);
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

  it('Invalid feedback input is rejected', async () => {
    // Given empty, oversized, or otherwise invalid feedback.
    const invalidRequests = [
      { text: '' },
      { text: '   ' },
      { text: 'x'.repeat(MAX_FEEDBACK_LENGTH + 1) },
      { text: 42 },
      {},
    ];
    const before = structuredClone(repository.findAll());

    for (const body of invalidRequests) {
      // When an invalid request is submitted.
      const response = await request(app.getHttpServer())
        .post('/feedback')
        .send(body);

      // Then the error is returned before invoking the AI or changing storage.
      expect(response.status).toBe(400);
      expect(response.body).toMatchObject({
        statusCode: 400,
        code: 'INVALID_FEEDBACK_INPUT',
      });
      expect(extract).not.toHaveBeenCalled();
      expect(repository.findAll()).toEqual(before);
    }
  });

  it('AI provider timeout is handled gracefully', async () => {
    // Given valid feedback and a provider that reports exceeding its deadline.
    extract.mockRejectedValue(new FeedbackExtractorTimeoutError());
    const before = structuredClone(repository.findAll());

    // When feedback is submitted.
    const response = await request(app.getHttpServer())
      .post('/feedback')
      .send({ text: feedbackText });

    // Then the API returns a controlled timeout error without changing storage.
    expect(response.status).toBe(504);
    expect(response.body).toMatchObject({
      statusCode: 504,
      code: 'AI_PROVIDER_TIMEOUT',
      message: 'Feedback processing timed out. Please try again.',
    });
    expect(extract).toHaveBeenCalledTimes(1);
    expect(extract).toHaveBeenCalledWith(feedbackText);
    expect(repository.findAll()).toEqual(before);
  });
});

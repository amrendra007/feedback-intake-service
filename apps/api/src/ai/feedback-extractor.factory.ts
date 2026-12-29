import { Logger } from '@nestjs/common';
import { FeedbackExtractor } from './feedback-extractor';
import { MockFeedbackExtractor } from './mock-feedback-extractor';
import { OpenAiFeedbackExtractor } from './openai-feedback-extractor';

const DEFAULT_MODEL = 'gpt-6.1-terra';
const DEFAULT_TIMEOUT_MS = 20_000;

export function createFeedbackExtractor(
  env: NodeJS.ProcessEnv = process.env,
): FeedbackExtractor {
  const provider = env.AI_PROVIDER ?? 'openai';
  const logger = new Logger('FeedbackExtractor');

  if (provider === 'mock') {
    logger.log('Using deterministic offline mock (no external AI calls).');
    return new MockFeedbackExtractor();
  }

  if (provider !== 'openai') {
    throw new Error('AI_PROVIDER must be either openai or mock.');
  }

  const apiKey = env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is required when AI_PROVIDER=openai.');
  }

  const timeoutMs = env.AI_TIMEOUT_MS === undefined
    ? DEFAULT_TIMEOUT_MS
    : Number(env.AI_TIMEOUT_MS);

  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > 120_000) {
    throw new Error('AI_TIMEOUT_MS must be an integer between 1 and 120000.');
  }

  logger.log('Using OpenAI provider.');
  return new OpenAiFeedbackExtractor({
    apiKey,
    model: env.OPENAI_MODEL?.trim() || DEFAULT_MODEL,
    timeoutMs,
  });
}

import type { FeedbackExtraction } from '@feedback/contracts';
import { FeedbackExtractor } from './feedback-extractor';

// An intentionally simple, deterministic offline stand-in; not an AI model.
export class MockFeedbackExtractor extends FeedbackExtractor {
  async extract(text: string): Promise<FeedbackExtraction> {
    const summary = text.replace(/\s+/g, ' ').slice(0, 160).trim();

    if (/\b(crash\w*|bug\w*|error\w*|fail\w*|broken|not working)\b/i.test(text)) {
      return {
        category: 'bug',
        sentiment: 'negative',
        severity: /\b(crash\w*|blocked|unusable|data loss)\b/i.test(text) ? 'high' : 'medium',
        summary,
        suggestedAction: 'Investigate the reported issue.',
      };
    }

    if (/\b(add|feature|wish|request\w*|would like)\b/i.test(text)) {
      return {
        category: 'feature_request',
        sentiment: 'neutral',
        severity: 'low',
        summary,
        suggestedAction: 'Evaluate the requested improvement.',
      };
    }

    if (/\b(great|excellent|love|thank\w*|amazing)\b/i.test(text)) {
      return {
        category: 'praise',
        sentiment: 'positive',
        severity: 'low',
        summary,
        suggestedAction: 'Share the feedback with the product team.',
      };
    }

    return {
      category: 'other',
      sentiment: 'neutral',
      severity: 'low',
      summary,
      suggestedAction: 'Review the feedback.',
    };
  }
}

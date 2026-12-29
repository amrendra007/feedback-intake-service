// An injectable boundary: external model content remains unknown until validated.
export abstract class FeedbackExtractor {
  abstract extract(text: string): Promise<unknown>;
}

// Providers report their configured deadline as a dependency-specific error.
export class FeedbackExtractorTimeoutError extends Error {
  constructor() {
    super('AI provider timed out');
    this.name = 'FeedbackExtractorTimeoutError';
  }
}

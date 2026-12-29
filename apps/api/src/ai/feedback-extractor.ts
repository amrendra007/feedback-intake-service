// An injectable boundary: external model content remains unknown until validated.
export abstract class FeedbackExtractor {
  abstract extract(text: string): Promise<unknown>;
}

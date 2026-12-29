import { z } from 'zod';

export const MAX_FEEDBACK_LENGTH = 2000;

// The request boundary accepts freeform feedback only.
export const SubmitFeedbackSchema = z
  .object({
    text: z.string().trim().min(1).max(MAX_FEEDBACK_LENGTH),
  })
  .strict();

// External AI output is untrusted until it satisfies this contract.
export const FeedbackExtractionSchema = z
  .object({
    category: z.enum(['bug', 'feature_request', 'praise', 'other']),
    sentiment: z.enum(['positive', 'neutral', 'negative']),
    severity: z.enum(['low', 'medium', 'high']),
    summary: z.string().trim().min(1),
    suggestedAction: z.string().trim().min(1),
  })
  .strict();

// The application, not the AI, owns the record metadata.
export const FeedbackRecordSchema = FeedbackExtractionSchema.extend({
  id: z.string().uuid(),
  submittedAt: z.string().datetime(),
  status: z.enum(['new', 'triaged', 'resolved']),
});

export type SubmitFeedback = z.infer<typeof SubmitFeedbackSchema>;
export type FeedbackExtraction = z.infer<typeof FeedbackExtractionSchema>;
export type FeedbackRecord = z.infer<typeof FeedbackRecordSchema>;

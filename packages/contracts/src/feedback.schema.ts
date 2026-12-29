import { z } from 'zod';

export const MAX_FEEDBACK_LENGTH = 2000;

// The request boundary accepts freeform feedback only.
export const SubmitFeedbackSchema = z
  .object({
    text: z.string().trim().min(1).max(MAX_FEEDBACK_LENGTH),
  })
  .strict();

// A structural schema that can be sent to the model as strict JSON Schema.
export const FeedbackModelOutputSchema = z
  .object({
    category: z.enum(['bug', 'feature_request', 'praise', 'other']),
    sentiment: z.enum(['positive', 'neutral', 'negative']),
    severity: z.enum(['low', 'medium', 'high']),
    summary: z.string().min(1),
    suggestedAction: z.string().min(1),
  })
  .strict();

// The application owns normalization; JSON Schema cannot express string trimming.
export const FeedbackExtractionSchema = FeedbackModelOutputSchema.extend({
  summary: FeedbackModelOutputSchema.shape.summary.trim().min(1),
  suggestedAction: FeedbackModelOutputSchema.shape.suggestedAction.trim().min(1),
});

// The application, not the AI, owns the record metadata.
export const FeedbackRecordSchema = FeedbackExtractionSchema.extend({
  id: z.string().uuid(),
  submittedAt: z.string().datetime(),
  status: z.enum(['new', 'triaged', 'resolved']),
});

export type SubmitFeedback = z.infer<typeof SubmitFeedbackSchema>;
export type FeedbackExtraction = z.infer<typeof FeedbackExtractionSchema>;
export type FeedbackRecord = z.infer<typeof FeedbackRecordSchema>;

import {
  FeedbackRecordSchema,
  SubmitFeedbackSchema,
  type FeedbackRecord,
} from '@feedback/contracts';

function publicErrorMessage(body: unknown): string | undefined {
  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  ) {
    return body.message;
  }
  return undefined;
}

async function requestJson(
  path: string,
  options?: RequestInit,
): Promise<unknown> {
  let response: Response;

  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('Unable to connect to the feedback service. Please try again.');
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('The feedback service returned an unexpected response.');
  }

  if (!response.ok) {
    throw new Error(
      publicErrorMessage(body) ??
        'Unable to complete the request. Please try again.',
    );
  }

  return body;
}

export async function submitFeedback(text: string): Promise<FeedbackRecord> {
  const input = SubmitFeedbackSchema.parse({ text });
  const body = await requestJson('/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const result = FeedbackRecordSchema.safeParse(body);
  if (!result.success) throw new Error('The feedback service returned an invalid record.');
  return result.data;
}

export async function listFeedback(signal?: AbortSignal): Promise<FeedbackRecord[]> {
  const body = await requestJson('/feedback', { signal });
  const result = FeedbackRecordSchema.array().safeParse(body);
  if (!result.success) throw new Error('The feedback service returned invalid records.');
  return result.data;
}

export async function getFeedback(
  id: string,
  signal?: AbortSignal,
): Promise<FeedbackRecord> {
  const body = await requestJson(`/feedback/${encodeURIComponent(id)}`, { signal });
  const result = FeedbackRecordSchema.safeParse(body);
  if (!result.success) throw new Error('The feedback service returned an invalid record.');
  return result.data;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

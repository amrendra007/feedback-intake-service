import type { FeedbackRecord } from '@feedback/contracts';

export const categoryLabels: Record<FeedbackRecord['category'], string> = {
  bug: 'Bug',
  feature_request: 'Feature request',
  praise: 'Praise',
  other: 'Other',
};

export const categories = Object.keys(categoryLabels) as FeedbackRecord['category'][];

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatSubmittedAt(timestamp: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}

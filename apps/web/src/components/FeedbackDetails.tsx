import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import type { FeedbackRecord } from '@feedback/contracts';
import { errorMessage, getFeedback } from '../services/feedback-api';
import { capitalize, categoryLabels, formatSubmittedAt } from './feedback-labels';

export function FeedbackDetails({ id, onClose }: { id: string; onClose: () => void }) {
  const [record, setRecord] = useState<FeedbackRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void getFeedback(id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setRecord(result);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(error));
      });

    return () => controller.abort();
  }, [id]);

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="feedback-detail-title">
      <DialogTitle id="feedback-detail-title">Feedback details</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error">{error}</Alert>}
        {!record && !error && (
          <Stack direction="row" alignItems="center" gap={2}>
            <CircularProgress size={20} />
            <Typography>Loading details…</Typography>
          </Stack>
        )}
        {record && (
          <Stack component="dl" gap={1.5} sx={{ m: 0 }}>
            {[
              ['Summary', record.summary],
              ['Suggested action', record.suggestedAction],
              ['Category', categoryLabels[record.category]],
              ['Sentiment', capitalize(record.sentiment)],
              ['Severity', capitalize(record.severity)],
              ['Status', capitalize(record.status)],
              ['Submitted', formatSubmittedAt(record.submittedAt)],
              ['Record ID', record.id],
            ].map(([label, value]) => (
              <div key={label}>
                <Typography component="dt" variant="body2" color="text.secondary">
                  {label}
                </Typography>
                <Typography component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>
                  {value}
                </Typography>
              </div>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

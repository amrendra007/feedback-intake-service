import { useState, type FormEvent } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  MAX_FEEDBACK_LENGTH,
  SubmitFeedbackSchema,
  type FeedbackRecord,
} from '@feedback/contracts';
import { errorMessage, submitFeedback } from '../services/feedback-api';

interface FeedbackFormProps {
  disabled: boolean;
  onCreated: (record: FeedbackRecord) => void;
  onSubmittingChange: (pending: boolean) => void;
}

export function FeedbackForm({
  disabled,
  onCreated,
  onSubmittingChange,
}: FeedbackFormProps) {
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || disabled) return;

    setError(null);
    setSuccess(false);
    const input = SubmitFeedbackSchema.safeParse({ text });

    if (!input.success) {
      setError(`Enter feedback between 1 and ${MAX_FEEDBACK_LENGTH} characters.`);
      return;
    }

    setPending(true);
    onSubmittingChange(true);
    try {
      const record = await submitFeedback(input.data.text);
      onCreated(record);
      setText('');
      setSuccess(true);
    } catch (error: unknown) {
      // Retain the original text, so the user can correct or retry it.
      setError(errorMessage(error));
    } finally {
      setPending(false);
      onSubmittingChange(false);
    }
  }

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack component="form" onSubmit={handleSubmit} gap={2} noValidate>
        <Typography component="h2" variant="h6" fontWeight={600}>
          Submit feedback
        </Typography>
        <TextField
          label="Feedback"
          placeholder="Describe your experience with the product..."
          multiline
          minRows={3}
          fullWidth
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
            setSuccess(false);
          }}
          disabled={pending}
          slotProps={{ htmlInput: { maxLength: MAX_FEEDBACK_LENGTH } }}
          helperText={`${text.length} / ${MAX_FEEDBACK_LENGTH}`}
        />
        {error && <Alert severity="error">{error}</Alert>}
        {success && <Alert severity="success">Feedback processed and saved.</Alert>}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="submit" variant="contained" disabled={disabled || pending}>
            {pending && <CircularProgress size={16} sx={{ mr: 1 }} />}
            {pending ? 'Processing feedback…' : 'Submit feedback'}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}

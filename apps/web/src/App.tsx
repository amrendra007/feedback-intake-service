import { useEffect, useState } from 'react';
import { Container, CssBaseline, Stack, Typography } from '@mui/material';
import type { FeedbackRecord } from '@feedback/contracts';
import { CategorySummary } from './components/CategorySummary';
import { FeedbackDetails } from './components/FeedbackDetails';
import { FeedbackForm } from './components/FeedbackForm';
import { FeedbackTable } from './components/FeedbackTable';
import { errorMessage, listFeedback } from './services/feedback-api';

function newestFirst(records: FeedbackRecord[]): FeedbackRecord[] {
  return [...records].sort(
    (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt),
  );
}

export function App() {
  const [records, setRecords] = useState<FeedbackRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setListError(null);

    void listFeedback(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setRecords(newestFirst(result));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setListError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [refreshVersion]);

  function handleCreated(record: FeedbackRecord) {
    setRecords((previous) =>
      newestFirst([record, ...previous.filter((item) => item.id !== record.id)]),
    );
  }

  function handleRefresh() {
    setLoading(true);
    setRefreshVersion((version) => version + 1);
  }

  return (
    <>
      <CssBaseline />
      <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 5 } }}>
        <Stack gap={3}>
          <Typography variant="h4" component="h1" fontWeight={650}>
            Feedback Intake
          </Typography>
          <FeedbackForm
            disabled={loading}
            onCreated={handleCreated}
            onSubmittingChange={setSubmitting}
          />
          <CategorySummary records={records} />
          <FeedbackTable
            records={records}
            loading={loading}
            error={listError}
            submitting={submitting}
            onRefresh={handleRefresh}
            onSelect={setSelectedId}
          />
        </Stack>
      </Container>
      {selectedId && (
        <FeedbackDetails
          key={selectedId}
          id={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  );
}

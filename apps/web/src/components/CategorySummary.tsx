import { Box, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import type { FeedbackRecord } from '@feedback/contracts';
import { categories, categoryLabels } from './feedback-labels';

export function CategorySummary({ records }: { records: FeedbackRecord[] }) {
  const counts: Record<FeedbackRecord['category'], number> = {
    bug: 0,
    feature_request: 0,
    praise: 0,
    other: 0,
  };

  for (const record of records) counts[record.category]++;

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack
        direction="row"
        alignItems="baseline"
        justifyContent="space-between"
        gap={2}
        sx={{ mb: 2 }}
      >
        <Typography component="h2" variant="h6" fontWeight={600}>
          Feedback by category
        </Typography>
        <Typography color="text.secondary">
          Total: <strong>{records.length}</strong>
        </Typography>
      </Stack>
      <Stack gap={1.6}>
        {categories.map((category) => (
          <Box key={category}>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.7 }}>
              <Typography variant="body2">{categoryLabels[category]}</Typography>
              <Typography variant="body2" fontWeight={600}>
                {counts[category]}
              </Typography>
            </Stack>
            <LinearProgress
              aria-label={`${categoryLabels[category]} share of feedback`}
              variant="determinate"
              value={records.length ? (counts[category] / records.length) * 100 : 0}
              sx={{ height: 7, borderRadius: 4 }}
            />
          </Box>
        ))}
      </Stack>
    </Paper>
  );
}

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import type { FeedbackRecord } from '@feedback/contracts';
import { capitalize, categoryLabels, formatSubmittedAt } from './feedback-labels';

interface FeedbackTableProps {
  records: FeedbackRecord[];
  loading: boolean;
  error: string | null;
  submitting: boolean;
  onRefresh: () => void;
  onSelect: (id: string) => void;
}

export function FeedbackTable({
  records,
  loading,
  error,
  submitting,
  onRefresh,
  onSelect,
}: FeedbackTableProps) {
  return (
    <Paper variant="outlined">
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={2}
        sx={{ px: { xs: 2, sm: 3 }, py: 2 }}
      >
        <Typography component="h2" variant="h6" fontWeight={600}>
          Feedback records
        </Typography>
        <Button size="small" onClick={onRefresh} disabled={loading || submitting}>
          Refresh
        </Button>
      </Stack>
      {error && <Alert severity="error" sx={{ mx: 2, mb: 2 }}>{error}</Alert>}
      {loading && (
        <Box sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
          <CircularProgress size={20} />
          <Typography color="text.secondary">Loading feedback…</Typography>
        </Box>
      )}
      {!loading && !error && records.length === 0 && (
        <Typography color="text.secondary" sx={{ px: 3, pb: 3 }}>
          No feedback yet. Submit your first feedback above.
        </Typography>
      )}
      {records.length > 0 && (
        <TableContainer>
          <Table aria-label="Feedback records" size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell>Summary</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Sentiment</TableCell>
                <TableCell>Severity</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Submitted</TableCell>
                <TableCell align="right">Details</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((record) => (
                <TableRow hover key={record.id}>
                  <TableCell sx={{ minWidth: 200, maxWidth: 340, overflowWrap: 'anywhere' }}>
                    {record.summary}
                  </TableCell>
                  <TableCell>{categoryLabels[record.category]}</TableCell>
                  <TableCell>{capitalize(record.sentiment)}</TableCell>
                  <TableCell>
                    <Chip
                      label={capitalize(record.severity)}
                      color={record.severity === 'high' ? 'error' : record.severity === 'medium' ? 'warning' : 'default'}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{capitalize(record.status)}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatSubmittedAt(record.submittedAt)}</TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => onSelect(record.id)}>
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}

import { useCallback, useEffect, useState, type ReactElement } from "react";
import {
  Alert,
  AlertTitle,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  ListingTable,
  PageContent,
  PageTitle,
  Stack,
  Typography,
} from "@wso2/oxygen-ui";
import { FileText } from "@wso2/oxygen-ui-icons-react";
import { notesApi } from "../api";
import type { components } from "../generated/notes-api";

type Note = components["schemas"]["Note"];

const PAGE_SIZE = 100;

function formatWritten(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function AllNotesPage(): ReactElement {
  const [notes, setNotes] = useState<Note[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const { data } = await notesApi.GET("/notes", {
        params: { query: { limit: PAGE_SIZE, offset: 0 } },
      });
      if (!data) {
        setLoadError(true);
      } else {
        // The API answers newest first; sort again so the order never depends on it.
        setNotes(data.data.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
        setTotal(data.count);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PageContent>
      <PageTitle>
        <PageTitle.Header>All notes</PageTitle.Header>
      </PageTitle>

      <Stack spacing={3}>
        {loadError ? (
          <Alert severity="error">
            <AlertTitle>Notes could not be loaded</AlertTitle>
            Try again in a moment.
          </Alert>
        ) : null}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="overline">Notes</Typography>
                  <FileText size={16} />
                </Stack>
                <Typography variant="h4">{loading ? "…" : total}</Typography>
                <Typography variant="caption" color="text.secondary">
                  from every member
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="h6">Every member&apos;s notes</Typography>
            <Chip size="small" label={total} />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Newest first. Read-only.
          </Typography>
          {loading ? (
            <Stack alignItems="center" sx={{ p: 4 }}>
              <CircularProgress size={24} aria-label="Loading notes" />
            </Stack>
          ) : (
            <ListingTable.Container>
              <ListingTable>
                <ListingTable.Head>
                  <ListingTable.Row>
                    <ListingTable.Cell>Note</ListingTable.Cell>
                    <ListingTable.Cell>Author</ListingTable.Cell>
                    <ListingTable.Cell>Written</ListingTable.Cell>
                  </ListingTable.Row>
                </ListingTable.Head>
                <ListingTable.Body>
                  {notes.length === 0 ? (
                    <ListingTable.Row>
                      <ListingTable.Cell colSpan={3}>
                        <ListingTable.EmptyState
                          title="No notes yet"
                          description="Notes written by members appear here."
                        />
                      </ListingTable.Cell>
                    </ListingTable.Row>
                  ) : (
                    notes.map((n) => (
                      <ListingTable.Row key={n.id}>
                        <ListingTable.Cell sx={{ whiteSpace: "pre-wrap" }}>{n.body}</ListingTable.Cell>
                        <ListingTable.Cell>{n.authorName}</ListingTable.Cell>
                        <ListingTable.Cell sx={{ whiteSpace: "nowrap" }}>
                          {formatWritten(n.createdAt)}
                        </ListingTable.Cell>
                      </ListingTable.Row>
                    ))
                  )}
                </ListingTable.Body>
              </ListingTable>
            </ListingTable.Container>
          )}
        </Stack>
      </Stack>
    </PageContent>
  );
}

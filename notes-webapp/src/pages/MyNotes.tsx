import { useCallback, useEffect, useState, type FormEvent, type ReactElement } from "react";
import {
  Alert,
  AlertTitle,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Form,
  Grid,
  ListingTable,
  PageContent,
  PageTitle,
  Stack,
  TextField,
  Typography,
} from "@wso2/oxygen-ui";
import { FileText } from "@wso2/oxygen-ui-icons-react";
import { notesApi } from "../api";
import { Can } from "../authz/gates";
import type { components } from "../generated/notes-api";

type Note = components["schemas"]["Note"];

const PAGE_SIZE = 100;

function formatWritten(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function MyNotesPage(): ReactElement {
  const [notes, setNotes] = useState<Note[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [body, setBody] = useState("");
  const [issue, setIssue] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const { data } = await notesApi.GET("/me/notes", {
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

  async function save(event: FormEvent): Promise<void> {
    event.preventDefault();
    setSaveError(null);
    if (!body.trim()) {
      setIssue("A note cannot be empty");
      return;
    }
    setIssue(null);
    setSaving(true);
    try {
      const { error, response } = await notesApi.POST("/me/notes", { body: { body } });
      if (response.status === 400) {
        setIssue(error?.message ?? "A note cannot be empty");
        return;
      }
      if (error) {
        setSaveError("Your note could not be saved. Try again in a moment.");
        return;
      }
      setBody("");
      await load();
    } catch {
      setSaveError("Your note could not be saved. Try again in a moment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContent>
      <PageTitle>
        <PageTitle.Header>My notes</PageTitle.Header>
      </PageTitle>

      <Stack spacing={3}>
        {loadError ? (
          <Alert severity="error">
            <AlertTitle>Your notes could not be loaded</AlertTitle>
            Try again in a moment. Notes you wrote are not lost.
          </Alert>
        ) : null}

        <Card variant="outlined">
          <CardContent>
            <form onSubmit={(e) => void save(e)} noValidate>
              <Form.Stack spacing={2}>
                <Stack>
                  <Typography variant="h6">New note</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Plain text. A saved note cannot be edited or deleted.
                  </Typography>
                </Stack>
                {issue ? (
                  <Alert severity="error">Write something before saving</Alert>
                ) : null}
                {saveError ? <Alert severity="error">{saveError}</Alert> : null}
                <TextField
                  label="Note"
                  multiline
                  minRows={3}
                  required
                  fullWidth
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  error={issue !== null}
                  helperText={issue ?? undefined}
                />
                <Stack direction="row" justifyContent="flex-end" spacing={2}>
                  <Can op="POST /me/notes">
                    <Button type="submit" variant="contained" disabled={saving}>
                      Save note
                    </Button>
                  </Can>
                </Stack>
              </Form.Stack>
            </form>
          </CardContent>
        </Card>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="overline">Your notes</Typography>
                  <FileText size={16} />
                </Stack>
                <Typography variant="h4">{loading ? "…" : total}</Typography>
                <Typography variant="caption" color="text.secondary">
                  written by you
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Stack spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography variant="h6">Your notes</Typography>
            <Chip size="small" label={total} />
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Newest first. Only you can see these, along with admins.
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
                    <ListingTable.Cell>Written</ListingTable.Cell>
                  </ListingTable.Row>
                </ListingTable.Head>
                <ListingTable.Body>
                  {notes.length === 0 ? (
                    <ListingTable.Row>
                      <ListingTable.Cell colSpan={2}>
                        <ListingTable.EmptyState
                          title="No notes yet"
                          description="Write your first note above."
                        />
                      </ListingTable.Cell>
                    </ListingTable.Row>
                  ) : (
                    notes.map((n) => (
                      <ListingTable.Row key={n.id}>
                        <ListingTable.Cell sx={{ whiteSpace: "pre-wrap" }}>{n.body}</ListingTable.Cell>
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

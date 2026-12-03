import { type ReactNode } from "react";
import {
  Alert, AppShell, Button, EmptyState, Field, Form, Heading, Screen, Section, Stat, StatGroup, Table,
  Detail, ValidationSummary, defineApp, useCollection, useDisplayState, useRole, useToday,
} from "@wso2/prototype-kit";

interface Note { id: string; body: string; author: string; createdAt: string }

const notes: Note[] = [
  { id: "note.1", body: "Retro action: move the Thursday standup to 9:30 so the Colombo team can join.", author: "Maya Fernando", createdAt: "2026-01-14 16:20" },
  { id: "note.2", body: "Vendor call went well. Quote arrives Monday; Ravi to compare against the current supplier.", author: "Ravi Perera", createdAt: "2026-01-14 11:05" },
  { id: "note.3", body: "Ideas for the offsite: boat trip, cooking class, or a day of hiking near Ella.", author: "Maya Fernando", createdAt: "2026-01-13 15:40" },
  { id: "note.4", body: "Reminder: renew the office internet contract before the end of the month.", author: "Ana Silva", createdAt: "2026-01-12 09:15" },
];

const ME = "Maya Fernando";

function Shell({ children }: { children: ReactNode }) {
  const role = useRole();
  const user = role === "Admin"
    ? { name: "Ana Silva", email: "ana@acme.example" }
    : { name: ME, email: "maya@acme.example" };
  return (
    <AppShell
      id="shell"
      user={user}
      nav={[
        { id: "nav.my-notes", label: "My notes", to: "screen.my-notes" },
        { id: "nav.all-notes", label: "All notes", to: "screen.all-notes" },
      ]}
      account="screen.account"
      signOut="screen.signed-out"
    >
      {children}
    </AppShell>
  );
}

const newestFirst = (a: Note, b: Note) => (a.createdAt < b.createdAt ? 1 : -1);

function MyNotes() {
  const state = useDisplayState();
  const today = useToday();
  const all = useCollection<Note>("notes");
  const mine = state === "state.empty" ? [] : all.items.filter((n) => n.author === ME).slice().sort(newestFirst);
  const refused = state === "state.validation-error";
  return (
    <Shell>
      <Heading id="heading.my-notes" text="My notes" />
      {state === "state.failed" && (
        <Alert id="alert.load-failed" tone="error" title="Your notes could not be loaded" text="Try again in a moment. Notes you wrote are not lost." />
      )}
      <Section id="section.new-note" title="New note" subtitle="Plain text. A saved note cannot be edited or deleted.">
        <Form
          id="form.new-note"
          onSubmit={(values) => {
            const body = (values.body ?? "").trim();
            if (body) all.create({ body, author: ME, createdAt: `${today} 09:00` });
          }}
          actions={<Button id="btn.save-note" label="Save note" emphasis="primary" submit />}
        >
          {refused && <ValidationSummary id="summary.new-note" issues={["Write something before saving"]} />}
          <Field
            id="field.body"
            name="body"
            label="Note"
            type="textarea"
            required
            error={refused ? "A note cannot be empty" : undefined}
          />
        </Form>
      </Section>
      <StatGroup>
        <Stat id="stat.mine" label="Your notes" value={String(mine.length)} hint="written by you" icon="FileText" />
      </StatGroup>
      <Section id="section.my-notes" title="Your notes" count={mine.length} subtitle="Newest first. Only you can see these, along with admins.">
        <Table
          id="table.my-notes"
          columns={["Note", "Written"]}
          rows={mine.map((n) => ({ id: `note.${n.id}`, cells: [n.body, n.createdAt] }))}
          empty={<EmptyState id="empty.my-notes" title="No notes yet" text="Write your first note above." />}
        />
      </Section>
    </Shell>
  );
}

function AllNotes() {
  const state = useDisplayState();
  const all = useCollection<Note>("notes");
  const items = state === "state.empty" ? [] : all.items.slice().sort(newestFirst);
  return (
    <Shell>
      <Heading id="heading.all-notes" text="All notes" />
      {state === "state.failed" && (
        <Alert id="alert.all-failed" tone="error" title="Notes could not be loaded" text="Try again in a moment." />
      )}
      <StatGroup>
        <Stat id="stat.total" label="Notes" value={String(items.length)} hint="from every member" icon="FileText" />
      </StatGroup>
      <Section id="section.all-notes" title="Every member's notes" count={items.length} subtitle="Newest first. Read-only.">
        <Table
          id="table.all-notes"
          columns={["Note", "Author", "Written"]}
          rows={items.map((n) => ({ id: `note.${n.id}`, cells: [n.body, n.author, n.createdAt] }))}
          empty={<EmptyState id="empty.all-notes" title="No notes yet" text="Notes written by members appear here." />}
        />
      </Section>
    </Shell>
  );
}

function Account() {
  const role = useRole();
  const name = role === "Admin" ? "Ana Silva" : ME;
  return (
    <Shell>
      <Heading id="heading.account" text="Account" />
      <Detail id="detail.account" fields={[{ label: "Name", value: name }, { label: "Role", value: role }]} />
    </Shell>
  );
}

function SignedOut() {
  const role = useRole();
  return (
    <Screen>
      <Heading id="heading.signed-out" text="You are signed out" />
      <Button id="btn.sign-in" label="Sign in" emphasis="primary" to={role === "Admin" ? "screen.all-notes" : "screen.my-notes"} />
    </Screen>
  );
}

export default defineApp({
  screens: {
    "screen.my-notes": MyNotes,
    "screen.all-notes": AllNotes,
    "screen.account": Account,
    "screen.signed-out": SignedOut,
  },
  data: { notes },
});

import { http, HttpResponse } from "msw";
import type { components } from "../src/generated/notes-api";

type Note = components["schemas"]["Note"];

// The caller this mock speaks for, shaped like the gateway assertion.
export const mockCaller = {
  userId: "01a0ab00-0000-7000-8000-000000000001",
  name: "Maya Fernando",
};

// State lives in the PAGE: a full page load re-runs this module and restores
// the seed. Only in-app navigation carries a change forward. Seed rows come
// from the prototype's records, mapped onto the Note schema.
let notes: Note[] = [
  { id: "1", body: "Retro action: move the Thursday standup to 9:30 so the Colombo team can join.", authorId: mockCaller.userId, authorName: mockCaller.name, createdAt: "2026-01-14T16:20:00Z" },
  { id: "2", body: "Vendor call went well. Quote arrives Monday; Ravi to compare against the current supplier.", authorId: "other-ravi", authorName: "Ravi Perera", createdAt: "2026-01-14T11:05:00Z" },
  { id: "3", body: "Ideas for the offsite: boat trip, cooking class, or a day of hiking near Ella.", authorId: mockCaller.userId, authorName: mockCaller.name, createdAt: "2026-01-13T15:40:00Z" },
  { id: "4", body: "Reminder: renew the office internet contract before the end of the month.", authorId: "other-ana", authorName: "Ana Silva", createdAt: "2026-01-12T09:15:00Z" },
];

const newestFirst = (a: Note, b: Note) => (a.createdAt < b.createdAt ? 1 : -1);

function page(rows: Note[], url: string) {
  const q = new URL(url).searchParams;
  const limit = Number(q.get("limit") ?? 20);
  const offset = Number(q.get("offset") ?? 0);
  const sorted = rows.slice().sort(newestFirst);
  return HttpResponse.json({
    count: sorted.length,
    next: null,
    previous: null,
    data: sorted.slice(offset, offset + limit),
  });
}

// Scope checks are mock/authz/gateway.ts's job, not the handlers'.
export const handlers = [
  http.get("/api/me/notes", ({ request }) =>
    page(notes.filter((n) => n.authorId === mockCaller.userId), request.url),
  ),
  http.post("/api/me/notes", async ({ request }) => {
    const input = (await request.json()) as { body?: string };
    if (!input?.body?.trim()) {
      return HttpResponse.json({ code: 400, message: "The note body is empty" }, { status: 400 });
    }
    const created: Note = {
      id: String(notes.length + 1),
      body: input.body,
      authorId: mockCaller.userId,
      authorName: mockCaller.name,
      createdAt: new Date().toISOString(),
    };
    notes = [...notes, created];
    return HttpResponse.json(created, { status: 201 });
  }),
  http.get("/api/notes", ({ request }) => page(notes, request.url)),
];

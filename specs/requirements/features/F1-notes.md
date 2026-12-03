# Notes

## Purpose

Members create notes and read their own notes.

## User Stories

- F1.1 As a member, I create a note by writing its text and saving it.
- F1.2 As a member, I see all my own notes in one list, newest first, with each note's full text shown inline.
- F1.3 As a member, I never see another member's notes.

## Decisions

- A note is its body only: no title, tags or other fields.
- Notes are plain text; no formatting.
- A note records who wrote it and when.
- Notes cannot be edited or deleted once saved.

## Out of Scope

- Titles, tags and rich-text formatting.
- Editing, deleting and sharing notes.


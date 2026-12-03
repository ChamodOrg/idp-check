# Team Notes

## Problem Statement

A small team has no shared, simple place to keep notes where each person's notes stay their own but an administrator can still see everything when needed.

## Solution

A small web app where team members sign in and write notes, backed by a service that stores them. Members see their own notes; admins can read every note.

## Actors

- Member: signs in, creates notes and reads their own notes.
- Admin: signs in and can read every note from every member.

## Features

- F1 [Notes](features/F1-notes.md)
- F2 [Admin note review](features/F2-admin-note-review.md)

## Product-wide

See [Product-wide](product-wide.md).

## Out of Scope

- More than one web app or one service.
- Editing, deleting or sharing notes. *assumed*

## Open Questions

1. Should an admin also be able to create their own notes? (assumed yes)
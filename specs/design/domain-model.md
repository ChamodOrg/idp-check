# Domain model

Team Notes stores one kind of record: a note, written by a signed-in member. Users are identified by the sign-in provider; the service keeps only the author's id and display name on each note.

```mermaid
erDiagram
    USER ||--o{ NOTE : writes
    USER {
        string id "subject from sign-in"
        string name
        string role "Member or Admin"
    }
    NOTE {
        string id
        string body "plain text"
        string authorId
        string authorName
        datetime createdAt
    }
```

A note is immutable once saved. `authorName` is copied from the signed-in caller when the note is created, so the admin list can show the author without a separate user store.
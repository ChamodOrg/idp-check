# Technical decisions

- \[architecture\] One Postgres database owned by notes-api stores notes. *assumed* (all)
- \[data-model\] The author's display name is copied onto each note at creation. *assumed* (F1, F2)
- \[security\] Roles are bound to two new groups, Notes Members and Notes Admins, because the directory could not be listed. *assumed* (all)
- \[security\] An Admin holds only the read-all handle and so reaches the list through /notes, not /me/notes. *assumed* (F2)
- \[notes-api\] Lists return 50 notes per page, newest first. *assumed* (F1, F2)
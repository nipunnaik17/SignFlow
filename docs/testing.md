# Testing

## Automated (Jest + Supertest + in-memory MongoDB)
`cd server && npm test`  covers 17 scenarios: auth, protected routes, upload validation, role/assignment checks, approve/reject, history, locked documents, search/filter.

## Manual checklist
- [ ] Employee can register and log in
- [ ] Employee can submit a PDF
- [ ] Employee can view their submitted documents
- [ ] Manager sees assigned pending requests
- [ ] Manager can approve
- [ ] Manager can reject with a comment
- [ ] Employee cannot approve own document (API returns 403)
- [ ] Protected APIs return 401 without a token
- [ ] Non-PDF / >5 MB files are rejected
- [ ] History is recorded
- [ ] Approved documents cannot be edited or deleted

## Known limitations
- Users choose their own role at registration (a real system would use admin-assigned roles).
- Single-level approval only; no email notifications.
- Files stored on local disk, so a host with an ephemeral filesystem needs cloud storage.
- JWT is kept in localStorage (simple, but exposed to XSS).

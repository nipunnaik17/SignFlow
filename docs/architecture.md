# Architecture

React (Vite) client  --HTTP/JSON + JWT-->  Express REST API  --Mongoose-->  MongoDB
                                                |
                                       server/uploads (PDF files; only paths stored in MongoDB)

* **models/** – Mongoose schemas (User, Document, ApprovalHistory)
* **middleware/** – JWT auth, role check, multer upload (PDF only, 5 MB), central error handler
* **controllers/** – business rules (who may submit / edit / approve)
* **routes/** – thin route definitions
* PDFs are served through an authenticated endpoint (`GET /api/documents/:id/file`), not a public static folder.

## Permission rules (enforced in the backend)
| Rule | Where |
|---|---|
| Only logged-in users reach `/api/documents` | `protect` middleware |
| Only managers can approve/reject | `authorize('manager')` |
| Only the assigned approver can review | `decide()` in documentController |
| Nobody reviews their own document | `decide()` |
| Only drafts can be edited/deleted/submitted | update / delete / submit handlers |
| Reject requires a comment | `decide()` |

<div align="center">

# FlowSign
### Smart Document Approval System

*Replace scattered email and WhatsApp approvals with one centralized, auditable workflow.*

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-Backend-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Tests](https://img.shields.io/badge/Tests-17%20Automated-2EA44F?style=for-the-badge&logo=jest&logoColor=white)](./server/tests/workflow.test.js)

[Features](#2-features-and-functionality) • [Tech Stack](#3-technologies-used) • [Architecture](#4-application-architecture) • [Setup](#5-setup-and-installation-instructions) • [Run](#6-instructions-to-run-the-application) • [Screenshots](#7-screenshots-or-demonstration) • [CodeZero Experience](#8-ai-development-experience--codezero)

</div>

---

## 1. Project Name and Description

**FlowSign** is a full-stack smart document approval system built to replace scattered email and WhatsApp sign-offs. It provides a single centralized workflow where employees upload PDF documents, save drafts, and submit them to designated managers, who can approve or reject them with comments while maintaining a complete audit trail of every action.

- **GitHub Repository:** [github.com/nipunnaik17/flowsign](https://github.com/nipunnaik17/flowsign)
- **Live Demo / Video:** *Add your demo video or deployed URL here.*

---

## 2. Features and Functionality

| Category | Key Capabilities |
| :--- | :--- |
| **Authentication & Roles** | Register and log in using JWT authentication with `bcryptjs` password hashing for **employee** and **manager** roles. |
| **Document Lifecycle** | Full workflow: `draft` → `pending` → `approved` / `rejected`. Drafts can be edited, deleted, or submitted to a chosen manager. |
| **Manager Review Panel** | Assigned managers can approve or reject pending documents with comments (**comment required for rejection**). |
| **Backend-Enforced Permissions** | Employees receive `403` when trying to approve/reject; only the assigned manager can review; users cannot review their own documents; only drafts can be edited, deleted, or submitted. |
| **Secure PDF Uploads** | Accepts PDF files under **5 MB** via Multer, served exclusively through a JWT-authenticated endpoint. |
| **Approval History & Audit Log** | Chronological activity log per document tracking every action, actor, role, comment, and timestamp. |
| **Dashboard & Filters** | Live status counters, search by title, status filter, and date-range filtering. |
| **Validation & Error Handling** | Dual-layer validation (React frontend + Express backend) with centralized async error handling. |
| **Modern 3D UI** | Elevated card surfaces, frosted sticky navigation, tactile buttons, recessed form inputs, and accessible focus states. |

---

## 3. Technologies Used

- **Frontend:** React 18, Vite, React Router, Axios, custom CSS
- **Backend:** Node.js (18+), Express.js
- **Database:** MongoDB, Mongoose
- **Authentication & Uploads:** JSON Web Tokens (JWT), bcryptjs, Multer
- **Testing:** Jest, Supertest, In-Memory MongoDB

---

## 4. Application Architecture

FlowSign follows a decoupled **Client–Server MVC Architecture**.

See [`docs/architecture.md`](docs/architecture.md) for full details.

```text
FlowSign/
│
├── client/                      # React 18 + Vite Frontend
│   └── src/
│       ├── components/          # Navbar, ProtectedRoute, StatusBadge
│       ├── context/             # AuthContext (JWT state & session)
│       ├── pages/               # Login, Register, Dashboard, DocumentForm, DocumentDetail
│       ├── services/            # api.js (Axios instance)
│       └── styles.css           # Layered 3D UI styling
│
├── server/                      # Express + MongoDB Backend
│   ├── config/                  # db.js (MongoDB connection)
│   ├── controllers/             # authController.js, documentController.js
│   ├── middleware/              # auth.js, upload.js, error.js
│   ├── models/                  # User.js, Document.js, ApprovalHistory.js
│   ├── routes/                  # auth.js, users.js, documents.js
│   ├── tests/                   # workflow.test.js (17 automated tests)
│   ├── uploads/                 # Stored PDF uploads
│   └── utils/                   # AppError.js, asyncHandler.js
│
└── docs/                        # architecture.md, testing.md, screenshots
```

### API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register`, `/api/auth/login` | Register and authenticate users |
| `GET` | `/api/users/managers` | List available manager approvers |
| `GET` / `POST` | `/api/documents` | List (search/filter) or create documents |
| `GET` | `/api/documents/stats` | Retrieve status counts for dashboard |
| `GET` / `PUT` / `DELETE` | `/api/documents/:id` | View, edit draft, or delete draft |
| `PATCH` | `/api/documents/:id/submit` | Submit a draft for approval |
| `PATCH` | `/api/documents/:id/approve`, `/reject` | Approve or reject a pending document |
| `GET` | `/api/documents/:id/history`, `/file` | Fetch approval history or stream PDF |

---

## 5. Setup and Installation Instructions

### Prerequisites

- **Node.js 18+** ([Download Node.js](https://nodejs.org/))
- **MongoDB Community Server** running locally, or a free **MongoDB Atlas** cluster URI.

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/nipunnaik17/flowsign.git

cd flowsign

# 2. Install backend dependencies
cd server
npm install

# Configure environment variables
cp .env.example .env

# Update MONGO_URI and JWT_SECRET in the .env file.

# 3. Install frontend dependencies
cd ../client
npm install
```

---

## 6. Instructions to Run the Application

Open two terminals inside the `flowsign` root folder.

| Service | Terminal Command | Local URL |
| :--- | :--- | :--- |
| **Backend API** | `cd server && npm run dev` | `http://localhost:5000` |
| **Frontend App** | `cd client && npm run dev` | `http://localhost:5173` |
| **Automated Tests** | `cd server && npm test` | Runs 17 Jest + Supertest workflow tests |

> **Note:** The first run of `npm test` downloads a temporary in-memory MongoDB binary, so it requires an internet connection and may take a minute.

### Quick End-to-End Test Flow

1. Register a **manager** account (e.g., Priya) and log out.
2. Register an **employee** account (e.g., Rahul).
3. As Rahul, open **New Document**, add a title, select Priya as the approver, attach a PDF under 5 MB, and click **Submit for Approval**.
4. Log in as Priya to view the pending document on the dashboard, then approve it or reject it with a comment.
5. Log back in as Rahul to see the updated status and activity history.

---

## 7. Screenshots or Demonstration

### Application Screenshots

| Login Page | New Document Form (Employee) |
| :---: | :---: |
| ![Login Page](docs/Screenshot%202026-12-18%20214510.png) | ![New Document Form](docs/Screenshot%202026-12-18%20214717.png) |

| Manager Dashboard | Document Review Panel (Manager) |
| :---: | :---: |
| ![Manager Dashboard](docs/Screenshot%202026-12-18%20215149.png) | ![Document Review Panel](docs/Screenshot%202026-12-18%20215203.png) |

### Approved Document & Activity Log

<div align="center">

![Approved Document and Activity Log](docs/Screenshot%202026-12-18%20215210.png)

</div>

---

## 8. AI Development Experience – CodeZero

During development, I used the **CodeZero (Code0)** VS Code extension connected via OpenRouter in **Planned (read-only / read-write)** mode.

Using a plan-first workflow kept every suggestion scoped and transparent. CodeZero analyzed the repository structure, traced authorization logic, and proposed minimal feature plans before any files were edited.

This approach allowed me to verify suggestions directly against the codebase and automated tests while maintaining control over implementation decisions.

---

## 9. Specific Tasks Using CodeZero During Development

| # | Task | Prompt Used | How CodeZero Helped | What I Verified Myself | Outcome |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Architecture & Feature Planning (`audit-log` endpoint)** | `Plan how to add a GET /api/documents/:id/audit-log endpoint that returns the approval history for a document with proper auth checks.` | Produced a read/write plan reusing `ApprovalHistory`, `protect` middleware, and `loadAccessible` auth check by adding `router.get('/:id/audit-log', c.auditLog)` in `server/routes/documents.js` and an `auditLog` controller method. | Checked the plan against `getHistory` and confirmed no schema changes were needed; identified manual verification requirements (`200` permitted, `403`/`404` unauthorized). | Clear, minimal implementation plan aligned with existing routes and models. |
| **2** | **Controller Logic Explanation (`decide()`)** | `Explain how decide() in server/controllers/documentController.js enforces permissions and why it checks owner, approver, and status separately.` | Performed read-only analysis locating `decide()` and its helpers to explain the authorization check order. | Confirmed read-only scope and traced each condition inside `documentController.js`. | Improved understanding of permission enforcement for walkthroughs and debugging. |
| **3** | **Security & Upload Middleware Review** | `Review server/middleware/auth.js and server/middleware/upload.js for any security gaps or edge cases, especially around JWT verification and PDF uploads.` | *Add a brief summary of the actual CodeZero output.* | *Mention the security checks you manually inspected.* | *Add the verified findings.* |
| **4** | **Test Coverage Audit** | `Review server/tests/workflow.test.js and list any edge cases in the document approval workflow that are not currently tested.` | *Add a brief summary of the actual CodeZero output.* | *Mention the tests you ran and reviewed.* | *Add the verified findings.* |
| **5** | **Frontend Validation Check** | `Check client/src/pages/DocumentForm.jsx and client/src/pages/DocumentDetail.jsx to verify whether frontend validation matches the backend rules.` | *Add a brief summary of the actual CodeZero output.* | *Mention the form validation rules you manually tested.* | *Add the verified findings.* |

---

## Known Limitations

See [`docs/testing.md`](docs/testing.md) for full details.

The primary limitation is that users can select their own role (`employee` or `manager`) during registration for assessment convenience. In a production environment, role assignment should be controlled by an administrator to prevent privilege escalation.

---

<div align="center">

**Built with React, Node.js, Express & MongoDB**

*FlowSign – Making document approvals simpler, faster, and more transparent.*

</div>
# Quotation Document Extraction — Project Plan

## Top-Level Overview

Build a full-stack AI-powered quotation extraction system with three components:

1. **React + Carbon Design System Dashboard** — IBM-styled frontend that displays all past uploaded quotations, supports manual entry, row-level View detail (side panel) and Delete actions.
2. **Python FastAPI Backend** — REST API that stores and serves quotation records in SQLite. Designed for container deployment (IBM Code Engine) with environment-based config.
3. **WatsonX Orchestrate AI Agent Integration** — The WXO agent receives a document URL, extracts structured quotation fields, then calls the backend `/quotations` POST endpoint as a tool to persist the record.

**Not in scope now (future step):** embedding a WXO iframe/link page inside the dashboard for a unified upload experience.

**Tech stack:**
- Frontend: React 18, Carbon Design System (`@carbon/react`), IBM Plex font
- Backend: Python 3.11, FastAPI, SQLAlchemy (SQLite), Uvicorn
- AI Integration: WatsonX Orchestrate (external platform) → HTTP tool call to backend
- Auth: None for local dev (placeholder header `X-API-Key` wired but not enforced, ready for Code Engine)

---

## Architecture Overview

```
[WatsonX Orchestrate Agent]
        │  POST /quotations  (HTTP Tool)
        ▼
[FastAPI Backend  :8000]
   ├─ POST /quotations        ← receive extracted data from WXO agent
   ├─ GET  /quotations        ← list all quotations
   ├─ GET  /quotations/{id}   ← single record
   └─ DELETE /quotations/{id} ← delete record
        │
   [SQLite DB  quotations.db]
        ▲
[React Dashboard  :3000]
   ├─ All Quotations table (paginated)
   ├─ Row: View detail side panel + Delete
   └─ Add Quotation manual form
```

---

## Sub-Tasks

---

### Sub-Task 1 — Project Scaffolding

**Intent:** Create the monorepo folder structure and configuration files so both the frontend and backend can be started independently with a single command each. This sets the foundation for all subsequent sub-tasks.

**Expected Outcomes:**
- `backend/` directory with a working FastAPI app skeleton (no DB yet)
- `frontend/` directory with a Create React App (or Vite) scaffold with Carbon Design System installed
- Both apps start without errors
- Root-level `README.md` explaining how to run each component

**Todo List:**
1. Create `backend/` directory with `requirements.txt`, `main.py` (FastAPI app skeleton with health-check `/` endpoint), and `Dockerfile` (commented out, ready for Code Engine).
2. Create `backend/.env.example` with `DATABASE_URL=sqlite:///./quotations.db` and `API_KEY=changeme` (not enforced yet).
3. Create `frontend/` using Vite + React template.
4. Install Carbon Design System: `@carbon/react`, `@carbon/icons-react`, `@fontsource/ibm-plex-sans`.
5. Create root `README.md` with start instructions for both apps.

**Relevant Context:**
- Target deployment: IBM Code Engine (containers) — keep `Dockerfile` in `backend/` from day one.
- No monorepo tooling needed; both apps are independent.

**Status:** `[x] done`

---

### Sub-Task 2 — Backend: Database Model & CRUD Endpoints

**Intent:** Implement the SQLite database schema and the four REST endpoints the dashboard and WXO agent will consume. Using SQLAlchemy ORM ensures the database layer can be swapped to PostgreSQL for Code Engine deployment with a one-line change to `DATABASE_URL`.

**Expected Outcomes:**
- `Quotation` SQLAlchemy model with all required fields persisted to `quotations.db`
- `POST /quotations` — accepts JSON payload, validates with Pydantic, stores record, returns created object
- `GET /quotations` — returns list of all quotations (newest first)
- `GET /quotations/{id}` — returns single record or 404
- `DELETE /quotations/{id}` — removes record or 404
- CORS enabled for `http://localhost:3000` (dashboard origin)
- API tested manually with curl / httpie

**Todo List:**
1. Add SQLAlchemy + databases dependencies to `requirements.txt`.
2. Create `backend/database.py` — SQLAlchemy engine, `SessionLocal`, `Base`.
3. Create `backend/models.py` — `Quotation` ORM model with fields:
   - `id` (int, PK, auto-increment)
   - `quotation_number` (str)
   - `date` (str)
   - `project_scope` (str)
   - `grand_total` (str)
   - `bill_to` (str)
   - `address` (str)
   - `document_url` (str, nullable — populated by WXO agent)
   - `created_at` (datetime, default now)
4. Create `backend/schemas.py` — Pydantic `QuotationCreate` and `QuotationRead` schemas.
5. Create `backend/crud.py` — `create_quotation`, `get_quotations`, `get_quotation`, `delete_quotation`.
6. Wire all endpoints in `backend/main.py` with FastAPI router; add CORS middleware.
7. Add `X-API-Key` header check as a FastAPI dependency — **disabled** (pass-through) when `API_KEY` env var is not set; logs a warning. This makes it ready to enforce later without a code change.

**Relevant Context:**
- WXO agent POST payload mirrors the extracted fields listed in the brief: Address, Bill To, Date, Quotation Number, Project/Scope, Grand Total, Document URL.
- The `document_url` field stores the S3 pre-signed URL from WXO so the record is traceable to its source document.

**Status:** `[x] done`

---

### Sub-Task 3 — Frontend: IBM Carbon Dashboard Shell

**Intent:** Build the application shell and the main Quotations Dashboard page using Carbon Design System components so the UI looks and feels IBM-native (IBM Plex Sans font, Carbon colour tokens, Carbon `DataTable`, `Modal`/`SidePanel`, `Button`, `TextInput`).

**Expected Outcomes:**
- App shell with Carbon `Header` component (product name, IBM logo area)
- Single page route: `/` — Quotations Dashboard
- Carbon `DataTable` showing all quotations (columns: Date, Quotation #, Project/Scope, Grand Total, Bill To, Address, Actions)
- Row-level **View** button opens a Carbon `Modal` (or right side panel) with full quotation detail
- Row-level **Delete** button with Carbon `Modal` confirmation dialog
- IBM Blue (`#0f62fe`) as primary action colour; IBM Plex Sans as body font
- App fetches data from `GET http://localhost:8000/quotations` on load and after mutations

**Todo List:**
1. Set up global IBM Plex Sans font in `frontend/src/index.css` using `@fontsource/ibm-plex-sans`.
2. Import Carbon global styles and reset in `frontend/src/main.jsx`.
3. Create `frontend/src/api/quotations.js` — thin wrapper around `fetch` for all four backend endpoints.
4. Create `frontend/src/components/AppHeader.jsx` — Carbon `Header` with product title "Quotation Manager".
5. Create `frontend/src/pages/Dashboard.jsx`:
   - `useEffect` fetch quotations on mount.
   - Carbon `DataTable` with pagination (`TableToolbar`, `Pagination`).
   - "Add Quotation" `Button` (top-right of table toolbar) opens the Add form modal.
   - Each row: **View** icon button + **Delete** icon button.
6. Create `frontend/src/components/QuotationDetailModal.jsx` — Carbon `Modal` with all fields displayed in a `StructuredList`.
7. Create `frontend/src/components/AddQuotationModal.jsx` — Carbon `Modal` with `Form`, `TextInput` for all fields, submits `POST /quotations`.
8. Create `frontend/src/components/DeleteConfirmModal.jsx` — Carbon `Modal` confirmation before `DELETE /quotations/{id}`.
9. Wire all modals into `Dashboard.jsx` with state-controlled open/close.

**Relevant Context:**
- Dashboard sample (`dashboard_sample/image.png`): purple/gradient header, table with column headers in dark purple, row data below — replicate the layout but use Carbon's `g100` or `white` theme with IBM Blue accents instead of the purple gradient.
- Carbon `DataTable` handles sorting, pagination, and keyboard accessibility out of the box.

**Status:** `[x] done`

---

### Sub-Task 4 — Frontend: Add Quotation Manual Form

**Intent:** Allow users to manually add a quotation record directly from the dashboard without going through WXO. This is the "Add New Quotation" section visible in the sample image, reimplemented as a Carbon modal form.

**Expected Outcomes:**
- Carbon `Modal` form with all required fields (Date, Quotation Number, Project/Scope, Grand Total, Bill To, Address)
- Client-side validation (required fields) using Carbon `TextInput` invalid state
- On submit: `POST /quotations`, close modal, refresh table
- Inline error notification (Carbon `InlineNotification`) on API failure

**Todo List:**
1. Implement controlled form state in `AddQuotationModal.jsx`.
2. Add field-level validation (empty check) before submit.
3. On successful POST: close modal, call parent `onSuccess` callback to re-fetch table data.
4. On API error: show Carbon `InlineNotification` with error message inside modal.
5. Ensure `Document URL` field is present but optional (pre-filled blank; WXO agent populates it via its own POST).

**Relevant Context:**
- Fields match the WXO extracted schema exactly so a record can be created either by the agent or manually.

**Status:** `[x] done`

---

### Sub-Task 5 — WatsonX Orchestrate Agent: OpenAPI Tool Specification

**Intent:** Produce the OpenAPI 3.0 spec (`backend/openapi-tool.json`) that WatsonX Orchestrate will import as an HTTP tool, enabling the WXO agent to call `POST /quotations` after extracting document fields. No code change to the backend is needed — this sub-task is about the spec file and setup instructions.

**Expected Outcomes:**
- `backend/openapi-tool.json` — valid OpenAPI 3.0 spec describing `POST /quotations` with the Pydantic `QuotationCreate` schema as the request body
- `docs/wxo-agent-setup.md` — step-by-step guide:
  1. How to import the OpenAPI tool into WatsonX Orchestrate
  2. The agent prompt / instructions to extract the 7 fields from a document URL and call the tool
  3. How to expose the local backend via `ngrok` for testing (WXO needs a public URL)
  4. How to verify: upload a document in WXO, confirm record appears in dashboard

**Todo List:**
1. Generate `backend/openapi-tool.json` from the FastAPI app's auto-generated `/openapi.json` (copy and trim to only the `POST /quotations` path).
2. Set `servers[0].url` to a placeholder `https://YOUR_NGROK_URL` with a comment to replace.
3. Write `docs/wxo-agent-setup.md` with the four steps above.
4. Add a `GET /openapi-tool.json` static file route in `main.py` so the spec is self-served when backend is running (convenient for WXO import).

**Relevant Context:**
- WXO HTTP tool import requires a publicly reachable URL during local dev — ngrok tunnels `localhost:8000`.
- The agent on WXO side is already configured to extract: Address, Bill To, Date, Quotation Number, Project/Scope, Grand Total, Document URL.
- Document sample files in `document/` directory can be used for testing.

**Status:** `[x] done`

---

### Sub-Task 6 — Integration Smoke Test & README

**Intent:** Verify the full end-to-end flow works together locally and document the complete startup sequence so any developer can run the project from scratch.

**Expected Outcomes:**
- Backend starts on port 8000, serves `/quotations` endpoints
- Frontend starts on port 3000, renders Carbon dashboard, loads quotations
- A test record can be POSTed via curl and immediately appears in the dashboard table
- View detail side panel shows correct data; Delete removes the row
- Root `README.md` updated with full local dev setup instructions

**Todo List:**
1. Start backend: `uvicorn main:app --reload` from `backend/`.
2. Verify `GET /quotations` returns `[]` on fresh DB.
3. `POST /quotations` with sample data (matching `quotation_1_modern_corporate.docx` fields) via curl.
4. Confirm record appears in dashboard table.
5. Click View — confirm all fields show in modal.
6. Click Delete — confirm record removed from table.
7. Update root `README.md` with full instructions: prerequisites, install steps, start commands, ngrok setup for WXO testing.

**Relevant Context:**
- Sample quotation fields for smoke test (from `quotation_1_modern_corporate.docx` as shown in brief):
  - Address: 45 Market Street, Suite 800, San Francisco, CA 94105
  - Bill To: Clearwater Digital Inc., Ms. Rachel Torres, CTO
  - Date: July 14, 2025
  - Quotation Number: QT-2025-0047
  - Project/Scope: Cloud Migration Phase 1
  - Grand Total: $34,000.00

**Status:** `[x] done`

---

## Future Steps (Not In Scope Now)

- **WXO Embed Page** — Add a second dashboard route `/upload` that embeds WXO via iframe, giving users a single-app experience for uploading documents and reviewing extracted results.
- **Production Auth** — Enable `X-API-Key` enforcement in the backend (flip one env var) before Code Engine deployment.
- **PostgreSQL migration** — Change `DATABASE_URL` to a PostgreSQL connection string; SQLAlchemy ORM handles the rest.
- **Containerisation** — `docker build` the backend `Dockerfile`; push to IBM Container Registry; deploy to IBM Code Engine as a managed service.
- **Frontend hosting** — Build React app (`npm run build`) and serve static assets via Code Engine or IBM Cloud Object Storage + CDN.

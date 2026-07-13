# Quotation Extraction System

An IBM-style quotation document extraction system built with React + Carbon Design System (frontend) and Python FastAPI (backend), integrated with WatsonX Orchestrate for AI-powered document extraction.

---

## Architecture

```
[WatsonX Orchestrate Agent]
        │  POST /quotations  (HTTP Tool)
        ▼
[FastAPI Backend  :8000]
   ├─ POST /quotations
   ├─ GET  /quotations
   ├─ GET  /quotations/{id}
   └─ DELETE /quotations/{id}
        │
   [SQLite DB  quotations.db]
        ▲
[React Dashboard  :3000]
```

---

## Prerequisites

- **Python 3.11+**
- **Node.js 18+**
- **pip** (comes with Python)
- **npm** (comes with Node.js)

---

## 1. Backend

```bash
cd backend

# Copy and configure environment (optional — defaults work for local dev)
cp .env.example .env

# Create a virtual environment (recommended)
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn main:app --reload --port 8000
```

API is now available at **http://localhost:8000**  
Interactive docs: **http://localhost:8000/docs**  
Health check: **http://localhost:8000/**

---

## 2. Frontend

```bash
cd frontend

# Install dependencies (already done if you ran npm install earlier)
npm install

# Start the dev server
npm run dev
```

Dashboard is now available at **http://localhost:3000**

---

## 3. Quick Smoke Test

With both services running, test the full flow:

```bash
# POST a sample quotation
curl -s -X POST http://localhost:8000/quotations \
  -H "Content-Type: application/json" \
  -d '{
    "quotation_number": "QT-2025-0047",
    "date": "July 14, 2025",
    "project_scope": "Cloud Migration Phase 1",
    "grand_total": "$34,000.00",
    "bill_to": "Clearwater Digital Inc., Ms. Rachel Torres, CTO",
    "address": "45 Market Street, Suite 800, San Francisco, CA 94105",
    "document_url": ""
  }' | python3 -m json.tool

# List all quotations
curl -s http://localhost:8000/quotations | python3 -m json.tool
```

Open **http://localhost:3000** — the record should appear in the table.

---

## 4. WatsonX Orchestrate Integration

See [`wxo/wxo-agent-setup.md`](wxo/wxo-agent-setup.md) for full setup instructions including:
- How to import the OpenAPI tool spec into WXO
- Agent prompt for field extraction
- Exposing the local backend via ngrok

---

## Project Structure

```
doc-extract/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── database.py          # SQLAlchemy engine + session
│   ├── models.py            # ORM models
│   ├── schemas.py           # Pydantic schemas
│   ├── crud.py              # DB operations
│   ├── openapi-tool.json    # WXO HTTP tool spec
│   ├── requirements.txt
│   ├── Dockerfile           # Ready for IBM Code Engine
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/             # Backend fetch wrappers
│   │   ├── components/      # Carbon UI components
│   │   └── pages/           # Dashboard page
│   └── vite.config.js
├── wxo/
│   ├── api-spec.json            # Full OpenAPI spec — import into WXO as HTTP tool
│   ├── url.txt                  # Paste Code Engine URL here after deployment
│   └── wxo-agent-setup.md      # Step-by-step WXO integration guide
├── document/                # Sample quotation documents
├── dashboard_sample/        # Reference screenshot
├── quotation-extraction-plan.md
└── README.md
```

---

## Future: IBM Code Engine Deployment

1. Build backend Docker image: `docker build -t quotation-backend ./backend`
2. Push to IBM Container Registry
3. Deploy as Code Engine application with env vars: `DATABASE_URL`, `API_KEY`
4. Update frontend `VITE_API_BASE_URL` to point at the Code Engine URL
5. Build frontend: `npm run build` — serve `dist/` from Code Engine or IBM COS

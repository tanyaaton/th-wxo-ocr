# Quotation Extraction System

An IBM-style quotation document extraction system built with React + Carbon Design System (frontend) and Python FastAPI (backend), integrated with WatsonX Orchestrate for AI-powered document extraction.

---

## Architecture

```
[WatsonX Orchestrate Agent]
        │  POST /quotations  (HTTP Tool)
        ▼
[FastAPI Backend — IBM Code Engine]
   https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud
   ├─ POST /quotations
   ├─ GET  /quotations
   ├─ GET  /quotations/{id}
   └─ DELETE /quotations/{id}
        │
   [SQLite DB  quotations.db]
        ▲
[React Dashboard  :5173]
```

---

## Live Endpoints

| Service | URL |
|---------|-----|
| Backend API | https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud |
| Health check | https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/ |
| Interactive docs | https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/docs |

---

## Prerequisites

- **Node.js 18+** and **npm** — for the frontend
- **Python 3.11+** and **pip** — for local backend development only

---

## 1. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Dashboard is now available at **http://localhost:5173**

The frontend automatically calls the deployed Code Engine backend — no local backend needed.

---

## 2. Backend (local development only)

The backend is already deployed to IBM Code Engine. Run it locally only if you need to develop or test backend changes.

```bash
cd backend

# Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the API server
uvicorn main:app --reload --port 8080
```

API available at **http://localhost:8080**  
Interactive docs: **http://localhost:8080/docs**

> To point the frontend at the local backend instead of Code Engine, set:
> ```bash
> # frontend/.env.local
> VITE_API_BASE_URL=http://localhost:8080
> ```

---

## 3. Quick Smoke Test (against live backend)

```bash
# Health check
curl https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/

# List all quotations
curl https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/quotations

# POST a sample quotation
curl -s -X POST https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/quotations \
  -H "Content-Type: application/json" \
  -d '{
    "quotation_number": "QT-2025-0047",
    "date": "July 14, 2025",
    "project_scope": "Cloud Migration Phase 1",
    "grand_total": "$34,000.00",
    "bill_to": "Clearwater Digital Inc., Ms. Rachel Torres, CTO",
    "address": "45 Market Street, Suite 800, San Francisco, CA 94105"
  }' | python3 -m json.tool
```

---

## 4. WatsonX Orchestrate Integration

See [`wxo/wxo-agent-setup.md`](wxo/wxo-agent-setup.md) for full setup instructions including:
- How to import the OpenAPI tool spec into WXO
- Agent prompt for field extraction

---

## 5. Re-deploying the Backend

See [`backend/DEPLOY.md`](backend/DEPLOY.md) for full instructions. Quick reference:

```bash
cd backend

# Build for linux/amd64 (required for Code Engine on Apple Silicon)
podman build --platform linux/amd64 \
  -t docker.io/fishdemo2025/quotation-backend:latest .

# Push to Docker Hub
podman push docker.io/fishdemo2025/quotation-backend:latest

# Update the running Code Engine application
ibmcloud target -r eu-de -g eid-6a57160a0cfb9b5a5a0f16f2
ibmcloud ce project select --name ce-691000zyv1
ibmcloud ce app update --name application-8b \
  --image docker.io/fishdemo2025/quotation-backend:latest \
  --port 8080
```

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
│   ├── requirements.txt
│   ├── Dockerfile           # IBM Code Engine — port 8080, linux/amd64
│   ├── .dockerignore
│   └── DEPLOY.md            # Full deployment guide
├── frontend/
│   ├── src/
│   │   ├── api/             # Backend fetch wrappers (quotations.js)
│   │   ├── components/      # Carbon UI components
│   │   └── pages/           # Dashboard page
│   └── vite.config.js
├── wxo/
│   ├── api-spec.json        # OpenAPI 3.1.0 spec — import into WXO as HTTP tool
│   ├── url.txt              # Deployed backend URL
│   └── wxo-agent-setup.md  # Step-by-step WXO integration guide
├── document/                # Sample quotation .docx files
└── README.md
```
